// The exact text a creator signs to publish a vault. Shared by the server (verify) and the page (sign).
export function forgeMessage({ name, symbol, items, address, nonce }) {
  return [
    'Aelisium — create vault',
    `Name: ${name}`,
    `Symbol: ${symbol}`,
    `Recipe: ${items.map(it => `${it.symbol} ${it.weight}%`).join(', ')}`,
    `Creator: ${String(address).toLowerCase()}`,
    `Nonce: ${nonce}`,
    'This signature only publishes the recipe. It does not move any funds.'
  ].join('\n');
}
