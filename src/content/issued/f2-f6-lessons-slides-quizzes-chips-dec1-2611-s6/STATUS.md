# STATUS

呢份 STATUS 係已發出嘅中二至中六課堂、投影片、習作同晶片內容 Soft GO 正文 s6 嘅狀態說明。時間：2026-12-01 Asia/Hong_Kong（UTC+8）。路徑：`/workspace/va-nexus-qa/f2-f6-lessons-slides-quizzes-chips-dec1-2611-s6/`。

呢份係已發出嘅中二至中六內容 Soft GO 正文 s6。原因係 official s5 unique Preview 官方 Live Soft QA typography-clean 真 FAIL：學生面課堂投影片介面見到「呢份係內容修正草稿嘅學生面文案，尚未簽發。原片未改。」學生面投影片卡面、課堂同習作 JSON 跟 Soft Content 已簽發學生面標題卡文案草稿 s6 BYTE-IDENTICAL；獨立 typography 掃描禁碼 HITS 0。只將說明檔寫成已發出嘅內容 Soft GO。晶片用字同圖檔跟 official s5 BYTE-IDENTICAL。簽發唔等於 Doc QA、Soft SCOUT、開線、Live Soft QA、prod-spot、CLOSE。未過 Soft GO Doc QA 之前，唔開新內容 thin wire，亦唔 typo-fix [PR #187](https://github.com/lyc00886-hue/va-nexus/pull/187) 或 unique Preview，亦唔覆寫十八套 Gamma 原片、官方 CCMF `mxit4u0i3an20jq`、已上線社區藝術 `il0yjfxm1yuw5gd`。中四單元二仍然暫停不上線。中四單元三第 3、4 課仍然 HOLD，沿用現網官方社區藝術課文。中一已經官方 CLOSE 一次，唔折入，亦唔重開。[PR #175](https://github.com/lyc00886-hue/va-nexus/pull/175) 至 [PR #186](https://github.com/lyc00886-hue/va-nexus/pull/186) 唔重開。年級掣仍然只係中四至中六，唔將中二或者中三加入年級掣。登入掣仍然只係 PREP。#87／Knife #2 HOLD。官方 SoftMotion 仍然 OFF。KEEP cream `#FFF9E9`／teal `#0D9488`。產品唔叫 SEN 模式。對口仍然 PEANUTS。單線。官方 typo 工具 `/tmp/typo_assert_pack.py` 仍然 MISSING。自檢 0 唔等於 typography PASS。無 typo-fix、無覆寫 Soft Content 草稿 s6、official s5 pack、dest、stamp、修正草稿 s5、s5 對核稿、s4 同更早草稿同對核稿、已簽發中一 pack／stamp／dest，或者指引 PDF。

## 已簽發範圍（內容）

可以簽：F2-U1、F2-U2、F2-U3、F2-U4、F2-U5、F2-U6、F3-U1、F3-U2、F3-U3、F3-U4、F3-U5、F3-U6、F4-U1、F4-U4、F4-U5、F4-U6、F5-U1、F6-U1。

相對 official s5：十八套投影片標題卡刪走學生可見草稿說明，而家三行（單元標題、「校內練習 · 學校參考」、單元介紹正文）；投影片、課堂同習作檔案頭同課堂單元狀態字改成已簽發用字。課文、題目正文、其餘投影片卡、晶片用字同圖檔唔改。

中二、中三晶片用字沿用 official s5，BYTE-IDENTICAL：短名「中二」「中三」／“Form 2” “Form 3”；長名「中二基礎」「中三基礎」／“Form 2 foundations” “Form 3 foundations”。呢份只沿用已起草用字，唔發明掣嘅互動或介面擺位，亦唔將中二或者中三加入年級掣。

## typography

官方 zh-Hant 課堂、題目、投影片文案、字表、STATUS、晶片說明、CONTENT-REMATCH 禁碼 HITS 0，第一句有「嘅」，用「介面」。zh-Hans 用語種本身寫法（U+7684／U+5728／U+54EA／U+628A／U+6765／U+753B），唔當粵語 typography 表面 FAIL。官方讀回摘錄仍然有禁字，唔當學生介面 typography FAIL，亦唔 typo-fix。自檢 0 唔等於 typography PASS。Soft Coord 獨立 typography 過關而且明示簽發 Soft GO 正文 s6。

## 殘項（只記錄，無 typo-fix）

- 中四範圍課堂 `licenceNote` 仍然有英文 “for this content-fix draft”（課室畫框授權說明，三種語文各一次），同 official s5 一樣。
- F2-U5 英文 L1 填充 wordBank 錯誤項仍然有 “hand in a past paper”，唔係答案。
- 課堂檔入面，除已經改過嘅題目外，部份 order／dualRead／short 仍然無 `answer`；獨立題目檔三種語文仍然齊。無空白「等候核證」格，無空封面。
- 通過單元 F3-U2（唔係 F3-U3）課文同投影片仍然寫可對照商代青銅鼎（Cleveland accession 1960.288，CC0）。
- Met 42440、435887、45682、459214 仍然喺包內 `images/`，冇新掛上學生面。
- F5-U1／F6-U1 雙讀題仍然指向 `/content/learning-map-illustrations/` 自制示意圖，標「自制」。
- 英文 “a a mark-only sheet” 只記錄。

## 下一步

下一步只交官方 Soft QA 做 Soft GO Doc QA。判定唔等於 Doc QA PASS，亦唔等於開線 GO。Merge 仍然 HOLD。
