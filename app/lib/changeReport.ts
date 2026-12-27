const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);
const STYLE = "body{font:16px/1.5 system-ui,sans-serif;max-width:820px;margin:32px auto;padding:0 20px;color:#1a192e}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #dae4e7;padding:10px 8px;text-align:left;vertical-align:top;overflow-wrap:anywhere}del{color:#a8172f}ins{color:#17693b;text-decoration:none;font-weight:600}";

/** A web page with a table of what changed. */
export function changeReport(older: string, newer: string, changes: { place: string; before: string; after: string }[]) {
  const rows = changes.map(({ place, before, after }) =>
    `<tr><td>${escapeHtml(place)}</td><td>${before ? `<del>${escapeHtml(before)}</del>` : "Nothing"}</td><td>${after ? `<ins>${escapeHtml(after)}</ins>` : "Removed"}</td></tr>`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Changes</title><style>${STYLE}</style></head><body><h1>What changed</h1><p>Older version: ${escapeHtml(older)}<br>Newer version: ${escapeHtml(newer)}<br>Changes: ${changes.length}</p><table><tr><th>Place</th><th>Before</th><th>After</th></tr>${rows.join("")}</table></body></html>`;
}
