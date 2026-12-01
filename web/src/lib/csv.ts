// CSV for spreadsheets (§19), same rules as CSVWriter in the app: UTF-8 with BOM,
// RFC 4180 quoting, and a guard against formula injection in text cells.
const NUMBER = /^-?\d+(\.\d+)?%?$/;

export function csvCell(raw: string): string {
  let s = raw;
  if (!NUMBER.test(s) && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\n\r]/.test(s) || s.startsWith(" ") || s.endsWith(" ")) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function downloadCsv(filename: string, rows: string[][]) {
  const text = rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/[\\/:*?"<>|]/g, "-");
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
