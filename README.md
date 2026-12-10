# 🛡️ Airdrop Shield: find the scam tokens in your Solana wallet

**Live app: https://gemboard.io/airdrops/**  
**Demo video (1:22, narrated, includes Clean up): https://x.com/gemboardio/status/2130931595565584747**

Scammers send worthless tokens to thousands of Solana wallets. They carry names like `jupfinally.com 🎁 Airdrop`, `MAD Presale, Send upto 20 SOL`, or a fake `USDC`. The token is the bait. The real attack is the website in its name, where a "claim" button drains the wallet.

Airdrop Shield is for the person who opens Phantom, sees tokens they never bought, and wonders whether they hit the jackpot. They paste their wallet address (or connect their wallet) and get a plain-English answer for every token:

- 🔴 **Scam airdrop:** the name pushes a site, a claim or a reward, copies a famous coin, or CoinGecko flags it as a honeypot.
- 🟡 **Junk:** no price, or under $1,000 of liquidity. It can't really be sold.
- 🟢 **Real:** trades on a real market, with value from CoinGecko prices.

It also says what to do: never visit the site, never "claim", hide or burn the tokens from inside your wallet app, and roughly how much SOL is locked in the spam token accounts. Results can be shared as an image that shows only counts, never the address. The page is in English and Japanese.

Then, if they want, **Clean up** burns the spam and closes those token accounts in transactions their own wallet signs, so the SOL deposit locked in each account comes back to them.

Checking is read-only and nothing is stored. Token names are shown as plain text on purpose, so none of the phishing links can be clicked.

Airdrop Shield is built by [GemBoard](https://gemboard.io), a free A–F safety grader for new coins.

![Airdrop Shield home](docs/1-home.png)

## What was built for the Long Tail hackathon (from Dec 1, 2026)

GemBoard (gemboard.io) existed before the hackathon as a coin safety board. **Airdrop Shield is a new, separate feature built from Dec 9, 2026 (Clean up added Dec 10)**, and everything in this repo is that new feature:

- `supabase/functions/airdrop-shield/`: a new scanner API that combines Solana RPC, Solana onchain metadata and the CoinGecko onchain API into one verdict per token.
- `web/`: a new standalone page (live at gemboard.io/airdrops/) with wallet connect, verdict tables, advice, share card, and English and Japanese text.
- **Clean up** (Dec 10): burn spam tokens and close their accounts to get the rent back, signed in the user's own wallet.

GemBoard's existing grading engine, board and site are not part of this submission. The only link to them is a "Safety grade →" button on real tokens.

## How CoinGecko API is used

CoinGecko data decides which tokens are real.

| What | CoinGecko endpoint | Used for |
|---|---|---|
| Market check for every token in the wallet, 30 per call | `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | `price_usd`, `total_reserve_in_usd` (liquidity), `volume_usd.h24`, pools. A token with no price, or under $1,000 of liquidity, is junk. A real token whose paper value exceeds its pool liquidity gets a "worth less than shown" warning. |
| Deeper look at suspicious tokens CoinGecko indexes | `GET /onchain/networks/solana/tokens/{address}/info` | `is_honeypot` (a honeypot is marked as a scam), `gt_score` (trust score), holder count |

- With a CoinGecko API key (`COINGECKO_API_KEY`), calls go to `pro-api.coingecko.com` with the `x-cg-pro-api-key` header. Without one, the same onchain endpoints are read from CoinGecko's public GeckoTerminal API, slower and rate limited.
- CoinGecko is credited on the page ("Market data provided by CoinGecko") and on every share card.

## How Solana is used

- **Wallet contents:** `getTokenAccountsByOwner` for both the SPL Token and Token-2022 programs. NFTs (decimals 0, amount 1) and empty accounts are separated out.
- **Onchain token names:** many spam tokens are unknown to any market data provider, so the scanner derives each mint's **Metaplex metadata PDA** (`findProgramAddressSync`), batch-reads them with `getMultipleAccounts`, and decodes name and symbol from the raw account data. For Token-2022 mints it reads the `tokenMetadata` extension.
- **Mint and freeze authority:** read from the parsed mint account. "Dev can still mint" and "Dev can freeze wallets" are shown on junk tokens.
- **Rent locked in spam:** each token account holds a rent deposit (about 0.00204 SOL for older accounts, less for newer ones). The scanner reads the real deposit held by each spam and empty account and adds them up, so users see how much SOL Clean up gives back.
- **Wallet connect:** Phantom, Solflare or Backpack `connect()` gets the public address for the check. Nothing is signed during a check.
- **Clean up (burn + close, signed by the user):**
  - `POST ?cleanup=1` builds transactions with SPL Token / Token-2022 `BurnChecked` (instruction 15) and `CloseAccount` (instruction 9), plus a small compute-unit price. The rent deposit (about 0.00204 SOL for older accounts, less for newer ones) goes back to the wallet.
  - Safety rules are enforced on the server, not trusted from the browser: only tokens the scanner itself marks scam or junk, worth under $25, can be burned. Real tokens, SOL, USDC, USDT, NFTs and frozen accounts are never included.
  - Every transaction is run through `simulateTransaction` before it is shown to the user. If a batch fails, each account is tested alone and the ones that can't be burned are left out.
  - The user reviews the list, sees the SOL coming back and the network fee, then approves in their own wallet (`signAllTransactions`). The page sends the signed transactions through `POST ?send=1`, which relays only signed, valid transactions that contain nothing but compute-budget, burn and close instructions, then tracks confirmation with `getSignatureStatuses`.
  - The browser uses a small local bundle of `@solana/web3.js` (`web/sol-tx.min.js`, the `Transaction` class only), loaded only when the user starts a clean-up.

## Run it yourself

Requirements: [Supabase CLI](https://supabase.com/docs/guides/cli) (or any Deno runtime) and a free [CoinGecko API key](https://www.coingecko.com/en/api). The key is optional but recommended.

```bash
git clone <this repo> && cd airdrop-shield
cp .env.example .env              # then put your own key in .env (never commit it)

# Option A: Supabase
supabase functions serve airdrop-shield --env-file .env --no-verify-jwt
# -> http://localhost:54321/functions/v1/airdrop-shield?wallet=<address>

# Option B: plain Deno
deno run --allow-net --allow-env --env-file=.env supabase/functions/airdrop-shield/index.ts
# -> http://localhost:8000/?wallet=<address>
```

Front end: open `web/index.html` in a browser, or serve the folder (`npx serve web`). To use your local API, change `API` at the top of `web/app.js`.

To deploy: `supabase functions deploy airdrop-shield --no-verify-jwt`, then `supabase secrets set COINGECKO_API_KEY=...`. Host `web/` on any static host.

### API

`GET /airdrop-shield?wallet=<solana address>`

```jsonc
{
  "wallet_tokens": 1113, "checked": 200, "nfts": 249,
  "counts": { "scam": 19, "junk": 156, "real": 25 },
  "reclaimable_sol": 0.38,
  "tokens": [
    { "mint": "GmWL…NFfL", "symbol": "JUPDROP", "name": "jupfinally.com 🎁 Airdrop",
      "verdict": "scam", "flags": ["lure", "nomarket", "mint", "freeze"], "value": null, "liq": null }
  ],
  "source": { "market": "CoinGecko API (onchain)", "chain": "Solana mainnet RPC" }
}
```

`GET /airdrop-shield?health=1` reports whether a CoinGecko key is configured. It never returns the key.

Clean up:

- `POST /airdrop-shield?cleanup=1` with `{"wallet": "...", "mints": ["..."], "empty": true}` returns unsigned, simulated transactions (base64) plus `burn_count`, `close_count`, `sol_back`, `fee_sol` and any `skipped` tokens with a reason.
- `POST /airdrop-shield?send=1` with `{"tx": "<signed base64>"}` relays a signed clean-up transaction and returns its `signature`.
- `GET /airdrop-shield?status=<sig1>,<sig2>` returns confirmation status.

## Screenshots

| Results | Clean up | Share card |
|---|---|---|
| ![results](docs/2-results.png) | ![clean up](docs/5-cleanup.png) | ![card](docs/4-share-card.png) |

The screenshots show a scan of a well-known public Solana wallet with over 1,000 tokens.

## Limits

- Up to 200 token types are checked per wallet. The page says how many were checked.
- "Scam" is a pattern match on bait names, copied tickers and CoinGecko's honeypot flag. "Junk" means no real market. Neither is a guarantee, and a "real" token can still be a bad investment. These are automated checks, not financial advice.
- Clean up handles up to 120 accounts per round; a wallet with more spam just runs it again. Burning is permanent, so anything worth $1 or more starts unticked and anything worth $25 or more can't be burned at all.
- Clean up was tested by simulating every generated transaction against a real public wallet with 170+ spam tokens (all burns and closes succeed in simulation). Real signing depends on the user's wallet app.

## License

MIT. See `LICENSE`.
