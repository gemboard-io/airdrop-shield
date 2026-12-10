// GemBoard Airdrop Shield: find the scam airdrops in a Solana wallet.
//
// GET /airdrop-shield?wallet=<solana address>
//
// 1. Solana RPC: every SPL / Token-2022 token account the wallet holds (NFTs skipped).
// 2. CoinGecko API (onchain): price, liquidity and pools for every token, in batches of 30.
// 3. Tokens with no real market get a closer look:
//    - name and symbol from the token's onchain metadata (Metaplex or Token-2022),
//    - mint / freeze authority from the mint account,
//    - CoinGecko token info (trust score, holders, honeypot flag) when CoinGecko knows the token.
// 4. Each token gets a plain-English verdict: scam airdrop, junk, or real.
//
// Read-only: nothing is signed, nothing is stored. The wallet address is never logged.

import { PublicKey } from "npm:@solana/web3.js@1.95.3";

const CG_KEY = Deno.env.get("COINGECKO_API_KEY") || "";
// Paid/Analyst keys use pro-api; without a key we fall back to CoinGecko's public onchain API (GeckoTerminal).
const CG_BASE = CG_KEY ? "https://pro-api.coingecko.com/api/v3/onchain" : "https://api.geckoterminal.com/api/v2";
const RPC = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";
const META_PROG = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
const TOKEN_PROGS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
const MAX_TOKENS = 200;      // token accounts looked at per wallet
const MAX_INFO = CG_KEY ? 40 : 8; // CoinGecko token-info lookups per scan (fewer on the public API)
const RENT_SOL = 0.00203928; // rent locked in one token account

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
const json = (d: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json", ...CORS, ...extra } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const num = (x: unknown) => { const v = parseFloat(String(x)); return Number.isFinite(v) ? v : null; };
const SOL_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

// Well-known tokens that are never spam, even when tiny.
const KNOWN = new Set([
  "So11111111111111111111111111111111111111112", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
]);
// Names that try to send you somewhere, or promise free money.
const LURE = /(https?:|www\.|t\.me\/|\.(com|io|net|org|xyz|app|fun|gg|site|online|top|vip|live|pro|cc|me|co|ai|claim|link|click)\b|\bclaim|airdrop|reward|visit|voucher|redeem|bonus|\bfree\b|giveaway|eligible|presale|\bsend\b)/i;
// Tickers scammers copy. A real one always has a market, so a copy without one is fake.
const BIG = new Set(["USDC", "USDT", "SOL", "WSOL", "ETH", "WETH", "BTC", "WBTC", "CBBTC", "JUP", "BONK", "WIF", "PYTH", "JTO", "RAY", "PUMP",
  "TRUMP", "MELANIA", "PENGU", "BNB", "DAI", "PYUSD", "USDE", "LINK", "UNI", "POPCAT", "MEW", "RENDER", "HNT", "W", "ORCA", "MSOL", "JITOSOL"]);

async function rpc(method: string, params: unknown[]) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }).catch(() => null);
    if (r && r.status === 429) { await sleep(1200 * (i + 1)); continue; }
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    return j?.result ?? null;
  }
  return null;
}

async function cg(path: string) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(CG_BASE + path, { headers: { accept: "application/json", ...(CG_KEY ? { "x-cg-pro-api-key": CG_KEY } : {}) } }).catch(() => null);
    if (r && r.status === 429) { await sleep(1500 * (i + 1)); continue; }
    if (!r || !r.ok) return null;
    return await r.json().catch(() => null);
  }
  return null;
}

type Market = { symbol: string; name: string; price: number | null; liq: number | null; vol24: number | null; pools: number };
// CoinGecko onchain: tokens/multi returns price, liquidity (total_reserve_in_usd), volume and top pools for up to 30 tokens per call.
async function markets(mints: string[]) {
  const out: Record<string, Market> = {};
  for (let i = 0; i < mints.length; i += 30) {
    const part = mints.slice(i, i + 30);
    const j = await cg(`/networks/solana/tokens/multi/${part.join(",")}?include=top_pools`);
    for (const d of j?.data || []) {
      const a = d.attributes || {};
      if (!a.address) continue;
      out[a.address] = {
        symbol: a.symbol || "", name: a.name || "",
        price: num(a.price_usd), liq: num(a.total_reserve_in_usd), vol24: num(a.volume_usd?.h24),
        pools: (d.relationships?.top_pools?.data || []).length,
      };
    }
    if (!CG_KEY && i + 30 < mints.length) await sleep(2100); // public API: stay under its rate limit
  }
  return out;
}

// CoinGecko onchain token info: trust score, holder count, honeypot flag (only for tokens CoinGecko indexes).
async function tokenInfo(mint: string) {
  const j = await cg(`/networks/solana/tokens/${mint}/info`);
  const a = j?.data?.attributes;
  if (!a) return null;
  return {
    gt_score: num(a.gt_score), holders: num(a.holders?.count), honeypot: a.is_honeypot === true,
    top10: num(a.holders?.distribution_percentage?.top_10),
  };
}

// Onchain name/symbol + mint/freeze authority, read straight from Solana.
function readStr(b: Uint8Array, o: number): [string, number] {
  const n = b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24);
  if (n < 0 || n > 200 || o + 4 + n > b.length) return ["", b.length];
  return [new TextDecoder().decode(b.slice(o + 4, o + 4 + n)), o + 4 + n];
}
const clean = (s: unknown) => String(s ?? "").replace(/\0/g, "").replace(/\s+/g, " ").trim().slice(0, 64);
async function onchainMeta(mints: string[]) {
  const out: Record<string, { symbol: string; name: string; mintAuth: boolean; freeze: boolean }> = {};
  const pdas = mints.map((m) => {
    try { return PublicKey.findProgramAddressSync([new TextEncoder().encode("metadata"), META_PROG.toBytes(), new PublicKey(m).toBytes()], META_PROG)[0].toBase58(); }
    catch { return null; }
  });
  for (let i = 0; i < mints.length; i += 100) {
    const part = mints.slice(i, i + 100), pp = pdas.slice(i, i + 100);
    const pdaList = pp.filter(Boolean) as string[];
    const [mintAccs, metaAccs] = await Promise.all([
      rpc("getMultipleAccounts", [part, { encoding: "jsonParsed" }]),
      pdaList.length ? rpc("getMultipleAccounts", [pdaList, { encoding: "base64" }]) : null,
    ]);
    const byPda: Record<string, any> = {};
    pdaList.forEach((p, k) => { byPda[p] = metaAccs?.value?.[k]; });
    part.forEach((m, k) => {
      const info = mintAccs?.value?.[k]?.data?.parsed?.info || {};
      let symbol = "", name = "";
      const ext = (info.extensions || []).find((e: any) => e.extension === "tokenMetadata");
      if (ext?.state) { name = clean(ext.state.name); symbol = clean(ext.state.symbol); }
      const acc = pp[k] ? byPda[pp[k] as string] : null;
      if (!name && acc?.data?.[0]) {
        try {
          const b = Uint8Array.from(atob(acc.data[0]), (c) => c.charCodeAt(0));
          let o = 65, n = "", s = "";
          [n, o] = readStr(b, o); [s, o] = readStr(b, o);
          name = clean(n); symbol = clean(s);
        } catch { /* unreadable metadata */ }
      }
      out[m] = { symbol, name, mintAuth: !!info.mintAuthority, freeze: !!info.freezeAuthority };
    });
  }
  return out;
}

async function scan(wallet: string) {
  const [a, b] = await Promise.all(TOKEN_PROGS.map((p) => rpc("getTokenAccountsByOwner", [wallet, { programId: p }, { encoding: "jsonParsed", commitment: "confirmed" }])));
  if (a == null && b == null) return { error: "rpc_busy" };
  const bal: Record<string, number> = {};
  let nfts = 0, accounts = 0, empty = 0;
  for (const acc of [...(a?.value || []), ...(b?.value || [])]) {
    const info = acc?.account?.data?.parsed?.info;
    if (!info?.mint) continue;
    accounts++;
    const amt = Number(info.tokenAmount?.uiAmount || 0);
    if (amt <= 0) { empty++; continue; }
    if (Number(info.tokenAmount?.decimals) === 0 && amt === 1) { nfts++; continue; } // NFT
    bal[info.mint] = (bal[info.mint] || 0) + amt;
  }
  const all = Object.keys(bal);
  const mints = all.filter((m) => !KNOWN.has(m)).slice(0, MAX_TOKENS);
  const mk = await markets(mints);

  // A token is "junk" when it has no price, or under $1,000 of liquidity behind it (nothing real to sell into).
  const junkIds = mints.filter((m) => { const x = mk[m]; return !x || x.price == null || (x.liq ?? 0) < 1000; });
  const meta = junkIds.length ? await onchainMeta(junkIds).catch(() => ({} as Record<string, any>)) : {};
  // CoinGecko info for junk tokens that CoinGecko does list (a pool existed at some point).
  const infoIds = junkIds.filter((m) => mk[m]).slice(0, MAX_INFO);
  const infos: Record<string, any> = {};
  for (let i = 0; i < infoIds.length; i += 5) {
    const got = await Promise.all(infoIds.slice(i, i + 5).map((m) => tokenInfo(m)));
    got.forEach((g, k) => { if (g) infos[infoIds[i + k]] = g; });
    if (!CG_KEY && i + 5 < infoIds.length) await sleep(2100);
  }

  const tokens = mints.map((m) => {
    const x = mk[m], md = meta[m] || {}, inf = infos[m];
    const symbol = clean(x?.symbol || md.symbol), name = clean(x?.name || md.name);
    const value = x?.price != null ? bal[m] * x.price : null;
    const junk = junkIds.includes(m);
    const flags: string[] = [];
    // A real token can still be "worth" more on paper than its pools could ever pay out.
    if (!junk && value != null && x?.liq != null && value > x.liq) flags.push("thin");
    if (junk) {
      if (LURE.test(symbol + " " + name)) flags.push("lure");
      if (BIG.has(symbol.toUpperCase().replace(/^\$/, ""))) flags.push("copycat");
      if (inf?.honeypot) flags.push("honeypot");
      flags.push(x ? "tiny" : "nomarket");
      if (md.mintAuth) flags.push("mint");
      if (md.freeze) flags.push("freeze");
    }
    const verdict = !junk ? "real" : flags.some((f) => f === "lure" || f === "copycat" || f === "honeypot") ? "scam" : "junk";
    return { mint: m, symbol, name, amount: bal[m], value, liq: x?.liq ?? null, vol24: x?.vol24 ?? null, gt_score: inf?.gt_score ?? null, holders: inf?.holders ?? null, verdict, flags };
  });
  const order: Record<string, number> = { scam: 0, junk: 1, real: 2 };
  tokens.sort((p, q) => order[p.verdict] - order[q.verdict] || (q.value ?? 0) - (p.value ?? 0));
  const n = (v: string) => tokens.filter((t) => t.verdict === v).length;
  const junkAccounts = n("scam") + n("junk");
  return {
    wallet_tokens: all.length + nfts, checked: mints.length, nfts,
    counts: { scam: n("scam"), junk: n("junk"), real: n("real") },
    // Closing a spam token's account returns its rent deposit to the wallet.
    reclaimable_sol: +((junkAccounts + empty) * RENT_SOL).toFixed(4), empty_accounts: empty, token_accounts: accounts,
    tokens,
    source: { market: CG_KEY ? "CoinGecko API (onchain)" : "CoinGecko onchain data via GeckoTerminal public API", chain: "Solana mainnet RPC" },
    at: new Date().toISOString(),
  };
}

const cache = new Map<string, { at: number; body: unknown }>();
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url);
  const wallet = (url.searchParams.get("wallet") || "").trim();
  if (url.searchParams.has("health")) return json({ ok: true, coingecko_key: !!CG_KEY });
  if (!SOL_ADDR.test(wallet)) return json({ error: "bad_wallet" }, 400);
  try { new PublicKey(wallet); } catch { return json({ error: "bad_wallet" }, 400); }
  const hit = cache.get(wallet);
  if (hit && Date.now() - hit.at < 60_000) return json(hit.body, 200, { "Cache-Control": "public, max-age=60" });
  try {
    const body: any = await scan(wallet);
    if (body.error) return json(body, 503);
    cache.set(wallet, { at: Date.now(), body });
    if (cache.size > 200) cache.delete(cache.keys().next().value!);
    return json(body, 200, { "Cache-Control": "public, max-age=60" });
  } catch (e) {
    console.error("scan failed", String(e).slice(0, 200));
    return json({ error: "server" }, 500);
  }
});
