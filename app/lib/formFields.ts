import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Box } from "./pdf/geometry.ts";

export type FormValue = string | string[] | boolean;
export type FormField = {
  /** Of this one box on the page. A field can have several. */
  id: string;
  name: string;
  /** What to call it: the explanation the author gave, or its name. */
  label: string;
  page: number;
  /** In points from the top left of the page. */
  box: Box;
  kind: "text" | "lines" | "password" | "check" | "radio" | "choice" | "choices";
  options: { value: string; label: string }[];
  /** For check boxes and radio buttons, what this box stands for. */
  stands?: string;
  readOnly: boolean;
  required: boolean;
  maxLength?: number;
  /** In points. 0 when the reader may choose. */
  fontSize: number;
};
/** By field name. A check box and a radio group hold what the chosen box stands for, or "". */
export type FormValues = Record<string, string | string[]>;

/** The parts of a pdf.js form annotation that are used here. */
type Widget = {
  id: string; subtype: string; fieldType?: string; fieldName?: string; alternativeText?: string; rect: number[]; fieldValue?: unknown;
  checkBox?: boolean; radioButton?: boolean; pushButton?: boolean; buttonValue?: string; exportValue?: string; multiLine?: boolean; password?: boolean;
  combo?: boolean; multiSelect?: boolean; options?: { exportValue: string; displayValue: string }[]; readOnly?: boolean; required?: boolean;
  maxLen?: number; hidden?: boolean; defaultAppearanceData?: { fontSize?: number };
};

export async function readForm(pdf: PDFDocumentProxy) {
  const fields: FormField[] = [];
  const values: FormValues = {};
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 1 });
    for (const widget of (await page.getAnnotations({ intent: "display" })) as Widget[]) {
      const { id, fieldType, fieldName: name, rect } = widget;
      if (widget.subtype !== "Widget" || !name || widget.hidden || widget.pushButton) continue;
      const kind = fieldType === "Tx" ? (widget.password ? "password" : widget.multiLine ? "lines" : "text")
        : fieldType === "Ch" ? (widget.multiSelect ? "choices" : "choice")
          : widget.radioButton ? "radio" : widget.checkBox ? "check" : null;
      if (!kind) continue;
      const [x1, y1] = viewport.convertToViewportPoint(rect[0], rect[1]);
      const [x2, y2] = viewport.convertToViewportPoint(rect[2], rect[3]);
      const field: FormField = {
        id, name, kind, page: number,
        label: widget.alternativeText || name.split(".").at(-1)!.replace(/[_-]+/g, " "),
        box: { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x1 - x2), height: Math.abs(y1 - y2) },
        options: (widget.options ?? []).map(({ exportValue, displayValue }) => ({ value: exportValue, label: displayValue || exportValue })),
        stands: kind === "radio" ? widget.buttonValue : kind === "check" ? widget.exportValue : undefined,
        readOnly: Boolean(widget.readOnly), required: Boolean(widget.required),
        maxLength: widget.maxLen || undefined, fontSize: widget.defaultAppearanceData?.fontSize ?? 0,
      };
      fields.push(field);
      const value = widget.fieldValue;
      if (kind === "check" || kind === "radio") values[name] = values[name] || (typeof value === "string" && value !== "Off" ? value : "");
      else if (kind === "choices") values[name] = Array.isArray(value) ? value : value ? [`${value}`] : [];
      else values[name] = Array.isArray(value) ? `${value[0] ?? ""}` : value ? `${value}` : "";
    }
  }
  return { fields, values };
}

/** Writes the answers into a copy of the file. `lock` makes them part of the page, so nobody can change them. */
export async function fillForm(pdf: PDFDocumentProxy, fields: FormField[], values: FormValues, lock: boolean) {
  for (const { id, name, kind, stands } of fields) {
    const value = values[name];
    pdf.annotationStorage.setValue(id, { value: kind === "check" || kind === "radio" ? value === stands : value });
  }
  const filled = await pdf.saveDocument();
  if (!lock) return filled;
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const doc = await PDFDocument.load(filled);
  doc.getForm().flatten({ updateFieldAppearances: false });
  return doc.save();
}
