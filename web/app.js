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
      connect: "Or connect a wallet (read-only)", connect_note: "Checking only reads your address. You sign nothing unless you choose Clean up.",
      no_wallet: "No Solana wallet found in this browser. On a phone, open this page inside your wallet app's browser. To just check, paste your address instead.",
      open_phantom: "Open in Phantom", open_solflare: "Open in Solflare",
      privacy: "Checking is read-only, and we don't store your address. Clean up is optional and always approved in your own wallet.",
      loading: "Checking every token in the wallet against CoinGecko market data and the Solana chain… this can take up to a minute for busy wallets.",
      headline: "{s} scam airdrop{sp} · {j} junk · {r} real",
      headline_clean: "No scam airdrops found. {r} real token{rp}.",
      t_scam: "Scam airdrops", t_junk: "Junk (no market)", t_real: "Real tokens", t_sol: "SOL locked in spam accounts",
      adv_h: "What to do:",
      adv1: "Never visit a website written in a token's name, and never connect your wallet to it. That's how wallets get drained.",
      adv2: "Don't try to sell or “claim” junk tokens. There is no real market, and swap prompts on fake sites are traps.",
      adv3: "Hide them in your wallet app, or use Clean up below: it burns the spam and gives back the small SOL deposit each token account holds, about {sol} SOL here.",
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
      cl_h: "Clean up: burn the spam, get your SOL back",
      cl_p: "Every spam token sits in its own token account that holds a small SOL deposit. Clean up burns the spam and closes those accounts, so the deposit comes back to you. Your wallet shows exactly what will happen before you approve.",
      cl_sum: "{n} spam token{np} selected, plus {e} empty account{ep} · about {sol} SOL back",
      cl_review: "Review what will be burned",
      cl_note: "Only tokens this page marks scam or junk, worth under $25, can be burned. Real tokens are never touched. Anything worth $1 or more starts unticked: tick it only if you are sure.",
      cl_connect: "Connect wallet to clean up", cl_go: "Clean up {n} token{np}", cl_go_empty: "Close {e} empty account{ep}",
      cl_prep: "Preparing the transactions and test-running each one on Solana…",
      cl_confirm: "Burning is permanent. You'll approve {k} transaction{kp} in your wallet: {b} token{bp} burned and {c} token account{cp} closed. About {sol} SOL comes back; network fees are about {fee} SOL.",
      cl_approve: "Approve in my wallet", cl_cancel_btn: "Cancel",
      cl_sign: "Approve in your wallet…", cl_send: "Sending… {d} of {k} confirmed",
      cl_done: "Done. {b} spam token{bp} burned and {c} account{cp} closed. About {sol} SOL is back in your wallet.",
      cl_more: "More spam is left. Press Clean up again for the next batch.",
      cl_none: "Nothing to clean up right now.", cl_wrong: "The connected wallet isn't the wallet you checked. Connect the same wallet to clean it up.",
      cl_cancel: "Cancelled. Nothing was changed.", cl_fail: "{f} transaction{fp} didn't go through and changed nothing. You can try again.",
      cl_skip: "{n} token{np} couldn't be included (frozen by its creator, or it can't be burned) and will stay as is.",
      cl_err: "Couldn't prepare the clean-up. Try again in a minute.", cl_tx: "Transactions:",
    },
    ja: {
      kicker: "エアドロップ・シールド · Solana",
      title: "買った覚えのないトークン？クリックする前に詐欺を見抜こう。",
      lede: "詐欺師は「🎁エアドロップ — 今すぐ受け取り」や偽サイトのアドレスのような名前の無価値なトークンを、何千ものウォレットに送りつけています。Solanaのウォレットアドレスを貼り付けるだけで、どれが詐欺エアドロップで、どれがジャンクで、どれが本物かを分かりやすく表示します。",
      ph: "あなたのSolanaウォレットアドレス", check: "診断する",
      connect: "またはウォレットを接続（読み取り専用）", connect_note: "診断はアドレスを読み取るだけです。「お掃除」を選ばない限り署名は不要です。",
      no_wallet: "このブラウザにSolanaウォレットが見つかりません。スマホの場合は、ウォレットアプリ内のブラウザでこのページを開いてください。診断だけならアドレスを貼り付けてください。",
      open_phantom: "Phantomで開く", open_solflare: "Solflareで開く",
      privacy: "診断は読み取り専用で、アドレスも保存しません。「お掃除」は任意で、必ずご自身のウォレットで承認します。",
      loading: "ウォレット内のすべてのトークンを、CoinGeckoの市場データとSolanaチェーンで確認しています…トークンが多いウォレットは最大1分ほどかかります。",
      headline: "詐欺エアドロップ{s}件 · ジャンク{j}件 · 本物{r}件",
      headline_clean: "詐欺エアドロップは見つかりませんでした。本物のトークン{r}件。",
      t_scam: "詐欺エアドロップ", t_junk: "ジャンク（市場なし）", t_real: "本物のトークン", t_sol: "スパムに眠るSOL",
      adv_h: "やるべきこと：",
      adv1: "トークン名に書かれたサイトには絶対にアクセスせず、ウォレットも接続しないでください。資産を抜き取られる典型的な手口です。",
      adv2: "ジャンクトークンを売ろうとしたり「受け取り」をしたりしないでください。実際の市場はなく、偽サイトのスワップ画面は罠です。",
      adv3: "ウォレットアプリで非表示にするか、下の「お掃除」を使いましょう。スパムをバーンすると、各トークン口座に預けられた少額のSOL（ここでは約{sol} SOL）が戻ってきます。",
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
      cl_h: "お掃除：スパムをバーンしてSOLを取り戻す",
      cl_p: "スパムトークンはそれぞれ専用のトークン口座に入っていて、口座ごとに少額のSOLが預けられています。「お掃除」はスパムをバーンして口座を閉じるので、そのSOLがあなたに戻ります。承認前に、何が起きるかをウォレットがそのまま表示します。",
      cl_sum: "スパムトークン{n}件と空の口座{e}件を選択中 · 約{sol} SOLが戻ります",
      cl_review: "バーンする内容を確認",
      cl_note: "このページが詐欺・ジャンクと判定した、評価額25ドル未満のトークンだけがバーンできます。本物のトークンには一切触れません。1ドル以上のものは最初からチェックを外しています。確実な場合だけチェックしてください。",
      cl_connect: "ウォレットを接続してお掃除", cl_go: "{n}件をお掃除", cl_go_empty: "空の口座{e}件を閉じる",
      cl_prep: "トランザクションを準備し、Solana上で1件ずつテスト実行しています…",
      cl_confirm: "バーンは取り消せません。ウォレットで{k}件のトランザクションを承認します：トークン{b}件をバーンし、トークン口座{c}件を閉じます。約{sol} SOLが戻り、ネットワーク手数料は約{fee} SOLです。",
      cl_approve: "ウォレットで承認する", cl_cancel_btn: "キャンセル",
      cl_sign: "ウォレットで承認してください…", cl_send: "送信中… {k}件中{d}件確定",
      cl_done: "完了。スパムトークン{b}件をバーンし、口座{c}件を閉じました。約{sol} SOLがウォレットに戻りました。",
      cl_more: "まだスパムが残っています。もう一度「お掃除」を押すと次の分を処理します。",
      cl_none: "今はお掃除するものがありません。", cl_wrong: "接続中のウォレットは、診断したウォレットと違います。同じウォレットを接続してください。",
      cl_cancel: "キャンセルしました。何も変更されていません。", cl_fail: "{f}件のトランザクションが通らず、何も変更されませんでした。もう一度お試しください。",
      cl_skip: "{n}件は含められませんでした（作成者による凍結、またはバーン不可）。そのまま残ります。",
      cl_err: "お掃除の準備ができませんでした。1分ほどしてからもう一度お試しください。", cl_tx: "トランザクション：",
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
  var data = null, cur = "", wal = null;
  var SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  function show(id, on) { $(id).classList.toggle("hidden", !on); }
  function scan(addr) {
    addr = (addr || "").trim();
    show("err", false);
    if (!SOL.test(addr)) { $("err").textContent = t("e_bad"); show("err", true); return; }
    try { history.replaceState(null, "", "?wallet=" + addr); } catch (e) {}
    var keep = arguments[1] === true;
    cur = addr; data = null;
    if (!keep) { show("out", false); show("loading", true); }
    $("f").querySelector("button").disabled = true;
    fetch(API + "?wallet=" + encodeURIComponent(addr) + (keep ? "&fresh=" + Date.now() : ""))
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        show("loading", false);
        if (!res.ok || res.j.error) { $("err").textContent = t(res.j.error === "bad_wallet" ? "e_bad" : res.j.error === "rpc_busy" ? "e_busy" : "e_server"); show("err", true); return; }
        data = res.j; render(); show("out", true);
        if (!keep) $("out").scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch(function () { show("loading", false); $("err").textContent = t("e_server"); show("err", true); })
      .then(function () { $("f").querySelector("button").disabled = false; });
  }
  $("f").addEventListener("submit", function (e) { e.preventDefault(); scan($("addr").value); });

  // Connect asks the wallet for its public address only. Signing happens only in Clean up, and only after the user approves.
  function connectWallet() {
    var p = (window.phantom && window.phantom.solana) || window.solflare || window.backpack || window.solana;
    if (!p || !p.connect) { noWallet(); return Promise.resolve(null); }
    return Promise.resolve(p.connect()).then(function (r) {
      var pk = (r && r.publicKey) || p.publicKey;
      var a = pk && pk.toString ? pk.toString() : "";
      wal = a ? { p: p, addr: a } : null;
      return wal;
    }).catch(function () { return null; });
  }
  // No wallet in this browser (most phones): offer to reopen this page inside the Phantom or Solflare app.
  function noWallet() {
    var here = location.origin + location.pathname + (cur ? "?wallet=" + encodeURIComponent(cur) : "");
    var u = encodeURIComponent(here), ref = encodeURIComponent(location.origin);
    var html = esc(t("no_wallet")) + '<p class="actions"><a class="btn" href="https://phantom.app/ul/browse/' + u + "?ref=" + ref + '">' + esc(t("open_phantom")) +
      '</a> <a class="btn out" href="https://solflare.com/ul/v1/browse/' + u + "?ref=" + ref + '">' + esc(t("open_solflare")) + "</a></p>";
    if (data && !$("clean").classList.contains("hidden")) { status(html, true); return; }
    $("err").innerHTML = html; show("err", true); $("err").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  $("connect").addEventListener("click", function () {
    connectWallet().then(function (w) { if (w) { $("addr").value = w.addr; scan(w.addr); } });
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
    renderClean(scam.concat(junk));
    $("meta").textContent = t("meta", { c: data.checked, t: data.wallet_tokens, n: data.nfts, src: data.source && data.source.market, at: new Date(data.at).toLocaleString(lang === "ja" ? "ja-JP" : "en-US") });
    drawCard();
    $("share-x").href = "https://x.com/intent/post?text=" + encodeURIComponent(t("share_text", { s: c.scam, j: c.junk, r: c.real })) + "&url=" + encodeURIComponent("https://gemboard.io/airdrops/");
  }


  // ---------- clean up: burn spam, close accounts, get the rent back ----------
  // The server builds and test-runs the transactions; the user's own wallet signs them.
  var MAX_BURN = 25, picked = {}, plan = null, busy = false, lastErr = "";
  function pl(n) { return n === 1 ? "" : "s"; }
  function cands() { return (data.tokens || []).filter(function (x) { return x.verdict !== "real" && (x.value == null || x.value < MAX_BURN); }); }
  function renderClean(spam) {
    var list = cands();
    var empty = data.empty_accounts || 0;
    if (!list.length && !empty) { show("clean", false); return; }
    list.forEach(function (x) { if (!(x.mint in picked)) picked[x.mint] = x.value == null || x.value < 1; });
    $("cl-rows").innerHTML = list.map(function (x) {
      return '<label><input type="checkbox" data-m="' + esc(x.mint) + '"' + (picked[x.mint] ? " checked" : "") + "><span>" + esc(label(x)) + "</span><i>" + esc(x.value == null ? t("f_nomarket") : usd(x.value)) + "</i></label>";
    }).join("");
    $("cl-rows").querySelectorAll("input").forEach(function (c) { c.addEventListener("change", function () { picked[c.getAttribute("data-m")] = c.checked; cleanSum(); }); });
    show("clean", true);
    if (!busy) { show("cl-confirm", false); }
    cleanSum();
  }
  function sel() { return cands().filter(function (x) { return picked[x.mint]; }).map(function (x) { return x.mint; }); }
  function cleanSum() {
    var n = sel().length, e = data.empty_accounts || 0;
    var sol = (data.empty_sol || 0) + cands().filter(function (x) { return picked[x.mint]; }).reduce(function (a, x) { return a + (x.rent_sol || 0); }, 0);
    $("cl-sum").textContent = t("cl_sum", { n: n, np: pl(n), e: e, ep: pl(e), sol: sol.toFixed(sol < 0.01 ? 4 : 3) });
    var mine = wal && wal.addr === cur;
    $("cl-btn").textContent = !mine ? t("cl_connect") : n ? t("cl_go", { n: n, np: pl(n) }) : t("cl_go_empty", { e: e, ep: pl(e) });
    $("cl-btn").disabled = busy || (mine && !n && !e);
  }
  function status(html, bad) { var el = $("cl-status"); el.innerHTML = html; el.classList.toggle("bad", !!bad); show("cl-status", !!html); }
  function post(q, body) {
    return fetch(API + q, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  var libP = null;
  function lib() {
    if (window.SolTx) return Promise.resolve(window.SolTx);
    if (!libP) libP = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "sol-tx.min.js"; s.onload = function () { ok(window.SolTx); }; s.onerror = no; document.head.appendChild(s); });
    return libP;
  }
  function b64ToBytes(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function bytesToB64(u) { var s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
  function setBusy(on) { busy = on; cleanSum(); }

  $("cl-btn").addEventListener("click", function () {
    status("");
    if (!wal || wal.addr !== cur) {
      connectWallet().then(function (w) {
        if (!w) return;
        if (w.addr !== cur) { status(esc(t("cl_wrong")), true); return; }
        cleanSum();
      });
      return;
    }
    setBusy(true); show("cl-confirm", false); status(esc(t("cl_prep")));
    post("?cleanup=1", { wallet: cur, mints: sel(), empty: true }).then(function (r) {
      if (!r || r.error) { status(esc(t("cl_err")), true); setBusy(false); return; }
      if (!r.txs || !r.txs.length) { status(esc(t("cl_none"))); setBusy(false); return; }
      plan = r;
      var k = r.txs.length;
      $("cl-confirm-t").textContent = t("cl_confirm", { k: k, kp: pl(k), b: r.burn_count, bp: pl(r.burn_count), c: r.close_count + r.burn_count, cp: pl(r.close_count + r.burn_count), sol: Number(r.sol_back).toFixed(4), fee: Number(r.fee_sol).toFixed(5) });
      status(r.skipped && r.skipped.length ? esc(t("cl_skip", { n: r.skipped.length, np: pl(r.skipped.length) })) : "");
      show("cl-confirm", true);
      lib();   // start loading while the user reads
    }).catch(function () { status(esc(t("cl_err")), true); setBusy(false); });
  });
  $("cl-no").addEventListener("click", function () { plan = null; show("cl-confirm", false); status(esc(t("cl_cancel"))); setBusy(false); });
  $("cl-yes").addEventListener("click", function () {
    if (!plan) return;
    var r = plan, p = wal.p; lastErr = "";
    plan = null; show("cl-confirm", false); status(esc(t("cl_sign")));
    lib().then(function (L) {
      var txs = r.txs.map(function (x) { return L.Transaction.from(b64ToBytes(x)); });
      return p.signAllTransactions ? p.signAllTransactions(txs) : txs.reduce(function (acc, tx) {
        return acc.then(function (out) { return p.signTransaction(tx).then(function (s) { out.push(s); return out; }); });
      }, Promise.resolve([]));
    }).then(function (signed) {
      return Promise.all(signed.map(function (s) {
        return post("?send=1", { tx: bytesToB64(new Uint8Array(s.serialize())) }).then(function (j) {
          if (j && j.signature) return j.signature;
          lastErr = j && (j.detail || j.error) || "send"; return null;
        }).catch(function () { lastErr = "network"; return null; });
      }));
    }).then(function (sigs) {
      var ok = sigs.filter(Boolean), k = sigs.length, tries = 0;
      function links() { return ok.length ? "<br>" + esc(t("cl_tx")) + " " + ok.map(function (g, i) { return '<a href="https://solscan.io/tx/' + encodeURIComponent(g) + '" target="_blank" rel="noopener">' + (i + 1) + "</a>"; }).join(" ") : ""; }
      function poll() {
        if (!ok.length) return Promise.resolve([]);
        return fetch(API + "?status=" + ok.join(",")).then(function (x) { return x.json(); }).then(function (j) {
          var st = (j && j.statuses) || [];
          var done = st.filter(function (v) { return v.status === "confirmed" || v.status === "finalized"; });
          var failed = st.filter(function (v) { return v.err; });
          status(esc(t("cl_send", { d: done.length, k: k })) + links());
          if (done.length + failed.length >= ok.length || ++tries > 30) return st;
          return new Promise(function (res) { setTimeout(res, 2000); }).then(poll);
        }).catch(function () { return []; });
      }
      return poll().then(function (st) {
        var good = st.filter(function (v) { return (v.status === "confirmed" || v.status === "finalized") && !v.err; }).length;
        var f = k - good;
        // Report only what actually confirmed: scale the plan's totals by the share of good transactions.
        var share = k ? good / k : 0;
        var b = Math.round(r.burn_count * share), c = Math.round((r.burn_count + r.close_count) * share);
        var msg = good ? esc(t("cl_done", { b: b, bp: pl(b), c: c, cp: pl(c), sol: (r.sol_back * share).toFixed(4) })) : "";
        if (f) msg += (msg ? "<br>" : "") + esc(t("cl_fail", { f: f, fp: pl(f) })) + (lastErr ? '<br><span class="soft small">(' + esc(String(lastErr).slice(0, 120)) + ")</span>" : "");
        if (good && r.more) msg += "<br>" + esc(t("cl_more"));
        status(msg + links(), !good);
        setBusy(false);
        if (good) { picked = {}; setTimeout(function () { scan(cur, true); }, 1500); }
      });
    }).catch(function (e) {
      // 4001 / "rejected": the user said no in their wallet. Anything else: nothing was sent.
      var no = e && (e.code === 4001 || /reject|cancel|denied/i.test(String(e.message || e)));
      status(esc(t(no ? "cl_cancel" : "cl_err")), !no); setBusy(false);
    });
  });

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
