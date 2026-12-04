/**
 * Safe CSV & Excel (.xls SpreadsheetML/HTML) export utilities.
 * Neutralizes CSV formula injection (=, +, -, @, \t, \r) and escapes HTML cells.
 */

export function sanitizeSpreadsheetCell(value: unknown): string {
  const str = String(value ?? '');
  if (!str) return '';
  const trimmedStart = str.replace(/^[\uFEFF\s]+/, '');
  if (/^[=+\-@\t\r]/.test(trimmedStart)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCsvCell(value: unknown): string {
  const safe = sanitizeSpreadsheetCell(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadCsvRows(filename: string, headers: string[], rows: Array<Array<unknown>>) {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',');
  const dataLines = rows.map((row) =>
    row
      .map((cell) => {
        if (typeof cell === 'number' && Number.isFinite(cell)) {
          return String(cell);
        }
        return escapeCsvCell(cell);
      })
      .join(',')
  );

  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface ExcelTableSection {
  title: string;
  headers: string[];
  rows: Array<Array<unknown>>;
}

export function downloadExcelWorkbook(
  filename: string,
  documentTitle: string,
  sections: ExcelTableSection[]
) {
  const sectionsHtml = sections
    .map((sec) => {
      const thCells = sec.headers
        .map(
          (h) =>
            `<th style="background:#0F4C3F;color:#FFFFFF;font-weight:bold;padding:8px 10px;border:1px solid #C5DDD3;text-align:left;">${escapeHtml(
              sanitizeSpreadsheetCell(h)
            )}</th>`
        )
        .join('');

      const bodyRows = sec.rows
        .map(
          (row, rIdx) =>
            `<tr style="background:${rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAF9'};">${row
              .map((cell) => {
                const isNum = typeof cell === 'number' && Number.isFinite(cell);
                const text = isNum ? String(cell) : sanitizeSpreadsheetCell(cell);
                return `<td style="padding:6px 10px;border:1px solid #DAE5E0;text-align:${
                  isNum ? 'right' : 'left'
                };vertical-align:top;">${escapeHtml(text)}</td>`;
              })
              .join('')}</tr>`
        )
        .join('');

      return `
        <h3 style="font-family:Arial,sans-serif;color:#0F4C3F;margin:18px 0 8px 0;">${escapeHtml(
          sec.title
        )}</h3>
        <table border="1" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;width:100%;">
          <thead><tr>${thCells}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(documentTitle)}</title>
</head>
<body>
  <h2 style="font-family:Arial,sans-serif;color:#0A362C;margin:0 0 12px 0;">${escapeHtml(
    documentTitle
  )}</h2>
  ${sectionsHtml}
</body>
</html>`;

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  a.click();
  URL.revokeObjectURL(url);
}
