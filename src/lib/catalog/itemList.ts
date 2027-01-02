import { TOP_PRICE } from '@/lib/topPrice';

/** Reading a list of items and prices out of plain text, a spreadsheet file, or an AI answer. */
export interface ListItem { name: string; price: number | null }
export const MAX_ITEMS = 200;

const cleanName = (value: string) => value.replace(/\s+/g, ' ').replace(/^[\s\d.)•*-]*[.)•*-]\s+/, '').replace(/^[\s,:;=\-–—|]+|[\s,:;=\-–—|]+$/g, '').trim().slice(0, 150);
const toPrice = (value: unknown) => {
  const amount = Number(String(value ?? '').replace(/[,₹\s]|rs\.?|inr|\/-/gi, ''));
  return Number.isFinite(amount) && amount > 0 && amount <= TOP_PRICE ? Math.round(amount * 100) / 100 : null;
};

export function tidyItems(rows: { name?: unknown; price?: unknown }[]): ListItem[] {
  const seen = new Set<string>();
  return rows
    .map((row) => ({ name: cleanName(String(row?.name ?? '')), price: toPrice(row?.price) }))
    .filter(({ name }) => name.length >= 2 && !seen.has(name.toLowerCase()) && Boolean(seen.add(name.toLowerCase())))
    .slice(0, MAX_ITEMS);
}

// A price is a number marked as money, or the last number in the piece: "Surf 500g 10 rupees", "Parle-G - 5".
const MONEY = /(?:₹|\brs\.?)\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:\/-|₹|rs\b\.?|rupees?\b|rupaye\b|రూపాయలు|రూపాయి|రూ\.?|रुपये|रुपए|रुपया|रु\.?)/i;

/** "Parle-G 5 rupees, Surf 10 rupees" or one item on each line. */
export function readItems(text: string): ListItem[] {
  const pieces = text
    .replace(new RegExp(MONEY.source, 'gi'), (match) => `${match}\n`)
    .split(/[\n;]+|,(?!\d{3}\b)/)
    .map((piece) => piece.trim())
    .filter(Boolean);
  return tidyItems(pieces.map((piece) => {
    const money = piece.match(MONEY);
    if (money) return { name: piece.replace(money[0], ' ').replace(/^\s*(and|మరియు|और)\s+/i, ''), price: money[1] || money[2] };
    const last = piece.match(/^(.*\D)[\s:=\-–—|]+(\d[\d,]*(?:\.\d+)?)$/);
    return last ? { name: last[1], price: last[2] } : { name: piece };
  }));
}

/** Finds the name and price columns by their headings, or by what is in them. */
export function itemsFromRows(rows: string[][]): ListItem[] {
  const filled = rows.filter((row) => row.some((cell) => cell.trim()));
  if (!filled.length) return [];
  const head = filled[0].map((cell) => cell.toLowerCase());
  const find = (...rules: RegExp[]) => rules.reduce((found, rule) => (found >= 0 ? found : head.findIndex((cell) => rule.test(cell))), -1);
  let price = find(/selling|sale (price|rate)/, /price|rate|amount/, /mrp/);
  let name = find(/(product|item).*(name|desc)|^(product|item|name)s?$/, /name|product|item|particular|description/);
  const headed = price >= 0 || name >= 0;
  const body = headed ? filled.slice(1) : filled;
  const columns = Math.max(...filled.map((row) => row.length));
  const share = (index: number, test: (cell: string) => boolean) => body.filter((row) => test(row[index] || '')).length / Math.max(1, body.length);
  const order = [...Array(columns).keys()];
  if (price < 0) price = order.filter((index) => index !== name && share(index, (cell) => toPrice(cell) !== null) > 0.6).pop() ?? -1;
  if (name < 0) name = order.filter((index) => index !== price).sort((a, b) => share(b, (cell) => /\p{L}{2}/u.test(cell)) - share(a, (cell) => /\p{L}{2}/u.test(cell)))[0] ?? 0;
  return tidyItems(body.map((row) => ({ name: row[name], price: price >= 0 ? row[price] : null })));
}

export function parseCsv(text: string): string[][] {
  const first = text.split('\n', 1)[0];
  const mark = ['\t', ';', ','].find((item) => first.includes(item)) || ',';
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (char === '"') quoted = false; else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === mark || char === '\n') {
      rows[rows.length - 1].push(cell.trim());
      cell = '';
      if (char === '\n') rows.push([]);
    } else if (char !== '\r' && char !== '\uFEFF') cell += char;
  }
  rows[rows.length - 1].push(cell.trim());
  return rows;
}

/** The first sheet of an .xlsx file. It is a zip of XML files, which the browser can open by itself. */
export async function parseXlsx(file: ArrayBuffer): Promise<string[][]> {
  const view = new DataView(file);
  let end = file.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('Not an Excel file');
  const files = new Map<string, { method: number; start: number; size: number; full: number }>();
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i -= 1) {
    const [name, extra, comment] = [28, 30, 32].map((offset) => view.getUint16(at + offset, true));
    const local = view.getUint32(at + 42, true);
    files.set(new TextDecoder().decode(new Uint8Array(file, at + 46, name)), {
      method: view.getUint16(at + 10, true), size: view.getUint32(at + 20, true), full: view.getUint32(at + 24, true),
      start: local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true),
    });
    at += 46 + name + extra + comment;
  }
  const open = async (path: string) => {
    const entry = files.get(path);
    if (!entry) return null;
    if (entry.full > 30_000_000) throw new Error('File too large');
    const bytes = new Blob([file.slice(entry.start, entry.start + entry.size)]);
    const text = entry.method === 0 ? await bytes.text() : await new Response(bytes.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    return new DOMParser().parseFromString(text, 'application/xml');
  };
  const sheet = await open([...files.keys()].filter((path) => /^xl\/worksheets\/[^/]+\.xml$/.test(path)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))[0]);
  if (!sheet) throw new Error('No sheet found');
  const shared = [...((await open('xl/sharedStrings.xml'))?.getElementsByTagName('si') || [])].map((item) => [...item.getElementsByTagName('t')].map((part) => part.textContent).join(''));
  return [...sheet.getElementsByTagName('row')].slice(0, 2000).map((row) => {
    const cells: string[] = [];
    for (const cell of row.getElementsByTagName('c')) {
      const letters = (cell.getAttribute('r') || '').replace(/\d/g, '');
      const column = letters ? [...letters].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1 : cells.length;
      if (column > 50) continue;
      const value = cell.getElementsByTagName('v')[0]?.textContent ?? '';
      cells[column] = cell.getAttribute('t') === 's' ? shared[Number(value)] || '' : cell.getAttribute('t') === 'inlineStr' ? cell.textContent || '' : value;
    }
    return Array.from(cells, (cell) => cell ?? '');
  });
}
