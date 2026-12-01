# CONTENT-REMATCH

呢份係已發出嘅中二至中六內容 Soft GO 正文 s6 相對 official s5 同 Soft Content 草稿 s6 嘅獨立對核紀錄。時間：2026-12-01 Asia/Hong_Kong（UTC+8）。唔 typo-fix official s5、草稿 s6、dest、stamp 或 [PR #187](https://github.com/lyc00886-hue/va-nexus/pull/187)。

官方 Live Soft QA stamp `/workspace/va-nexus-qa/live-f2-f6-lessons-slides-quizzes-chips-dec1-2611-s5/SOFT-QA.md` sha256 `953c1c69f962d34fa2d251086df9e76a9ea7ad7e1ea9a9b93f0de2c6f047dcea`（11294／7515，mtime 21:59:20，mtime_ns `1796133560009943179`）仍然 BYTE-IDENTICAL UNTOUCHED，連 mtime_ns。official s5 投影片 sha256 `de33e31525492a9ba0acabd5ae00a7f9d24c48c09f86ffaf239fdba30a4c1ca2`（194731，mtime_ns `1796122840123056590`）同 SHA256SUMS.txt sha256 `90b554c3679b86e5796bd46dd46094ddfbe7f141e2799f685df2d1f78e815281`（4631，mtime_ns `1796127433030530878`）仍然 BYTE-IDENTICAL UNTOUCHED，連 mtime_ns。

Soft Content 草稿 s6 `/workspace/va-nexus-qa/f2-f6-issued-slide-title-cards-dec1-2611-draft-s6/` SHA256SUMS.txt sha256 `6ef76f72b8007b6be8f7718ea968f27cdf0e8c040b90041d446404476c9080fe`（2433，mtime_ns `1796134187663736516`），清單 25／25 MATCH，磁碟 26，仍然 BYTE-IDENTICAL UNTOUCHED，連 mtime_ns。本包學生面投影片、課堂同習作 JSON 同呢份草稿 BYTE-IDENTICAL。

相對 official s5 投影片：十八套單元標題卡 `cards[0].zh-Hant[2]` 刪走「呢份係內容修正草稿嘅學生面文案，尚未簽發。原片未改。」每張標題卡而家三行：單元標題、「校內練習 · 學校參考」、單元介紹正文。其餘投影片卡、單元識別、`keep`、`doNotOverwriteGamma`、Gamma ID 唔改。檔案頭改成 `draftKind` `issued-f2-f6-content-soft-go-slide-copy-dec1-2611-s6`，`status` 跟已簽發中一投影片原文 `issued-content-soft-go-body-awaiting-coord-typography-rematch-and-explicit-signoff`，`note` 三種語文已改成已簽發用字。意外差異 0。

相對 official s5 十五份課堂 JSON 同六份習作 JSON：只改檔案頭 `draftKind`／`status`／`note`，同課堂每單元 `draftKind`／`status`。課堂 `draftKind` `issued-f2-f6-content-soft-go-dec1-2611-s6`，`status` 同樣跟中一。課文同題目正文意外差異 0。晶片同圖檔跟 official s5 BYTE-IDENTICAL。

學生面 JSON 已經無「尚未簽發」「內容修正草稿」「原片未改」。STATUS、字表、CONTENT-REMATCH 仍然引呢句舊說明，方便對核，唔係學生介面。殘項：中四範圍課堂 `licenceNote` 仍然有英文 “for this content-fix draft”（三種語文各一次），同 official s5 一樣，今次唔 typo-fix。

獨立 typography 掃描：官方 zh-Hant 學生面文案同說明檔禁碼 HITS 0，第一句有「嘅」，用「介面」。zh-Hans 語種寫法唔當粵語 typography FAIL。官方 typo 工具仍然 MISSING，未發明新官方路徑。
