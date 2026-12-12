// The catalogue. Prices live here on the server: the order API never trusts a price sent by the browser.
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export type Size = (typeof SIZES)[number];

export type Product = { id: string; name: string; price: number; img: string; /** short points for the Description row on the store */ details?: string[] };

export const PRODUCTS: Record<string, Product> = {
  tee: {
    id: 'tee', name: 'Protect the Ego Tee', price: 30000, img: '/tee-text.webp',
    details: ['Black tee', 'PROTECT THE EGO. across the chest in heavy yellow', 'Full Egoist crest across the back'],
  },
};

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
