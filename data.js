// 改暦よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、国立国会図書館「日本の暦」第1章と、国立天文台 暦計算室「暦Wiki」の2ページに書いてあることだけ（2026-12-16 に読んだ。要点は SRC の3つ）。
// 明治5年12月3日が明治6年1月1日になった改暦と、旧暦（天保暦・太陰太陽暦）・新暦（太陽暦）で変わったことを問題にする。
// 新暦の日付から旧暦を出す計算や、ページに無い数字は出さない。
// 1問は、4つか3つの選び肢から1つを選ぶ。答えが旧暦のころの話か新暦になってからの話かが決まっている問題は、正解したら2段目「どちらのころのこと？」（3つ）を選ぶ。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    ndl: ["国立国会図書館「日本の暦」第1章 暦の歴史", "https://www.ndl.go.jp/koyomi/chapter1/s2.html"],
    meiji: ["国立天文台 暦Wiki「6.明治維新と太陽暦」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/CEF2BBCB2FC6FCCBDCA4CECEF12F6.CCC0BCA3B0DDBFB7A4C8C2C0CDDBCEF1.html"],
    luni: ["国立天文台 暦Wiki「太陰太陽暦」", "https://eco.mtk.nao.ac.jp/koyomi/wiki/C2C0B1A2C2C0CDDBCEF1.html"],
  };

  // 2段目「どちらのころのこと？」の2つ。名前と sub に1段目の答えの言葉を書かない
  const GROUPS = {
    kyu: { name: "改暦より前のこと", sub: "太陰太陽暦のころ" },
    toki: { name: "改暦のときのこと", sub: "明治5年から6年にかけて" },
    shin: { name: "改暦より後のこと", sub: "太陽暦になってから" },
  };
  const GK = Object.keys(GROUPS);
  const GRP_WHY = {
    kyu: "明治5年まで使われた、月の満ち欠けをもとにする暦のころの話です。",
    toki: "明治5年の布告から、明治6年に太陽暦へ改めたときの話です。",
    shin: "明治6年に太陽暦に改めたあとの話です。",
  };
  const GSRC = { kyu: ["luni"], toki: ["meiji"], shin: ["meiji"] };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:freshTag:begin（shared-workflows の template/parts/data/freshTag.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function freshTag(tag, from) { const m = /\|(\d{4}-\d\d-\d\d):/.exec(String(tag || "")); return !m || m[1] >= from; }
  // part:freshTag:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  const MEDIA = { hi: "改暦の日付", yobi: "暦の呼び名", jikoku: "時刻と会計", kyu: "旧暦のしくみ", rekki: "改暦のあとの暦", wake: "改暦のわけ" };

  // 2026-12-26 以降の日と練習：選び肢が数（「明治9年」など）なら、正解より小さい選び肢の数を同じ割合で決める（正解が大きさの真ん中に集まる偏り 176/218 を直す）。過去の日は変えない
  // （QA が 2026-12-25 を固定しているので 12-26 から。候補は、正解にならない年・数を、上と下に足した）
  const FRESH_FROM = "2026-12-26";
  let freshNow = false;
  const numOf = (o) => { const ms = String(o).match(/\d+/g); return ms && ms.length === 1 ? Number(ms[0]) : NaN; };
  const NEW_WS = new Set(["明治7年", "明治8年", "約320日", "約310日", "2回", "4回", "明治43年暦まで", "明治44年暦まで", "2493年", "2413年"]); // 12-26 から足した候補（それ以前の日の選び肢には使わない）
  function wrongOf(R, ans, ws, n) {
    const vals = [ans, ...ws].map(numOf);
    if (!freshNow) return pickN(R, ws.filter((x) => !NEW_WS.has(x)), n);
    if (vals.some(isNaN) || new Set(vals).size !== vals.length) return pickN(R, ws, n);
    return wrongByRank(R, numOf(ans), ws.map(numOf), n).map((v) => ws.find((x) => numOf(x) === v));
  }
  // 1問の作り方。sit：問いの言い方3つ、ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）
  function fact(media, sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = wrongOf(R, ans, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media, q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  // 向きが2つある問題：dirs は [{ sit, ans, ws }, ...]。どちらの向きかも種で決める
  function dual(media, dirs) {
    return (R, lv) => {
      const t = ri(R, 0, dirs.length - 1), d = dirs[t], si = ri(R, 0, d.sit.length - 1), ds = wrongOf(R, d.ans, d.ws, lv === 0 ? 2 : 3);
      return { type: "fact", media, q: d.sit[si], opts: shuffle(R, [d.ans, ...ds]), ans: d.ans, rev: false, v: `${t}.${si}:${ds.map((x) => d.ws.indexOf(x)).join(".")}` };
    };
  }
  // 種類。grp は答えが旧暦のころの話か新暦になってからの話か（無ければ null）
  const K = (id, lv, grp, col, name, look, key, why, src, make) => ({ id, lv, a: -1, ans: null, grp, col, name, look, key, why, src, make });

  const KINDS = [
    // ---- やさしい ----
    K("hi", 0, "toki", "hi", "改暦の日付", "日付が1つの日になった、有名な改暦です。", "明治5年12月3日が、明治6年1月1日になりました。",
      "「日本の暦」は、明治5年12月3日が新しい暦では明治6年1月1日になったとしています。", ["ndl", "meiji"],
      fact(MEDIA.hi, ["明治5年12月3日は、新しい暦では何年何月何日になった？", "改暦で、明治5年12月3日はいつになった？", "太陽暦にするとき、明治5年12月3日になったのは？"], "明治6年1月1日",
        ["明治5年12月4日", "明治6年1月3日", "明治6年12月3日", "明治5年11月9日", "明治5年12月31日"])),
    K("yobi", 0, null, "yobi", "旧暦と新暦の呼び名", "改暦のあとの呼び分けです。", "太陽暦は新暦、天保暦は旧暦と呼ばれるようになりました。",
      "「暦Wiki」は、改暦のあと太陽暦は新暦、天保暦は旧暦と呼ばれるようになったとしています。", ["meiji", "luni"],
      dual(MEDIA.yobi, [
        { sit: ["改暦のあと、天保暦は何と呼ばれるようになった？", "明治5年まで使われた天保暦は、改暦のあと何と呼ばれた？", "天保暦をさす呼び名は？"], ans: "旧暦", ws: ["新暦", "太陽暦", "グレゴリオ暦", "皇紀"] },
        { sit: ["改暦で採用された太陽暦は、何と呼ばれるようになった？", "改暦のあと、太陽暦をさす呼び名は？", "明治6年から使われた太陽暦は、何と呼ばれた？"], ans: "新暦", ws: ["旧暦", "天保暦", "太陰暦", "皇紀"] },
      ])),
    K("tsuki", 0, "kyu", "kyu", "うるう月", "月の満ち欠けの暦は、季節とずれます。", "太陰太陽暦は2〜3年に1回うるう月を入れて、季節とのずれを直します。",
      "「暦Wiki」は、太陰太陽暦は約3年で約1か月ずれるので、うるう月を入れて直すとしています。", ["luni", "meiji"],
      fact(MEDIA.kyu, ["太陰太陽暦で、季節とのずれを直すために2〜3年に1回入れたものは？", "旧暦で、季節とずれないように入れた月は？", "太陰太陽暦に必要だった、ずれを直す仕組みは？"], "うるう月",
        ["うるう秒", "うるう週", "うるう時", "うるう季"])),
    // ---- ふつう ----
    K("fu", 1, "toki", "hi", "改暦の布告", "改暦が知らされた日と、変わった日はちがいます。", "布告が出たのは明治5年11月9日です。",
      "「暦Wiki」は、明治5年11月9日に改暦の布告が出たとしています。", ["meiji", "ndl"],
      fact(MEDIA.hi, ["改暦の布告が出たのは、いつ？", "太陽暦への改暦が知らされた日は？", "明治の改暦の布告の日付は？"], "明治5年11月9日",
        ["明治5年12月3日", "明治6年1月1日", "明治4年11月9日", "明治6年11月9日", "明治5年12月2日"])),
    K("jikoku", 1, "toki", "jikoku", "時刻のきめ方", "1日をどう分けるか、が変わりました。", "1日を24時間とする定時法が採用されました。",
      "「暦Wiki」は、改暦で1日を24時間とする定時法が採用されたとしています。", ["meiji"],
      fact(MEDIA.jikoku, ["改暦で採用された時刻のきめ方は？", "明治の改暦で、時刻はどうきめることになった？", "改暦のときに採用された時刻の数え方は？"], "1日を24時間とする定時法",
        ["季節で一刻の長さが変わる不定時法", "1日を10時間とする定時法", "1日を12時間とする不定時法", "日の出から日の入りまでを24に分ける方法", "1日を100の刻に分ける方法"])),
    K("kaikei", 1, "toki", "jikoku", "会計年度", "お金の年度の区切りも変わりました。", "会計年度が10月〜9月から1月〜12月に改められました。",
      "「暦Wiki」は、改暦で会計年度が10月〜9月から1月〜12月に改められたとしています。", ["meiji"],
      fact(MEDIA.jikoku, ["改暦のとき、会計年度はどう改められた？", "明治の改暦で、会計年度はどう変わった？", "改暦で変わった会計年度の区切りは？"], "10月〜9月から1月〜12月へ",
        ["4月〜3月から1月〜12月へ", "1月〜12月から10月〜9月へ", "7月〜6月から1月〜12月へ", "1月〜12月から4月〜3月へ", "10月〜9月のまま変わらず"])),
    K("nichiyo", 1, "shin", "rekki", "日曜日が休日になった年", "改暦のあとも、しばらく別の休みでした。", "休日は1と6のつく日のままで、日曜日が休日になったのは明治9年です。",
      "「暦Wiki」は、休日は1と6のつく日のままで、日曜日が休日になったのは明治9年としています。", ["meiji"],
      fact(MEDIA.rekki, ["日曜日が休日になったのは、いつ？", "改暦のあと、日曜日が休日になったのは何年？", "休日が日曜日になった年は？"], "明治9年",
        ["明治6年", "明治5年", "明治12年", "明治22年", "明治31年", "明治7年", "明治8年"])),
    // ---- むずかしい ----
    K("heikin", 2, "kyu", "kyu", "太陰暦の1年", "月の満ち欠けだけで決めた暦の1年です。", "太陰暦の1年は約354日で、太陽年より約11日短くなります。",
      "「暦Wiki」は、太陰暦の1年は約354日で、太陽年より約11日短く、約3年で約1か月ずれるとしています。", ["luni"],
      fact(MEDIA.kyu, ["月の満ち欠けだけで月を決める太陰暦の1年は、約何日？", "太陰暦の1年の長さは？", "太陰暦で、1年は約何日にあたる？"], "約354日",
        ["約365日", "約330日", "約400日", "約300日", "約377日", "約320日", "約310日"])),
    K("meton", 2, "kyu", "kyu", "うるう月を入れる周期", "うるう月の入れ方に、昔から知られた周期があります。", "19年に7回うるう月を入れる周期を、十九年七閏といいます。",
      "「暦Wiki」は、19年に7回うるう月を入れる十九年七閏（メトン周期）を解説しています。", ["luni"],
      fact(MEDIA.kyu, ["十九年七閏（メトン周期）では、19年に何回うるう月を入れる？", "メトン周期で、19年に入れるうるう月の数は？", "十九年七閏という周期は、19年に何回うるう月を入れる？"], "7回",
        ["3回", "12回", "5回", "10回", "19回", "2回", "4回"])),
    K("tenpo", 2, "kyu", "kyu", "厳密な旧暦", "明治5年まで使われた暦です。", "厳密な旧暦は、明治5年まで使われた天保暦による暦です。",
      "「暦Wiki」は、厳密な旧暦は明治5年まで用いられた天保暦法による暦だとしています。", ["luni", "meiji"],
      fact(MEDIA.kyu, ["厳密な旧暦とは、明治5年まで使われたどの暦？", "旧暦といえば、明治5年まで用いられたどの暦法の暦？", "明治5年まで使われていた暦は？"], "天保暦",
        ["宣明暦", "貞享暦", "宝暦暦", "寛政暦", "グレゴリオ暦"])),
    K("heiki", 2, "shin", "rekki", "旧暦の書き添え", "改暦のあとも、暦に旧暦が書かれました。", "旧暦の併記は明治42年暦まで続きました。",
      "「暦Wiki」は、改暦のあとも旧暦を併記することが明治42年暦まで続いたとしています。", ["meiji", "luni"],
      fact(MEDIA.rekki, ["改暦のあとも暦に旧暦を書き添えることが続いたのは、何年の暦まで？", "旧暦の併記が続いたのは、何年の暦まで？", "暦に旧暦を併記するのが終わったのは、何年の暦から？"], "明治42年暦まで",
        ["明治9年暦まで", "明治22年暦まで", "明治31年暦まで", "明治45年暦まで", "大正5年暦まで", "明治43年暦まで", "明治44年暦まで"])),
    K("setsuyaku", 2, "toki", "wake", "給料の節約", "改暦のわけの1つはお金でした。", "うるう月の分と12月の分で、合計2か月分を節約しました。",
      "「暦Wiki」は、月給制だった政府が、うるう月の1か月分と2日だけの12月の分、合計2か月分を節約したとしています。", ["meiji"],
      fact(MEDIA.wake, ["改暦の理由の1つとして、政府が給料の支払いを減らせたのは、あわせて何か月分？", "月給制の政府が、改暦で節約できたとされる給料は、合計で何か月分？", "改暦で、うるう月と2日だけの12月の給料を払わずにすんだのは、合計何か月分？"], "2か月分",
        ["1か月分", "3か月分", "6か月分", "12か月分", "4か月分"])),
    K("kouki", 2, "toki", "rekki", "皇紀", "改暦最初の暦に入った、年の数え方です。", "神武天皇の即位から数える皇紀で、明治6年は紀元2533年です。",
      "「日本の暦」は、神武天皇の即位から数える皇紀で、明治6年は紀元2533年としています。", ["ndl"],
      fact(MEDIA.rekki, ["神武天皇の即位から数える皇紀で、明治6年は紀元何年？", "改暦最初の暦にあった皇紀では、明治6年は紀元何年？", "明治6年は、皇紀（紀元）で何年？"], "2533年",
        ["2473年", "2593年", "2433年", "2633年", "2573年", "2493年", "2413年"])),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "hi|2026-12-16:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    freshNow = freshTag(tag, FRESH_FROM);
    const p = k.make(rng(seedOf(tag)), k.lv); freshNow = false;
    const grp = k.grp || null;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, ...p, grp, gwhy: grp ? GRP_WHY[grp] : "", src: [...new Set([...k.src, ...(grp ? GSRC[grp] : [])])].map((s) => SRC[s]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // 上級が前の日の上級と同じ種類にならないようにする（2026-12-22 ブラッシュアップ。上級の38〜56%が前の日と同じ種類だった）。
  // HARD_FROM 以降の日だけ：今日のむずかしい1問を「前の日の上級に出た種類」から選び（上級から外れる）、上級3問は前の日の上級に出ていない種類から先に選ぶ。
  // HARD_FROM より前の日は、これまでの選び方のまま（過去の日の問題を変えない）。前の日の上級は HARD_FROM から順に求めて覚える
  const HARD_FROM = "2026-12-26", hardMemo = new Map();
  const isNew = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= HARD_FROM;
  const dayBefore = (date) => new Date(Date.parse(date) - 864e5).toISOString().slice(0, 10);
  function oldDaily(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function oldHard(date) {
    const dh = oldDaily(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h;
  }
  // 今日のむずかしい1問（前の日の上級の種類から）と、今日の上級3問（前の日の上級に出ていない種類から先に）
  const newDh = (date, pv) => pickN(rng(seedOf("dh:" + date)), pv, 1)[0];
  const newHard = (date, pv, dh) => {
    const R = rng(seedOf("hard:" + date)), pool = kindsOf(2).filter((x) => x !== dh);
    return [...pickN(R, pool.filter((x) => !pv.includes(x)), 3), ...pickN(R, pool.filter((x) => pv.includes(x)), 3)].slice(0, 3);
  };
  // 上級の種類（前の日から順に求める。深い再帰にしないよう、まだ覚えていない日を HARD_FROM の側へたどってから順に進める）
  function hardKinds(date) {
    if (!isNew(date)) return oldHard(date);
    if (!hardMemo.has(date)) {
      const todo = []; let d = date;
      while (isNew(d) && !hardMemo.has(d)) { todo.push(d); d = dayBefore(d); }
      let pv = isNew(d) ? hardMemo.get(d) : oldHard(d);
      for (let i = todo.length - 1; i >= 0; i--) { pv = newHard(todo[i], pv, newDh(todo[i], pv)); hardMemo.set(todo[i], pv); }
    }
    return hardMemo.get(date);
  }
  function dailyTags(date) {
    if (!isNew(date)) return oldDaily(date);
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), pv = hardKinds(dayBefore(date));
    return [...e, ...n, newDh(date, pv)].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) { return hardKinds(date).map((id, i) => `${id}|${date}:h${i}`); }

  const KRK = { KINDS, BY, GROUPS, GRP_WHY, GSRC, LV, SRC, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = KRK; else root.KRK = KRK;
})(typeof self !== "undefined" ? self : this);
