// Site-wide settings. Edit this file to go live: CA, buy link, X account, contracts.
export const SITE = {
  name: 'Aelisium',
  ticker: 'AELISIUM',
  ca: '0x62cfd510be0b7c820a6edb5ef9c41172f258b2e7',            // token contract address — once set, the top bar shows it and copies it
  buy: '',           // full URL to buy the token (e.g. its Montra page)
  x: 'https://x.com/Aelisiumcom',
};

export const CHAIN = {
  id: 99901,
  hex: '0x1863d',
  name: 'Elysium',
  rpc: 'https://rpc.elysium.kinetiq.xyz',
  explorer: 'https://elysium.kinetiq.xyz/explorer',
  currency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
};

// Ramses CL pool USDC (token0) / WHYPE (token1): live dollar price of HYPE.
export const HYPE_USD_POOL = '0xD329b88BA62483918c3F6c9421178345cF9EEBc2';

// Aelisium vault factory. Empty until the contracts are deployed: minting stays off until then.
export const CONTRACTS = { factory: '', zap: '' };

export const txUrl = (h) => `${CHAIN.explorer}/tx/${h}`;
export const addressUrl = (a) => `${CHAIN.explorer}/address/${a}`;
export const blockUrl = (n) => `${CHAIN.explorer}/block/${n}`;
