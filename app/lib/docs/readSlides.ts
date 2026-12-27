import { EMU_PER_PIXEL, all, attr, child, first, openOfficeFile } from "./officeFile";

type Place = { x: number; y: number; width: number; height: number; turn: number };
type TextLook = { size?: number; color?: string; bold?: boolean; italic?: boolean; align?: string; bullet?: boolean };
/** A slide as a web page of a fixed size. */
export type Slides = { width: number; height: number; slides: string[] };

const PRESETS: Record<string, string> = { ellipse: "50%", roundRect: "12px", round2SameRect: "12px 12px 0 0", flowChartTerminator: "999px" };
const px = (emu: string | null) => Number(emu ?? 0) / EMU_PER_PIXEL;
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

function shade(hex: string, modifiers: Element[]) {
  let rgb = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  let alpha = 1;
  for (const modifier of modifiers) {
    const amount = Number(attr(modifier, "val") ?? 0) / 100000;
    if (modifier.localName === "lumMod" || modifier.localName === "shade") rgb = rgb.map((value) => value * amount);
    if (modifier.localName === "lumOff") rgb = rgb.map((value) => value + 255 * amount);
    if (modifier.localName === "tint") rgb = rgb.map((value) => 255 - (255 - value) * amount);
    if (modifier.localName === "alpha") alpha = amount;
  }
  const whole = rgb.map((value) => Math.round(Math.min(255, Math.max(0, value))));
  return alpha < 1 ? `rgba(${whole.join(",")},${alpha})` : `rgb(${whole.join(",")})`;
}

/** Reads the text, pictures, tables and simple shapes of a .pptx file, each at its own place. */
export async function readSlides(file: File): Promise<Slides> {
  const office = await openOfficeFile(file);
  const presentation = await office.xml("ppt/presentation.xml");
  if (!presentation) throw new Error("This is not a PowerPoint file.");
  const links = await office.links("ppt/presentation.xml");
  const size = first(presentation, "sldSz");
  const width = px(attr(size, "cx")) || 960;
  const height = px(attr(size, "cy")) || 540;

  const slides: string[] = [];
  for (const entry of all(first(presentation, "sldIdLst"), "sldId")) {
    // The slide has two ids. The one with a prefix leads to the file.
    const id = [...entry.attributes].find((item) => item.localName === "id" && item.prefix)?.value;
    const path = links.get(id ?? "")?.target;
    const slide = path ? await office.xml(path) : null;
    if (path && slide && attr(slide.documentElement, "show") !== "0") slides.push(await readSlide(path, slide));
  }
  return { width, height, slides };

  async function readSlide(path: string, slide: Document) {
    const partOf = async (from: string, type: string) => {
      const link = [...(await office.links(from)).values()].find((item) => item.type === type);
      return link ? { path: link.target, xml: await office.xml(link.target) } : null;
    };
    const layout = await partOf(path, "slideLayout");
    const master = layout && await partOf(layout.path, "slideMaster");
    const theme = master && await partOf(master.path, "theme");

    const colorMap = first(master?.xml, "clrMap");
    const colorOf = (parent: Element | null | undefined): string | undefined => {
      const fill = parent && (parent.localName === "solidFill" ? parent : child(parent, "solidFill"));
      const color = fill?.children[0];
      if (!color) return undefined;
      const value = attr(color, "val") ?? "";
      if (color.localName === "srgbClr") return shade(value, [...color.children]);
      if (color.localName !== "schemeClr") return undefined;
      const named = first(first(theme?.xml, "clrScheme"), attr(colorMap, value) ?? value)?.children[0];
      const hex = attr(named, "lastClr") ?? attr(named, "val") ?? "";
      return /^[0-9a-f]{6}$/i.test(hex) ? shade(hex, [...color.children]) : undefined;
    };

    /** The same placeholder on the layout and the master, which give it a place and a look. */
    const parentsOf = (shape: Element) => {
      const holder = first(shape, "ph");
      if (!holder) return { type: undefined, parents: [] as Element[] };
      const type = attr(holder, "type") ?? "body";
      const index = attr(holder, "idx");
      const family = (kind: string) => ({ ctrTitle: "title", subTitle: "body", obj: "body" })[kind] ?? kind;
      const find = (part: Document | null | undefined, byIndex: boolean) => all(part, "sp").find((other) => {
        const ph = first(other, "ph");
        return ph && ((byIndex && index !== null && attr(ph, "idx") === index) || family(attr(ph, "type") ?? "body") === family(type));
      });
      const parents = [find(layout?.xml, true), find(master?.xml, false)].filter((item): item is Element => item !== undefined);
      return { type: family(type), parents };
    };

    const placeOf = (element: Element | null | undefined): Place | null => {
      const frame = child(child(element, "spPr") ?? child(element, "grpSpPr"), "xfrm") ?? child(element, "xfrm");
      const [off, ext] = [child(frame, "off"), child(frame, "ext")];
      return off && ext ? { x: px(attr(off, "x")), y: px(attr(off, "y")), width: px(attr(ext, "cx")), height: px(attr(ext, "cy")), turn: Number(attr(frame, "rot") ?? 0) / 60000 } : null;
    };

    const lookOf = (paragraph: Element | null | undefined): TextLook => {
      const run = child(paragraph, "defRPr");
      const look: TextLook = {
        size: run && attr(run, "sz") ? Number(attr(run, "sz")) / 100 : undefined, color: colorOf(run), align: attr(paragraph, "algn") ?? undefined,
        bold: run && attr(run, "b") ? attr(run, "b") === "1" : undefined, italic: run && attr(run, "i") ? attr(run, "i") === "1" : undefined,
        bullet: child(paragraph, "buNone") ? false : child(paragraph, "buChar") || child(paragraph, "buAutoNum") ? true : undefined,
      };
      return Object.fromEntries(Object.entries(look).filter(([, value]) => value !== undefined));
    };

    /** Shapes drawn in PowerPoint often take their color from the theme. */
    const styleFill = (shape: Element) => {
      const reference = child(child(shape, "style"), "fillRef");
      return reference && attr(reference, "idx") !== "0" ? colorOf(wrapped(reference)) : undefined;
    };

    const readText = (body: Element | null, inherited: (level: number) => TextLook, shrink = 1) => all(body, "p").map((paragraph) => {
      const properties = child(paragraph, "pPr");
      const level = Number(attr(properties, "lvl") ?? 0);
      const look = { ...inherited(level), ...lookOf(properties) };
      const align = { ctr: "center", r: "right", just: "justify" }[look.align ?? ""] ?? "left";
      const runs = [...paragraph.children].map((run) => {
        if (run.localName === "br") return "<br>";
        if (run.localName !== "r" && run.localName !== "fld") return "";
        const own = child(run, "rPr");
        const points = (own && attr(own, "sz") ? Number(attr(own, "sz")) / 100 : look.size ?? 18) * shrink;
        const color = colorOf(own) ?? look.color;
        const isBold = own && attr(own, "b") ? attr(own, "b") === "1" : look.bold;
        const isItalic = own && attr(own, "i") ? attr(own, "i") === "1" : look.italic;
        const underline = own && ![null, "none"].includes(attr(own, "u"));
        return `<span style="font-size:${points}pt;${color ? `color:${color};` : ""}${isBold ? "font-weight:700;" : ""}${isItalic ? "font-style:italic;" : ""}${underline ? "text-decoration:underline;" : ""}">${escapeHtml(child(run, "t")?.textContent ?? "")}</span>`;
      }).join("");
      const empty = runs.replace(/<br>/g, "") === "";
      const bullet = look.bullet && !empty;
      const points = (look.size ?? 18) * shrink;
      return `<p style="text-align:${align};font-size:${points}pt;margin:0 0 .2em;padding-left:${level * 1.2 + (bullet ? 1 : 0)}em;${bullet ? "text-indent:-.8em;" : ""}">${bullet ? `<span style="display:inline-block;width:.8em;text-indent:0;${look.color ? `color:${look.color}` : ""}">•</span>` : ""}${empty ? "<br>" : runs}</p>`;
    }).join("");

    const box = (place: Place, style: string, inside: string) =>
      `<div style="position:absolute;box-sizing:border-box;left:${place.x}px;top:${place.y}px;width:${place.width}px;height:${place.height}px;${place.turn ? `transform:rotate(${place.turn}deg);` : ""}${style}">${inside}</div>`;

    const readShape = async (shape: Element, partLinks: Awaited<ReturnType<typeof office.links>>, decoration: boolean): Promise<string> => {
      const properties = child(shape, "spPr");
      if (shape.localName === "sp" || shape.localName === "cxnSp") {
        const { type, parents } = parentsOf(shape);
        // On the layout and the master, placeholders only show where things go.
        if (decoration && type) return "";
        const place = placeOf(shape) ?? parents.map(placeOf).find(Boolean);
        if (!place) return "";
        const bodies = [shape, ...parents].map((item) => child(item, "txBody"));
        const settings = bodies.map((body) => child(body, "bodyPr"));
        const setting = (name: string) => settings.map((item) => attr(item, name)).find((value) => value !== null) ?? null;
        const styles = first(master?.xml, "txStyles");
        const family = type === "title" ? "titleStyle" : type ? "bodyStyle" : "otherStyle";
        const inherited = (level: number): TextLook => {
          const at = (parent: Element | null | undefined) => lookOf(child(parent, `lvl${level + 1}pPr`));
          return { ...at(child(styles, family)), ...[...bodies].reverse().reduce<TextLook>((look, body) => ({ ...look, ...at(child(body, "lstStyle")) }), {}) };
        };
        const line = child(properties, "ln");
        const lineColor = colorOf(line);
        const thickness = Math.max(1, px(attr(line, "w")));
        const isLine = shape.localName === "cxnSp" || attr(child(properties, "prstGeom"), "prst") === "line";
        if (isLine) {
          const color = lineColor ?? "#555";
          return box({ ...place, width: Math.max(place.width, thickness), height: Math.max(place.height, thickness) }, "", `<svg width="100%" height="100%" style="overflow:visible"><line x1="0" y1="0" x2="${place.width}" y2="${place.height}" stroke="${color}" stroke-width="${thickness}"/></svg>`);
        }
        const fill = child(properties, "noFill") ? undefined : colorOf(properties) ?? styleFill(shape);
        const anchor = { ctr: "center", b: "flex-end" }[setting("anchor") ?? ""] ?? "flex-start";
        const pad = (name: string, usual: number) => (setting(name) === null ? usual : px(setting(name)));
        const shrink = Number(attr(first(bodies[0], "normAutofit"), "fontScale") ?? 100000) / 100000;
        const style = `display:flex;flex-direction:column;justify-content:${anchor};padding:${pad("tIns", 4.8)}px ${pad("rIns", 9.6)}px ${pad("bIns", 4.8)}px ${pad("lIns", 9.6)}px;`
          + `${fill ? `background:${fill};` : ""}${lineColor ? `border:${thickness}px solid ${lineColor};` : ""}border-radius:${PRESETS[attr(child(properties, "prstGeom"), "prst") ?? ""] ?? 0};`;
        return box(place, style, readText(bodies[0], inherited, shrink));
      }
      if (shape.localName === "pic") {
        const place = placeOf(shape) ?? parentsOf(shape).parents.map(placeOf).find(Boolean);
        const target = partLinks.get(attr(first(shape, "blip"), "embed") ?? "")?.target;
        const url = target && await office.picture(target);
        if (!place || !url) return "";
        // Some pictures show only a part of themselves.
        const cut = first(shape, "srcRect");
        const [left, top, right, bottom] = ["l", "t", "r", "b"].map((side) => Number(attr(cut, side) ?? 0) / 100000);
        const [across, down] = [1 - left - right, 1 - top - bottom];
        return box(place, "overflow:hidden;", `<img src="${url}" alt="" style="position:absolute;max-width:none;width:${100 / across}%;height:${100 / down}%;left:${(-left * 100) / across}%;top:${(-top * 100) / down}%">`);
      }
      if (shape.localName === "graphicFrame") {
        const place = placeOf(shape);
        const table = first(shape, "tbl");
        if (!place || !table) return "";
        const columns = all(child(table, "tblGrid"), "gridCol").map((column) => px(attr(column, "w")));
        const total = columns.reduce((sum, column) => sum + column, 0) || 1;
        const rows = [...table.children].filter((row) => row.localName === "tr").map((row) => `<tr style="height:${px(attr(row, "h"))}px">${
          [...row.children].filter((cell) => cell.localName === "tc" && !attr(cell, "hMerge") && !attr(cell, "vMerge")).map((cell) => {
            const fill = colorOf(child(cell, "tcPr"));
            return `<td colspan="${attr(cell, "gridSpan") ?? 1}" rowspan="${attr(cell, "rowSpan") ?? 1}" style="border:1px solid #999;padding:4px 8px;vertical-align:top;${fill ? `background:${fill}` : ""}">${readText(child(cell, "txBody"), () => ({}))}</td>`;
          }).join("")}</tr>`).join("");
        return box(place, "", `<table style="border-collapse:collapse;table-layout:fixed;width:100%"><colgroup>${columns.map((column) => `<col style="width:${(column / total) * 100}%">`).join("")}</colgroup>${rows}</table>`);
      }
      if (shape.localName === "grpSp") {
        const place = placeOf(shape);
        const frame = child(child(shape, "grpSpPr"), "xfrm");
        const inside = await readShapes(shape, partLinks, decoration);
        if (!place) return inside;
        const [offset, extent] = [child(frame, "chOff"), child(frame, "chExt")];
        const [scaleX, scaleY] = [place.width / (px(attr(extent, "cx")) || place.width), place.height / (px(attr(extent, "cy")) || place.height)];
        return box(place, "", `<div style="position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(${scaleX},${scaleY}) translate(${-px(attr(offset, "x"))}px,${-px(attr(offset, "y"))}px)">${inside}</div>`);
      }
      if (shape.localName === "AlternateContent") return readShapes(child(shape, "Fallback") ?? child(shape, "Choice"), partLinks, decoration);
      return "";
    };
    async function readShapes(parent: Element | null, partLinks: Awaited<ReturnType<typeof office.links>>, decoration: boolean) {
      let html = "";
      for (const shape of parent?.children ?? []) html += await readShape(shape, partLinks, decoration);
      return html;
    }

    const parts = [master, layout, { path, xml: slide }].filter((part) => part !== null);
    const showsMaster = attr(slide.documentElement, "showMasterSp") !== "0" && attr(layout?.xml?.documentElement, "showMasterSp") !== "0";
    let background = "#fff";
    let content = "";
    for (const part of parts) {
      const partLinks = await office.links(part.path);
      const back = child(first(part.xml, "bg"), "bgPr") ?? child(first(part.xml, "bg"), "bgRef");
      const picture = partLinks.get(attr(first(back, "blip"), "embed") ?? "")?.target;
      const url = picture && await office.picture(picture);
      // A reference to the theme holds the color itself, without a fill around it.
      const color = back?.localName === "bgRef" ? colorOf(wrapped(back)) : colorOf(back);
      if (url) background = `center/cover url(${url})`;
      else if (color) background = color;
      const decoration = part.path !== path;
      if (part === master && !showsMaster) continue;
      content += await readShapes(first(part.xml, "spTree"), partLinks, decoration);
    }
    return `<section class="slide" style="background:${background}">${content}</section>`;
  }
}

/** Puts a color in a fill, so both are read the same way. */
function wrapped(reference: Element) {
  const fill = reference.ownerDocument.createElementNS(null, "solidFill");
  if (reference.children[0]) fill.append(reference.children[0].cloneNode(true));
  return fill;
}
