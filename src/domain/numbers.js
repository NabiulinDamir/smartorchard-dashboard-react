export const uid = () => globalThis.crypto.randomUUID();
export const pad = value => String(value).padStart(2, '0');
export const fmt = (value, digits = 0) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(value);
export const money = cents => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
export const date = (value, full = false) => new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: full ? 'long' : 'short',
  ...(full ? { hour: '2-digit', minute: '2-digit' } : {}),
}).format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value));
export const normalize = value => String(value ?? '').normalize('NFC').trim().toLocaleLowerCase('ru').replace(/\s+/g, ' ');

// Scaled integers preserve decimal boundaries: 0.0288 ha / (6 × 4 m) is exactly 12.
export function fixed(value, scale) {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!new RegExp(`^\\d+(?:\\.\\d{1,${scale}})?$`).test(text) || text.length > 24) return null;
  const [integer, fraction = ''] = text.split('.');
  return BigInt(integer) * 10n ** BigInt(scale) + BigInt(fraction.padEnd(scale, '0'));
}
export function estimate(area, crop) {
  if (!crop) return null;
  const a = fixed(area, 4), row = fixed(crop.row, 3), tree = fixed(crop.tree, 3);
  if (a === null || row === null || tree === null || a <= 0n || row <= 0n || tree <= 0n) return null;
  const count = a * 1000000n / (row * tree);
  if (count > 100000000n) return null;
  return { count: Number(count), raw: Number(a) * 1000000 / Number(row * tree), density: 10000000000 / Number(row * tree) };
}
export function expenseSum(quantity, price) {
  const q = fixed(quantity, 3), p = fixed(price, 2);
  if (q === null || p === null || q <= 0n) return null;
  const sum = (q * p + 500n) / 1000n;
  return sum > 100000000000000n ? null : Number(sum);
}
export function sameCrop(a, b) {
  return normalize(a.name) === normalize(b.name) && normalize(a.variety) === normalize(b.variety)
    && fixed(a.row, 3) === fixed(b.row, 3) && fixed(a.tree, 3) === fixed(b.tree, 3);
}
export const overlaps = (a, b) => a.start < b.end && a.end > b.start;
export const noun = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;

export function exportCSV(rows, name) {
  const quote = value => {
    let text = String(value ?? '');
    if (/^[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(row => row.map(quote).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
