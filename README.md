# Aelisium

Quantum-safe composite vaults on Elysium (chain 99901), with **the Oracle**, an AI agent (Groq) that designs vault recipes.

## Pages

| URL | What it does |
|---|---|
| `/` | Home: intro animation, live HYPE price and block, featured vaults |
| `/vaults` | Every vault with its picture and token icons; search, filters (All / Community / Examples / Mine), sort |
| `/vault?id=…` | One vault: recipe donut, 7-day estimate, creator, mint / redeem panel |
| `/oracle` | Chat with the Oracle, then name the vault, pick a picture, sign with your wallet and publish |
| `/network` | Live Elysium: block height, block time, gas, HYPE price, latest blocks, "Add Elysium to wallet" |
| `/security`, `/docs` | Post-quantum signatures, lifecycle, roadmap, FAQ |

## What is live

- **Wallet**: any EIP-1193 wallet (MetaMask, Rabby…). Connect switches or adds Elysium automatically, shows address and HYPE balance.
- **Chain data**: read from `https://rpc.elysium.kinetiq.xyz` through `/api/rpc`. HYPE price comes from the Ramses USDC/WHYPE pool.
- **Vault creation**: the creator signs a plain text message (no funds move); `/api/vaults` checks the signature and saves the vault.
- **Mint / redeem**: the panel is ready but stays off until the vault contracts are deployed — then set `CONTRACTS.factory` in `js/config.js`.

## Settings (`js/config.js`)

`SITE.ca` (token address — the top bar shows and copies it), `SITE.buy` (buy link), `SITE.x` (X account), `CONTRACTS` (after deployment).

## Vercel

- Framework preset **Other**, Root Directory empty, no build command.
- Environment variables:
  - `GROQ_API_KEY` (required, the Oracle)
  - `BLOB_READ_WRITE_TOKEN` (required to keep created vaults: Vercel → Storage → Create → Blob → connect to the project; Vercel adds it automatically). Without it, vaults are kept in memory and disappear on redeploy.
  - `GROQ_MODEL`, `ELYSIUM_TOKENS_URL`, `ELYSIUM_RPC` (optional)

## Token data

HYPE is priced live on chain. Other tokens are a demo list (invented names) until `ELYSIUM_TOKENS_URL` points to a JSON feed:
`[{ "symbol", "name", "address", "price", "change24h", "volume24h", "liquidity", "holders", "mcap", "category" }]`.

## Credits

Pictures: The Cleveland Museum of Art, Open Access (CC0). Temple of Hephaestus photo: George E. Koronaios (CC0).
