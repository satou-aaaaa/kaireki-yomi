# AGENTS.md

改暦よみ：明治5年12月3日が明治6年1月1日になった改暦で、旧暦と新暦の何が変わったかを当てる1日5問の学習ゲーム。答えが改暦の前・改暦のとき・改暦のあとのどれの話かが決まっている問題は、正解のあとに「どちらのころのこと？」（3つ）も選ぶ。`index.html` と `data.js`（問題の種類）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 問題（13種類×3000問：選び肢・答えは1つ・答えと2段目が出典どおり・出典）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・続きから・2段目・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- 中身は、国立国会図書館「日本の暦」第1章（https://www.ndl.go.jp/koyomi/chapter1/s2.html）と、国立天文台 暦計算室「暦Wiki」の「6.明治維新と太陽暦」「太陰太陽暦」（URL は `data.js` の `SRC`）に書いてあることだけ（2026-12-16 に読んだ。要点は shared-workflows の Issue #768）。種類を足すときも資料を読み直し、`qa/run.mjs` の表（`FACT`・`YOBI`）にも足す。QA は data.js とは別の表で、答えと2段目を確かめる。
- 扱うのは、改暦の日付・布告・旧暦と新暦の呼び名・うるう月・太陰暦の1年・十九年七閏・天保暦・時刻（定時法）・会計年度・休日・旧暦の併記・給料の節約・皇紀だけ。今の暦の日付・新暦から旧暦を出す計算・ページに無い数字は出さない（QA が見る）。和暦よみ（wareki-yomi）・うるう年よみ（uruu-yomi）・昔の時刻よみ（mukashi-jikoku）・六曜よみ（rokuyo-yomi）と重ねない。
- 問題は4つの形ではなく、どれも「選び肢から1つ」。やさしいは選び肢3つ、ふつう・むずかしいは4つ。答えが改暦の前（kyu）・改暦のとき（toki）・改暦のあと（shin）のどれの話かが決まっている種類は、正解したら2段目「どちらのころのこと？」を選ぶ。呼び名の問題（yobi）は答えが旧暦・新暦そのものなので2段目なし。2回目のヒントはまちがいを消し、要点（`key`）も見せる。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`・`PINQ`（3日分の5問と上級）を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目「どちらのころのこと？」・復習（1→3→7日後）。記録 `krk-v1`・文字 `krk-fs`・復習 `krk-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。感想は Issue フォーム（`.github/ISSUE_TEMPLATE/feedback.yml`）を開くだけ。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）と引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は六曜よみ（rokuyo-yomi）から写した（ひな形の部品は `node scripts/new-game.mjs` で入れた）。写し元の言葉が残っていないかを QA が見る。保存の読み直しは共通部品 GameStore（`<!-- store:begin -->`〜`end`。shared-workflows `template/store/store.js` の写しで、ここでは直さない）。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。
- 公開リポジトリなので、個人情報・鍵を入れない。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
