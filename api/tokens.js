// GET /api/tokens — the token list the site and the Oracle use (live feed if ELYSIUM_TOKENS_URL is set).
import { loadTokens } from './_tokens.js';

export default async function handler(req, res) {
  const { list, live } = await loadTokens();
  res.setHeader('cache-control', 's-maxage=60, stale-while-revalidate=300');
  res.status(200).json({ demo: !live, tokens: list });
}
