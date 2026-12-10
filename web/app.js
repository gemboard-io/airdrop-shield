/* GemBoard Airdrop Shield — front end. Plain JS, no build step. */
(function () {
  "use strict";
  var API = "https://tgziiwkkvihuobrwduos.supabase.co/functions/v1/airdrop-shield";
  var $ = function (id) { return document.getElementById(id); };

  // ---------- text (English / Japanese) ----------
  var T = {
    en: {
      kicker: "Airdrop Shield · Solana",
      title: "Tokens you never bought? Find the scams before you click.",
      lede: "Scammers drop worthless tokens into thousands of wallets with names like “🎁 Airdrop — claim now” or a fake website. Paste your Solana wallet and see, in plain English, which tokens are scam airdrops, which are junk, and which are real.",
      ph: "Your Solana wallet address", check: "Check wallet",
      connect: "Or connect a wallet (read-only)", connect_note: "We only read your address. Nothing is ever signed.",
      no_wallet: "No Solana wallet found in this browser. Paste your address instead.",
      privacy: "Read-only. We never ask you to sign anything, and we don't store your address.",
      loading: "Checking every token in the wallet against CoinGecko market data and the Solana chain… this can take up to a minute for busy wallets.",
      headline: "{s} scam airdrop{sp} · {j} junk · {r} real",
      headline_clean: "No scam airdrops found. {r} real token{rp}.",
      t_scam: "Scam airdrops", t_junk: "Junk (no market)", t_real: "Real tokens", t_sol: "SOL locked in spam accounts",
      adv_h: "What to do:",
      adv1: "Never visit a website written in a token's name, and never connect your wallet to it. That's how wallets get drained.",
      adv2: "Don't try to sell or “claim” junk tokens. There is no real market, and swap prompts on fake sites are traps.",
      adv3: "Hide them in your wallet app (Phantom and Solflare both have a hide / spam option). Burning them from inside your wallet app gives back the small SOL deposit each token account holds, about {sol} SOL here.",
      adv_ok: "Nothing suspicious in the tokens we checked. Still: never click links in token names, and never connect your wallet to a site a token points you to.",
      scam_h: "Scam airdrops", scam_p: "These were sent to you to lure you to a scam site. Their names are shown as plain text on purpose: don't type them into your browser.",
      junk_h: "Junk tokens", junk_p: "No price, or under $1,000 of liquidity behind them. Usually spam or dead coins. They can't really be sold.",
      real_h: "Real tokens", real_p: "These trade on real markets. Value uses CoinGecko prices. Check any coin's safety grade on GemBoard before buying more.",
      th_token: "Token", th_why: "Why", th_mint: "Mint address", th_value: "Value", th_liq: "Liquidity",
      grade: "Safety grade →",
      f_lure: "Bait name: site, claim or reward", f_copycat: "Copies a well-known coin", f_honeypot: "Honeypot: can't be sold",
      f_nomarket: "No market at all", f_tiny: "Almost no liquidity", f_mint: "Dev can still mint", f_freeze: "Dev can freeze wallets",
      f_thin: "Worth less than shown: pool too small",
      share_h: "Share your result", share_btn: "Share card", share_x: "Post on X",
      share_note: "The card shows only counts, never your address.",
      card_kicker: "Airdrop Shield", card_title: "I checked my wallet for scam airdrops", card_cta: "Got tokens you never bought? Check yours free:",
      card_scam: "Scam\nairdrops", card_junk: "Junk\ntokens", card_real: "Real\ntokens", card_sol: "SOL to\nreclaim",
      share_text: "I checked my Solana wallet: {s} scam airdrops, {j} junk tokens, {r} real 🛡️ Got tokens you never bought? Check yours free:",
      meta: "Checked {c} of {t} tokens ({n} NFTs skipped). Market data: {src}. Checked {at}.",
      e_bad: "That doesn't look like a Solana wallet address.", e_busy: "The Solana network is busy right now. Try again in a minute.", e_server: "Something went wrong. Try again in a minute.",
      how_h: "How it works",
      how1: "We read every token account in the wallet straight from the Solana chain (NFTs are skipped).",
      how2: "CoinGecko's onchain data tells us which tokens have a real price and real liquidity behind them.",
      how3: "Tokens without a real market get a closer look: their onchain name and symbol, whether the developer can still mint or freeze, and CoinGecko's trust data.",
      how4: "Names that push a website, a “claim” or a reward, or that copy a famous coin like USDC or JUP, are marked as scam airdrops.",
      attr: "Market data provided by", attr2: "Solana data from the Solana RPC",
      nfa: "Automated checks, not financial advice", source: "Source code",
    },
    ja: {
      kicker: "エアドロップ・シールド · Solana",
      title: "買った覚えのないトークン？クリックする前に詐欺を見抜こう。",
      lede: "詐欺師は「🎁エアドロップ — 今すぐ受け取り」や偽サイトのアドレスのような名前の無価値なトークンを、何千ものウォレットに送りつけています。Solanaのウォレットアドレスを貼り付けるだけで、どれが詐欺エアドロップで、どれがジャンクで、どれが本物かを分かりやすく表示します。",
      ph: "あなたのSolanaウォレットアドレス", check: "診断する",
      connect: "またはウォレットを接続（読み取り専用）", connect_note: "アドレスを読み取るだけです。署名は一切求めません。",
      no_wallet: "このブラウザにSolanaウォレットが見つかりません。アドレスを貼り付けてください。",
      privacy: "読み取り専用です。署名を求めることはなく、アドレスも保存しません。",
      loading: "ウォレット内のすべてのトークンを、CoinGeckoの市場データとSolanaチェーンで確認しています…トークンが多いウォレットは最大1分ほどかかります。",
      headline: "詐欺エアドロップ{s}件 · ジャンク{j}件 · 本物{r}件",
      headline_clean: "詐欺エアドロップは見つかりませんでした。本物のトークン{r}件。",
      t_scam: "詐欺エアドロップ", t_junk: "ジャンク（市場なし）", t_real: "本物のトークン", t_sol: "スパムに眠るSOL",
      adv_h: "やるべきこと：",
      adv1: "トークン名に書かれたサイトには絶対にアクセスせず、ウォレットも接続しないでください。資産を抜き取られる典型的な手口です。",
      adv2: "ジャンクトークンを売ろうとしたり「受け取り」をしたりしないでください。実際の市場はなく、偽サイトのスワップ画面は罠です。",
      adv3: "ウォレットアプリで非表示にしましょう（PhantomもSolflareも非表示・スパム機能があります）。ウォレットアプリ内からバーンすると、各トークン口座に預けられた少額のSOL（ここでは約{sol} SOL）が戻ってきます。",
      adv_ok: "確認したトークンに怪しいものはありませんでした。それでも、トークン名のリンクは絶対にクリックせず、トークンが案内するサイトにウォレットを接続しないでください。",
      scam_h: "詐欺エアドロップ", scam_p: "詐欺サイトへ誘導するために送りつけられたトークンです。名前はわざとリンクにせず表示しています。ブラウザに入力しないでください。",
      junk_h: "ジャンクトークン", junk_p: "価格がない、または流動性が1,000ドル未満のトークンです。多くはスパムか死んだコインで、実質的に売却できません。",
      real_h: "本物のトークン", real_p: "実際の市場で取引されています。評価額はCoinGeckoの価格です。買い増す前にGemBoardで安全性グレードを確認しましょう。",
      th_token: "トークン", th_why: "理由", th_mint: "ミントアドレス", th_value: "評価額", th_liq: "流動性",
      grade: "安全性グレード →",
      f_lure: "誘導する名前：サイト・受け取り・報酬", f_copycat: "有名コインの名前をコピー", f_honeypot: "ハニーポット：売却不可",
      f_nomarket: "市場がまったくない", f_tiny: "流動性がほぼゼロ", f_mint: "開発者が追加発行できる", f_freeze: "開発者がウォレットを凍結できる",
      f_thin: "表示より価値は低い：プールが小さすぎる",
      share_h: "結果をシェア", share_btn: "カードをシェア", share_x: "Xに投稿",
      share_note: "カードには件数だけが表示され、アドレスは表示されません。",
      card_kicker: "エアドロップ・シールド", card_title: "ウォレットの詐欺エアドロップをチェックしました", card_cta: "買った覚えのないトークンがありますか？無料で診断：",
      card_scam: "詐欺\nエアドロップ", card_junk: "ジャンク\nトークン", card_real: "本物の\nトークン", card_sol: "回収できる\nSOL",
      share_text: "Solanaウォレットを診断しました：詐欺エアドロップ{s}件・ジャンク{j}件・本物{r}件 🛡️ 買った覚えのないトークンはありませんか？無料で診断：",
      meta: "{t}種類中{c}種類のトークンを確認（NFT {n}件は対象外）。市場データ：{src}。確認日時：{at}。",
      e_bad: "Solanaのウォレットアドレスではないようです。", e_busy: "Solanaネットワークが混雑しています。1分ほどしてからもう一度お試しください。", e_server: "エラーが発生しました。1分ほどしてからもう一度お試しください。",
      how_h: "仕組み",
      how1: "ウォレット内のすべてのトークン口座を、Solanaチェーンから直接読み取ります（NFTは除外）。",
      how2: "CoinGeckoのオンチェーンデータで、実際の価格と流動性があるトークンを判定します。",
      how3: "市場のないトークンは、オンチェーンの名前とシンボル、開発者が追加発行・凍結できるか、CoinGeckoの信頼データで詳しく調べます。",
      how4: "サイトや「受け取り」「報酬」へ誘導する名前、USDCやJUPなど有名コインを真似た名前は、詐欺エアドロップと判定します。",
      attr: "市場データ提供：", attr2: "SolanaデータはSolana RPCから取得",
      nfa: "自動チェックであり、投資助言ではありません", source: "ソースコード",
    },
  };
  var lang = "en";
  try { lang = localStorage.getItem("as_lang") || (/^ja/i.test(navigator.language) ? "ja" : "en"); } catch (e) {}
  function t(k, v) {
    var s = (T[lang] && T[lang][k]) || T.en[k] || k;
    if (v) Object.keys(v).forEach(function (n) { s = s.split("{" + n + "}").join(v[n]); });
    return s;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i")); });
    document.querySelectorAll("[data-ph]").forEach(function (el) { el.placeholder = t(el.getAttribute("data-ph")); });
    document.querySelectorAll(".lang button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-l") === lang); });
    if (data) render();
  }
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { lang = b.getAttribute("data-l"); try { localStorage.setItem("as_lang", lang); } catch (e) {} applyLang(); });
  });

  // ---------- scan ----------
  var data = null;
  var SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  function show(id, on) { $(id).classList.toggle("hidden", !on); }
  function scan(addr) {
    addr = (addr || "").trim();
    show("err", false);
    if (!SOL.test(addr)) { $("err").textContent = t("e_bad"); show("err", true); return; }
    try { history.replaceState(null, "", "?wallet=" + addr); } catch (e) {}
    data = null; show("out", false); show("loading", true);
    $("f").querySelector("button").disabled = true;
    fetch(API + "?wallet=" + encodeURIComponent(addr))
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        show("loading", false);
        if (!res.ok || res.j.error) { $("err").textContent = t(res.j.error === "bad_wallet" ? "e_bad" : res.j.error === "rpc_busy" ? "e_busy" : "e_server"); show("err", true); return; }
        data = res.j; render(); show("out", true);
        $("out").scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch(function () { show("loading", false); $("err").textContent = t("e_server"); show("err", true); })
      .then(function () { $("f").querySelector("button").disabled = false; });
  }
  $("f").addEventListener("submit", function (e) { e.preventDefault(); scan($("addr").value); });

  // Read-only connect: we ask the wallet for its public address and nothing else.
  $("connect").addEventListener("click", function () {
    var p = (window.phantom && window.phantom.solana) || window.solflare || window.backpack || window.solana;
    if (!p || !p.connect) { $("err").textContent = t("no_wallet"); show("err", true); return; }
    Promise.resolve(p.connect()).then(function (r) {
      var pk = (r && r.publicKey) || p.publicKey;
      var a = pk && pk.toString ? pk.toString() : "";
      if (a) { $("addr").value = a; scan(a); }
    }).catch(function () {});
  });

  // ---------- render ----------
  var FCLS = { lure: "bad", copycat: "bad", honeypot: "bad", nomarket: "warn", tiny: "warn", mint: "info", freeze: "info", thin: "warn" };
  function usd(v) {
    if (v == null) return "–";
    if (v >= 1e9) return "$" + (v / 1e9).toFixed(2) + "B";
    if (v >= 1e6) return "$" + (v / 1e6).toFixed(2) + "M";
    if (v >= 1e3) return "$" + (v / 1e3).toFixed(1) + "K";
    if (v >= 1) return "$" + v.toFixed(2);
    return "$" + v.toPrecision(2);
  }
  function short(a) { return a.slice(0, 4) + "…" + a.slice(-4); }
  function label(tk) {
    var s = (tk.symbol || "?") + (tk.name && tk.name !== tk.symbol ? " · " + tk.name : "");
    return s.length > 60 ? s.slice(0, 59) + "…" : s;
  }
  function chips(fl) { return fl.map(function (f) { return '<span class="chip ' + (FCLS[f] || "info") + '">' + esc(t("f_" + f)) + "</span>"; }).join(""); }
  function render() {
    var c = data.counts, toks = data.tokens || [];
    var scam = toks.filter(function (x) { return x.verdict === "scam"; });
    var junk = toks.filter(function (x) { return x.verdict === "junk"; });
    var real = toks.filter(function (x) { return x.verdict === "real"; });
    $("headline").textContent = c.scam || c.junk
      ? t("headline", { s: c.scam, sp: c.scam === 1 ? "" : "s", j: c.junk, r: c.real })
      : t("headline_clean", { r: c.real, rp: c.real === 1 ? "" : "s" });
    var tiles = [["t_scam", c.scam, "var(--pink)"], ["t_junk", c.junk, "var(--gold)"], ["t_real", c.real, "var(--green)"], ["t_sol", Number(data.reclaimable_sol).toFixed(2), "var(--ink)"]];
    $("tiles").innerHTML = tiles.map(function (x) { return '<div><b style="color:' + x[2] + '">' + esc(x[1]) + "</b><span>" + esc(t(x[0])) + "</span></div>"; }).join("");
    $("advice").innerHTML = c.scam || c.junk
      ? "<b>" + esc(t("adv_h")) + "</b><ul><li>" + esc(t("adv1")) + "</li><li>" + esc(t("adv2")) + "</li><li>" + esc(t("adv3", { sol: Number(data.reclaimable_sol).toFixed(2) })) + "</li></ul>"
      : esc(t("adv_ok"));
    // Token names are inserted as escaped text, never as links: many of them are phishing URLs.
    function row(tk) { return '<tr><td class="tok">' + esc(label(tk)) + "</td><td>" + chips(tk.flags) + '</td><td class="mint hide-m">' + esc(short(tk.mint)) + "</td></tr>"; }
    $("scam-rows").innerHTML = scam.map(row).join("");
    show("scam-box", scam.length > 0);
    $("junk-rows").innerHTML = junk.map(row).join("");
    $("junk-n").textContent = "(" + junk.length + ")";
    show("junk-box", junk.length > 0);
    $("real-rows").innerHTML = real.map(function (tk) {
      return '<tr><td class="tok">' + esc(label(tk)) + (tk.flags.length ? "<br>" + chips(tk.flags) : "") + '</td><td class="r">' + esc(usd(tk.value)) + '</td><td class="r hide-m">' + esc(usd(tk.liq)) +
        '</td><td class="r"><a href="https://gemboard.io/coin.html?chain=solana&address=' + encodeURIComponent(tk.mint) + '" target="_blank" rel="noopener">' + esc(t("grade")) + "</a></td></tr>";
    }).join("");
    show("real-box", real.length > 0);
    $("meta").textContent = t("meta", { c: data.checked, t: data.wallet_tokens, n: data.nfts, src: data.source && data.source.market, at: new Date(data.at).toLocaleString(lang === "ja" ? "ja-JP" : "en-US") });
    drawCard();
    $("share-x").href = "https://x.com/intent/post?text=" + encodeURIComponent(t("share_text", { s: c.scam, j: c.junk, r: c.real })) + "&url=" + encodeURIComponent("https://gemboard.io/airdrops/");
  }

  // ---------- share card ----------
  function drawCard() {
    var c = data.counts, cv = $("card"), x = cv.getContext("2d");
    var sans = lang === "ja" ? "'IBM Plex Sans JP', sans-serif" : "'IBM Plex Sans', sans-serif";
    x.fillStyle = "#0A0A0A"; x.fillRect(0, 0, 1200, 630);
    x.strokeStyle = "#2A2A2A"; x.lineWidth = 2; x.strokeRect(24, 24, 1152, 582);
    x.fillStyle = "#D9B24C"; x.font = "600 26px 'IBM Plex Mono', monospace"; x.fillText("◆ GEMBOARD · " + t("card_kicker").toUpperCase(), 64, 92);
    x.fillStyle = "#F2EFE8"; x.font = "600 " + (lang === "ja" ? 42 : 50) + "px " + sans; x.fillText(t("card_title"), 64, 164);
    var cells = [["card_scam", c.scam, "#E0457B"], ["card_junk", c.junk, "#D9B24C"], ["card_real", c.real, "#4FC48D"], ["card_sol", Number(data.reclaimable_sol).toFixed(2), "#F2EFE8"]];
    cells.forEach(function (k, i) {
      var left = 64 + i * 272;
      x.fillStyle = "#151515"; x.fillRect(left, 214, 248, 230);
      x.fillStyle = k[2]; x.fillRect(left, 214, 248, 6);
      var v = String(k[1]); x.font = "700 " + (v.length > 4 ? 64 : v.length > 3 ? 84 : 104) + "px 'IBM Plex Mono', monospace"; x.fillText(v, left + 24, 348);
      x.fillStyle = "#9C978C"; x.font = "500 25px " + sans;
      t(k[0]).split("\n").forEach(function (ln, j) { x.fillText(ln, left + 24, 398 + j * 30); });
    });
    x.fillStyle = "#F2EFE8"; x.font = "500 30px " + sans; x.fillText(t("card_cta"), 64, 530);
    x.fillStyle = "#D9B24C"; x.font = "600 30px 'IBM Plex Mono', monospace"; x.fillText("gemboard.io/airdrops", 64, 572);
    x.fillStyle = "#5E5A52"; x.font = "400 18px 'IBM Plex Sans', sans-serif"; x.textAlign = "right"; x.fillText("Market data: CoinGecko", 1136, 572); x.textAlign = "left";
  }
  $("share-btn").addEventListener("click", function () {
    var c = data.counts;
    $("card").toBlob(function (blob) {
      var file = new File([blob], "airdrop-shield.png", { type: "image/png" });
      var txt = t("share_text", { s: c.scam, j: c.junk, r: c.real }) + " https://gemboard.io/airdrops/";
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: txt }).catch(function () {}); return; }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    }, "image/png");
  });

  applyLang();
  var q = new URLSearchParams(location.search).get("wallet");
  if (q) { $("addr").value = q; scan(q); }
})();
