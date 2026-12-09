// The catalogue. Prices live here on the server: the order API never trusts a price sent by the browser.
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export type Size = (typeof SIZES)[number];

export type Product = { id: string; name: string; price: number; img: string };

export const PRODUCTS: Record<string, Product> = {
  tee: { id: 'tee', name: 'Protect the Ego Tee', price: 30000, img: '/tee-text.webp' },
};

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
