// Mock mode: fake Flutterwave and Shipbubble so the whole checkout can be clicked through without real
// accounts (used for local testing). It can never switch on in production.
export const mockMode = () => process.env.MOCK_SERVICES === 'true' && process.env.VERCEL_ENV !== 'production';
