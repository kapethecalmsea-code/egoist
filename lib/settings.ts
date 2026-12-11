import 'server-only';
import { readJSON, updateJSON } from './storage';
import { SIZES, type Size } from './products';

// Everything the owner edits on /admin. Nothing here is made up: empty fields stay hidden on the store
// (policy pages fall back to the drafts in lib/policies.ts until the owner writes their own).
export type Sender = { name: string; phone: string; email: string; address: string; formatted: string; addressCode: number };
export type Parcel = { weightKg: number; length: number; width: number; height: number };

export type Settings = {
  /** Units left per size. null = not tracked (always available), 0 = sold out. */
  stock: Record<Size, number | null>;
  sizeGuide: { unit: 'in' | 'cm'; rows: Record<Size, { chest: string; length: string }> };
  contact: { instagram: string; whatsapp: string; email: string };
  returnsPolicy: string;
  policies: { privacy: string; delivery: string };
  shipping: {
    /** Where couriers collect from. Set only through the validated pickup-address action, never the general form. */
    sender: Sender | null;
    /** Shipbubble package category (Fashion). */
    categoryId: number | null;
    /** One packed tee. Extra tees add to the height. */
    parcel: Parcel;
  };
};

const each = <T,>(make: () => T) => Object.fromEntries(SIZES.map(s => [s, make()])) as Record<Size, T>;

export const DEFAULT_PARCEL: Parcel = { weightKg: 0.4, length: 35, width: 28, height: 4 };

export const DEFAULT_SETTINGS: Settings = {
  stock: each(() => null),
  sizeGuide: { unit: 'in', rows: each(() => ({ chest: '', length: '' })) },
  contact: { instagram: '', whatsapp: '', email: '' },
  returnsPolicy: '',
  policies: { privacy: '', delivery: '' },
  shipping: { sender: null, categoryId: null, parcel: DEFAULT_PARCEL },
};

const PATH = 'settings.json';
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : fallback;
};

function cleanSender(v: unknown): Sender | null {
  const s = v as Partial<Sender> | null;
  if (!s || typeof s.addressCode !== 'number' || !Number.isFinite(s.addressCode)) return null;
  return { name: text(s.name, 80), phone: text(s.phone, 24), email: text(s.email, 120), address: text(s.address, 300), formatted: text(s.formatted, 300), addressCode: s.addressCode };
}

/** Accepts anything (stored file or admin form) and returns clean settings. */
export function sanitize(input: unknown): Settings {
  const i = (input && typeof input === 'object' ? input : {}) as Partial<Record<keyof Settings, any>>;
  const stock = each<number | null>(() => null);
  const rows = each(() => ({ chest: '', length: '' }));
  for (const s of SIZES) {
    const v = i.stock?.[s];
    stock[s] = v === null || v === undefined || v === '' ? null : Math.max(0, Math.min(100000, Math.floor(Number(v)) || 0));
    rows[s] = { chest: text(i.sizeGuide?.rows?.[s]?.chest, 12), length: text(i.sizeGuide?.rows?.[s]?.length, 12) };
  }
  const p = i.shipping?.parcel ?? {};
  return {
    stock,
    sizeGuide: { unit: i.sizeGuide?.unit === 'cm' ? 'cm' : 'in', rows },
    contact: {
      instagram: text(i.contact?.instagram, 60).replace(/^@+/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[^A-Za-z0-9._]/g, ''),
      whatsapp: text(i.contact?.whatsapp, 24).replace(/[^\d+]/g, ''),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(i.contact?.email, 120)) ? text(i.contact?.email, 120) : '',
    },
    returnsPolicy: text(i.returnsPolicy, 4000),
    policies: { privacy: text(i.policies?.privacy, 8000), delivery: text(i.policies?.delivery, 4000) },
    shipping: {
      sender: cleanSender(i.shipping?.sender),
      categoryId: typeof i.shipping?.categoryId === 'number' ? i.shipping.categoryId : null,
      parcel: {
        weightKg: num(p.weightKg, 0.05, 30, DEFAULT_PARCEL.weightKg),
        length: num(p.length, 1, 200, DEFAULT_PARCEL.length),
        width: num(p.width, 1, 200, DEFAULT_PARCEL.width),
        height: num(p.height, 1, 200, DEFAULT_PARCEL.height),
      },
    },
  };
}

export async function getSettings(): Promise<Settings> {
  try { return sanitize(await readJSON(PATH)); } catch (e) { console.error('settings read failed', e); return DEFAULT_SETTINGS; }
}

/** Saves the owner's form. The pickup address can't be changed from here (it must be validated first). */
export async function saveSettings(input: unknown): Promise<Settings> {
  const fromForm = sanitize(input);
  return updateJSON<Settings>(PATH, current => {
    const cur = sanitize(current);
    return { ...fromForm, shipping: { ...fromForm.shipping, sender: cur.shipping.sender, categoryId: cur.shipping.categoryId } };
  });
}

export async function setSender(sender: Sender, categoryId: number | null): Promise<Settings> {
  return updateJSON<Settings>(PATH, current => {
    const cur = sanitize(current);
    return { ...cur, shipping: { ...cur.shipping, sender, categoryId: categoryId ?? cur.shipping.categoryId } };
  });
}

/**
 * Takes paid units off tracked sizes. Returns the sizes that didn't have enough left
 * (two people paying for the last one at the same moment), so the owner can be told.
 */
export async function takeStock(counts: Partial<Record<Size, number>>): Promise<Size[]> {
  let short: Size[] = [];
  await updateJSON<Settings>(PATH, current => {
    const cur = sanitize(current);
    short = [];
    for (const [size, n] of Object.entries(counts) as [Size, number][]) {
      const left = cur.stock[size];
      if (left === null) continue;
      if (left < n) short.push(size);
      cur.stock[size] = Math.max(0, left - n);
    }
    return cur;
  });
  return short;
}

/** wa.me wants the number with country code and no plus; Nigerian numbers written 080… become 23480… */
export function whatsappNumber(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0') && d.length === 11) d = '234' + d.slice(1);
  return d;
}
export function whatsappLink(raw: string, message?: string): string {
  const d = whatsappNumber(raw);
  if (!d) return '';
  return `https://wa.me/${d}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export const guideFilled = (s: Settings) => SIZES.some(z => s.sizeGuide.rows[z].chest || s.sizeGuide.rows[z].length);
