import 'server-only';
import { readJSON, writeJSON } from './storage';
import { SIZES, type Size } from './products';

// Everything the owner edits on /admin. Nothing here is made up: empty fields stay hidden on the store.
export type Settings = {
  /** Units left per size. null = not tracked (always available), 0 = sold out. */
  stock: Record<Size, number | null>;
  sizeGuide: { unit: 'in' | 'cm'; rows: Record<Size, { chest: string; length: string }> };
  contact: { instagram: string; whatsapp: string; email: string };
  returnsPolicy: string;
};

const each = <T,>(make: () => T) => Object.fromEntries(SIZES.map(s => [s, make()])) as Record<Size, T>;

export const DEFAULT_SETTINGS: Settings = {
  stock: each(() => null),
  sizeGuide: { unit: 'in', rows: each(() => ({ chest: '', length: '' })) },
  contact: { instagram: '', whatsapp: '', email: '' },
  returnsPolicy: '',
};

const PATH = 'settings.json';
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Accepts anything (stored file or admin form) and returns clean settings. */
export function sanitize(input: unknown): Settings {
  const i = (input && typeof input === 'object' ? input : {}) as Partial<Record<keyof Settings, any>>;
  const stock = each<number | null>(() => null);
  const guide = DEFAULT_SETTINGS.sizeGuide.rows;
  const rows = each(() => ({ chest: '', length: '' }));
  for (const s of SIZES) {
    const v = i.stock?.[s];
    stock[s] = v === null || v === undefined || v === '' ? null : Math.max(0, Math.min(100000, Math.floor(Number(v)) || 0));
    rows[s] = { chest: text(i.sizeGuide?.rows?.[s]?.chest, 12) || guide[s].chest, length: text(i.sizeGuide?.rows?.[s]?.length, 12) || guide[s].length };
  }
  return {
    stock,
    sizeGuide: { unit: i.sizeGuide?.unit === 'cm' ? 'cm' : 'in', rows },
    contact: {
      instagram: text(i.contact?.instagram, 60).replace(/^@+/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[^A-Za-z0-9._]/g, ''),
      whatsapp: text(i.contact?.whatsapp, 24).replace(/[^\d+]/g, ''),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(i.contact?.email, 120)) ? text(i.contact?.email, 120) : '',
    },
    returnsPolicy: text(i.returnsPolicy, 3000),
  };
}

export async function getSettings(): Promise<Settings> {
  try { return sanitize(await readJSON(PATH)); } catch (e) { console.error('settings read failed', e); return DEFAULT_SETTINGS; }
}

export async function saveSettings(input: unknown): Promise<Settings> {
  const clean = sanitize(input);
  await writeJSON(PATH, clean);
  return clean;
}

/** wa.me wants the number with country code and no plus; Nigerian numbers written 080… become 23480… */
export function whatsappLink(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0') && d.length === 11) d = '234' + d.slice(1);
  return `https://wa.me/${d}`;
}

export const guideFilled = (s: Settings) => SIZES.some(z => s.sizeGuide.rows[z].chest || s.sizeGuide.rows[z].length);
