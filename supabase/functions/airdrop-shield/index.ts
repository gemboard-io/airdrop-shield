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
// The scan is read-only: nothing is signed, nothing is stored. The wallet address is never logged.
//
// Clean up (optional, the user's own wallet signs):
// POST /airdrop-shield?cleanup=1  {wallet, mints:[...], empty:true}
//   Builds unsigned transactions that burn the chosen scam/junk tokens and close their token
//   accounts (plus empty accounts), so the rent deposit goes back to the wallet. Only tokens this
//   scanner itself marks scam or junk, worth under $25, can be included. Every transaction is
//   simulated before it is returned.
// POST /airdrop-shield?send=1  {tx}  relays a transaction the user signed (token burn/close only).
// GET  /airdrop-shield?status=sig1,sig2  confirmation status.

import { Buffer } from "node:buffer";
import { ComputeBudgetProgram, PublicKey, Transaction, TransactionInstruction } from "npm:@solana/web3.js@1.95.3";

const CG_KEY = Deno.env.get("COINGECKO_API_KEY") || "";
// Paid/Analyst keys use pro-api; without a key we fall back to CoinGecko's public onchain API (GeckoTerminal).
const CG_BASE = CG_KEY ? "https://pro-api.coingecko.com/api/v3/onchain" : "https://api.geckoterminal.com/api/v2";
const RPC = Deno.env.get("SOLANA_RPC_URL") || "https://api.mainnet-beta.solana.com";
const META_PROG = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
const TOKEN_PROGS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
const MAX_TOKENS = 200;      // token accounts looked at per wallet
const MAX_INFO = CG_KEY ? 40 : 8; // CoinGecko token-info lookups per scan (fewer on the public API)

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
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

// Same call, but keeps the RPC error (needed for simulation and sending).
async function rpcFull(method: string, params: unknown[]) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }).catch(() => null);
    if (r && r.status === 429) { await sleep(1200 * (i + 1)); continue; }
    if (!r) return { error: { message: "network" } };
    return await r.json().catch(() => ({ error: { message: "bad_json" } }));
  }
  return { error: { message: "rate_limited" } };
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
  const rent: Record<string, number> = {}; // lamports held by each mint's token accounts (their rent deposit)
  let nfts = 0, accounts = 0, empty = 0, emptyLamports = 0;
  for (const acc of [...(a?.value || []), ...(b?.value || [])]) {
    const info = acc?.account?.data?.parsed?.info;
    if (!info?.mint) continue;
    accounts++;
    const amt = Number(info.tokenAmount?.uiAmount || 0);
    const lam = Number(acc?.account?.lamports || 0);
    if (amt <= 0) { if (!info.isNative && !KNOWN.has(info.mint)) { empty++; emptyLamports += lam; } continue; }
    if (Number(info.tokenAmount?.decimals) === 0 && amt === 1) { nfts++; continue; } // NFT
    bal[info.mint] = (bal[info.mint] || 0) + amt;
    rent[info.mint] = (rent[info.mint] || 0) + lam;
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
    return { mint: m, symbol, name, amount: bal[m], rent_sol: +((rent[m] || 0) / 1e9).toFixed(6), value, liq: x?.liq ?? null, vol24: x?.vol24 ?? null, gt_score: inf?.gt_score ?? null, holders: inf?.holders ?? null, verdict, flags };
  });
  const order: Record<string, number> = { scam: 0, junk: 1, real: 2 };
  tokens.sort((p, q) => order[p.verdict] - order[q.verdict] || (q.value ?? 0) - (p.value ?? 0));
  const n = (v: string) => tokens.filter((t) => t.verdict === v).length;
  // Real deposits, read from each account (older accounts hold ~0.00204 SOL, newer ones less).
  const spamLamports = tokens.filter((t) => t.verdict !== "real").reduce((a, t) => a + (rent[t.mint] || 0), 0);
  return {
    wallet_tokens: all.length + nfts, checked: mints.length, nfts,
    counts: { scam: n("scam"), junk: n("junk"), real: n("real") },
    // Closing a spam token's account returns its rent deposit to the wallet.
    reclaimable_sol: +((spamLamports + emptyLamports) / 1e9).toFixed(4), empty_accounts: empty, empty_sol: +(emptyLamports / 1e9).toFixed(5), token_accounts: accounts,
    tokens,
    source: { market: CG_KEY ? "CoinGecko API (onchain)" : "CoinGecko onchain data via GeckoTerminal public API", chain: "Solana mainnet RPC" },
    at: new Date().toISOString(),
  };
}

// ---------- Clean up: burn spam + close token accounts ----------
const TOKEN_PROG_SET = new Set(TOKEN_PROGS);
const CB_PROG = ComputeBudgetProgram.programId.toBase58();
// Phantom adds Lighthouse assertion instructions to transactions it signs. They only check state and
// make the transaction fail if something unexpected would happen, so they are safe to relay.
const LIGHTHOUSE = "L2TExMFKdjpN9kozasaurPirfHy9P8sbXoAN1qA3S95";
const MAX_BURN_USD = 25;   // anything worth more should be sold, not burned
const MAX_ITEMS = 120;     // accounts handled per clean-up request
const PER_TX = 10;         // accounts per transaction (also kept under the 1232-byte limit)
const PRIORITY = 20_000;   // micro-lamports per compute unit (a fraction of a cent per transaction)

type Item = { kind: "burn" | "close"; account: string; mint: string; prog: string; raw: string; dec: number; lamports: number };

function itemIxs(it: Item, owner: PublicKey) {
  const prog = new PublicKey(it.prog), acct = new PublicKey(it.account);
  const out: TransactionInstruction[] = [];
  if (it.kind === "burn") {
    // BurnChecked (instruction 15): amount u64 + decimals u8. Works for SPL Token and Token-2022.
    const d = new Uint8Array(10);
    d[0] = 15; new DataView(d.buffer).setBigUint64(1, BigInt(it.raw), true); d[9] = it.dec;
    out.push(new TransactionInstruction({ programId: prog, data: Buffer.from(d), keys: [
      { pubkey: acct, isSigner: false, isWritable: true },
      { pubkey: new PublicKey(it.mint), isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: false },
    ] }));
  }
  // CloseAccount (instruction 9): the rent deposit goes back to the owner.
  out.push(new TransactionInstruction({ programId: prog, data: Buffer.from([9]), keys: [
    { pubkey: acct, isSigner: false, isWritable: true },
    { pubkey: owner, isSigner: false, isWritable: true },
    { pubkey: owner, isSigner: true, isWritable: false },
  ] }));
  return out;
}

function buildTx(items: Item[], owner: PublicKey, blockhash: string, units: number) {
  const tx = new Transaction({ feePayer: owner, recentBlockhash: blockhash });
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: PRIORITY }));
  for (const it of items) tx.add(...itemIxs(it, owner));
  return tx;
}
const b64 = (tx: Transaction) => tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
const fits = (tx: Transaction) => { try { return tx.serializeMessage().length + 1 + 64 <= 1232; } catch { return false; } };

async function simulate(tx: Transaction) {
  const r: any = await rpcFull("simulateTransaction", [b64(tx), { encoding: "base64", sigVerify: false, replaceRecentBlockhash: true, commitment: "confirmed" }]);
  const v = r?.result?.value;
  if (!v) return { ok: false, units: 0, err: r?.error?.message || "simulate_failed" };
  return { ok: v.err == null, units: Number(v.unitsConsumed || 0), err: v.err ? JSON.stringify(v.err).slice(0, 120) : null };
}

async function cleanupPlan(wallet: string, wanted: string[], withEmpty: boolean) {
  const owner = new PublicKey(wallet);
  // Verdicts come from this scanner, never from the request: a "real" token can't be burned.
  const hit = cache.get(wallet);
  const s: any = hit && Date.now() - hit.at < 120_000 ? hit.body : await scan(wallet);
  if (s.error) return s;
  const burnable = new Map<string, any>();
  for (const t of s.tokens || []) if (t.verdict !== "real" && (t.value == null || t.value < MAX_BURN_USD)) burnable.set(t.mint, t);
  const want = new Set(wanted);
  const skipped: { mint: string; reason: string }[] = [];
  for (const m of want) if (!burnable.has(m)) skipped.push({ mint: m, reason: "not_allowed" });

  // Fresh token accounts, straight from the chain.
  const lists = await Promise.all(TOKEN_PROGS.map((p) => rpc("getTokenAccountsByOwner", [wallet, { programId: p }, { encoding: "jsonParsed", commitment: "confirmed" }])));
  const items: Item[] = [];
  lists.forEach((l, k) => {
    for (const acc of l?.value || []) {
      const info = acc?.account?.data?.parsed?.info;
      if (!info?.mint || info.isNative || KNOWN.has(info.mint) || info.owner !== wallet) continue;
      const raw = String(info.tokenAmount?.amount ?? "0"), dec = Number(info.tokenAmount?.decimals ?? 0);
      const base = { account: acc.pubkey, mint: info.mint, prog: TOKEN_PROGS[k], raw, dec, lamports: Number(acc.account.lamports || 0) };
      if (info.state === "frozen") { if (want.has(info.mint)) skipped.push({ mint: info.mint, reason: "frozen" }); continue; }
      if (raw === "0") { if (withEmpty) items.push({ kind: "close", ...base }); continue; }
      if (want.has(info.mint) && burnable.has(info.mint)) items.push({ kind: "burn", ...base });
    }
  });
  // Burns first (they matter most to the user), then empty accounts.
  items.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "burn" ? -1 : 1));
  const todo = items.slice(0, MAX_ITEMS);

  const bh: any = await rpc("getLatestBlockhash", [{ commitment: "confirmed" }]);
  if (!bh?.value?.blockhash) return { error: "rpc_busy" };
  const blockhash = bh.value.blockhash;

  // Group into transactions that fit, simulate each, and drop accounts that fail on their own.
  const groups: Item[][] = [];
  let cur: Item[] = [];
  for (const it of todo) {
    const next = [...cur, it];
    if (next.length > PER_TX || !fits(buildTx(next, owner, blockhash, 1_400_000))) { if (cur.length) groups.push(cur); cur = [it]; }
    else cur = next;
  }
  if (cur.length) groups.push(cur);

  const ready: { items: Item[]; units: number }[] = [];
  for (const g of groups) {
    const sim = await simulate(buildTx(g, owner, blockhash, 1_400_000));
    if (sim.ok) { ready.push({ items: g, units: sim.units }); continue; }
    const good: Item[] = []; let units = 0;
    for (const it of g) {
      const one = await simulate(buildTx([it], owner, blockhash, 1_400_000));
      if (one.ok) { good.push(it); units += one.units; } else skipped.push({ mint: it.mint, reason: "simulation_failed" });
    }
    if (good.length) ready.push({ items: good, units });
  }

  const txs = ready.map((r) => b64(buildTx(r.items, owner, blockhash, Math.min(1_400_000, Math.ceil(r.units * 1.5) + 5000))));
  const done = ready.flatMap((r) => r.items);
  const lamportsBack = done.reduce((a, it) => a + it.lamports, 0);
  const feeLamports = ready.reduce((a, r) => a + 5000 + Math.ceil(((Math.ceil(r.units * 1.5) + 5000) * PRIORITY) / 1e6), 0);
  return {
    txs, blockhash, last_valid_block_height: bh.value.lastValidBlockHeight,
    burn: done.filter((i) => i.kind === "burn").map((i) => i.mint),
    burn_count: done.filter((i) => i.kind === "burn").length, close_count: done.filter((i) => i.kind === "close").length,
    sol_back: +(lamportsBack / 1e9).toFixed(5), fee_sol: +(feeLamports / 1e9).toFixed(6),
    skipped, more: items.length > todo.length,
  };
}

// Relay a signed transaction, but only one that does nothing except burn/close tokens.
async function relay(txB64: string) {
  let tx: Transaction;
  try { tx = Transaction.from(Buffer.from(txB64, "base64")); } catch { return { error: "bad_tx" }; }
  const progs = tx.instructions.map((ix) => ix.programId.toBase58());
  const reject = (error: string) => { console.warn("relay rejected", error, JSON.stringify(progs.map((p) => p.slice(0, 6)))); return { error }; };
  if (!progs.length || progs.some((p) => p !== CB_PROG && p !== LIGHTHOUSE && !TOKEN_PROG_SET.has(p))) return reject("not_cleanup");
  if (!tx.instructions.some((ix) => TOKEN_PROG_SET.has(ix.programId.toBase58()))) return reject("not_cleanup");
  if (tx.instructions.some((ix) => TOKEN_PROG_SET.has(ix.programId.toBase58()) && ix.data[0] !== 15 && ix.data[0] !== 9)) return reject("not_cleanup");
  if (!tx.signatures.length || !tx.signatures[0].signature) return reject("unsigned");
  try { if (!tx.verifySignatures()) return reject("bad_signature"); } catch { return reject("bad_signature"); }
  const r: any = await rpcFull("sendTransaction", [txB64, { encoding: "base64", skipPreflight: false, preflightCommitment: "confirmed", maxRetries: 5 }]);
  if (r?.result) return { signature: r.result };
  const detail = String(r?.error?.message || "").slice(0, 160);
  console.warn("relay send failed", detail);
  return { error: "send_failed", detail };
}

const cache = new Map<string, { at: number; body: unknown }>();
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url);
  if (url.searchParams.has("health")) return json({ ok: true, coingecko_key: !!CG_KEY });

  if (url.searchParams.has("status")) {
    const sigs = (url.searchParams.get("status") || "").split(",").filter((x) => /^[1-9A-HJ-NP-Za-km-z]{60,100}$/.test(x)).slice(0, 20);
    if (!sigs.length) return json({ error: "bad_sig" }, 400);
    const r: any = await rpc("getSignatureStatuses", [sigs, { searchTransactionHistory: false }]);
    return json({ statuses: (r?.value || []).map((v: any, i: number) => ({ sig: sigs[i], status: v?.confirmationStatus || null, err: v?.err ? true : false })) });
  }
  if (req.method === "POST" && url.searchParams.has("send")) {
    const body: any = await req.json().catch(() => ({}));
    if (typeof body.tx !== "string" || body.tx.length > 3000) return json({ error: "bad_tx" }, 400);
    const r: any = await relay(body.tx);
    return json(r, r.error ? 400 : 200);
  }
  if (req.method === "POST" && url.searchParams.has("cleanup")) {
    const body: any = await req.json().catch(() => ({}));
    const w = String(body.wallet || "").trim();
    if (!SOL_ADDR.test(w)) return json({ error: "bad_wallet" }, 400);
    try { new PublicKey(w); } catch { return json({ error: "bad_wallet" }, 400); }
    const mints = (Array.isArray(body.mints) ? body.mints : []).filter((m: unknown) => typeof m === "string" && SOL_ADDR.test(m)).slice(0, 300);
    try {
      const r: any = await cleanupPlan(w, mints, body.empty !== false);
      return json(r, r.error ? 503 : 200);
    } catch (e) {
      console.error("cleanup failed", String(e).slice(0, 200));
      return json({ error: "server" }, 500);
    }
  }

  const wallet = (url.searchParams.get("wallet") || "").trim();
  if (!SOL_ADDR.test(wallet)) return json({ error: "bad_wallet" }, 400);
  try { new PublicKey(wallet); } catch { return json({ error: "bad_wallet" }, 400); }
  const hit = cache.get(wallet);
  if (hit && Date.now() - hit.at < 60_000 && !url.searchParams.has("fresh")) return json(hit.body, 200, { "Cache-Control": "public, max-age=60" });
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
