# Aelisium

Quantum-safe composite vaults on Elysium, with **the Oracle**, an AI agent (Groq) that designs vault recipes.

## Structure

```
index.html, style.css, app.js   the site (static)
oracle.js                       the Oracle chat on the page
api/oracle.js                   the AI agent (Vercel serverless function, Groq + tool calling)
api/_tokens.js                  Elysium token data + recipe builder
img/                            assets
```

## Déploiement sur Vercel

1. Importer le dépôt GitHub dans Vercel (Framework preset : **Other**, pas de build).
2. Settings → Environment Variables :
   - `GROQ_API_KEY` : ta clé Groq (obligatoire)
   - `GROQ_MODEL` : optionnel, par défaut `llama-3.3-70b-versatile`
   - `ELYSIUM_TOKENS_URL` : optionnel, URL d'un flux JSON de tokens Elysium (voir plus bas)
3. Redeploy.

## Comment marche l'Oracle

`POST /api/oracle` avec `{ "messages": [{ "role": "user", "content": "..." }] }`.

L'agent a trois outils :
- `search_tokens` : liste et trie les tokens (volume, liquidité, holders, mcap, variation)
- `get_token` : un token précis
- `propose_recipe` : la recette finale (1 à 16 tokens, poids calculés côté serveur : equal / volume / liquidity / mcap / custom)

Il répond avec `{ reply, recipe, demo }`. Il ne touche jamais aux fonds : l'utilisateur signe lui-même.
Limite : 25 questions par IP toutes les 10 minutes.

## Données des tokens

Tant que `ELYSIUM_TOKENS_URL` n'est pas défini, l'Oracle utilise une **liste de démo** (noms inventés) et le dit dans ses réponses.
Pour brancher les vraies données, l'URL doit renvoyer un tableau JSON (ou `{ "tokens": [...] }`) :

```json
[{ "symbol": "HYPE", "name": "Hyperliquid", "address": "0x…", "price": 31.4, "change24h": 2.8,
   "volume24h": 18400000, "liquidity": 42000000, "holders": 51200, "mcap": 10500000000, "category": "major" }]
```

Catégories reconnues : `major`, `stable`, `meme`, `ai`, `defi`, `infra`, `launch`.

## Crédits

Tableaux : The Cleveland Museum of Art, Open Access (CC0). Photo du temple d'Héphaïstos : George E. Koronaios (CC0).
