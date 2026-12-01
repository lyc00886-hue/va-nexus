# CONTENT-REMATCH

呢份係已發出嘅中二至中六內容 Soft GO 正文 s5 嘅獨立雜湊核對紀錄。時間：2026-12-01 Asia/Hong_Kong（UTC+8）。簽發唔等於 Doc QA、Soft SCOUT、開線、Live Soft QA、prod-spot、CLOSE。無 typo-fix、無覆寫下列已核對夾。

## 1. 修正草稿 s5（仍然 UNTOUCHED）

路徑：`/workspace/va-nexus-qa/f2-f6-content-fix-dec1-2611-draft-s5/`。SHA256SUMS.txt sha256 `8cafe5cb2a9253bd938e85511252fa8bbea3342cb8aad486778680773024ec09`（11496 bytes，mtime_ns `1796126178446937046`），清單 114／114 MATCH，磁碟 115。學生面課文、題目、投影片卡面同 `images/` 已按 BYTE-IDENTICAL（連 mtime_ns）拷入本已簽發 pack。

s5 相對 s4，只改四個學生面檔：`map-lessons/f3.json` sha256 `e70e85ffaacd946d5f8dad30d13bf1c77df8c6ecc5816310e9e4c2188437db4f`（75902，mtime_ns `1796126116755547092`）；`map-lessons/f3.zh-Hans.json` sha256 `e7506667232ee8449563e80644f41cece199d67b1bc606d76544509602a837aa`（73104，mtime_ns `1796126116759547052`）；`map-questions/f2-f3-quizzes.zh-Hant.json` sha256 `760b066d3bf7f87e1c8f8b74c8303c9b34fa1e9551c2e39cece2766318b79c89`（118853，mtime_ns `1796126116735547289`）；`map-questions/f2-f3-quizzes.zh-Hans.json` sha256 `8bd3857e134343be96473901b91684b2bb5d48c42945de24c9fd4789c725c2a4`（119742，mtime_ns `1796126116743547210`）。投影片仍然同 s3／s4 BYTE-IDENTICAL，`slides/f2-f6-in-scope-slides.json` sha256 `de33e31525492a9ba0acabd5ae00a7f9d24c48c09f86ffaf239fdba30a4c1ca2`（194731，mtime_ns `1796122840123056590`）。英文 F3 課堂同題目檔同 s4 BYTE-IDENTICAL：`map-lessons/f3.en.json` sha256 `67e59d3dbf4605860fde98270df90a740226807d7f5df72720a9fe4dba87eaac`（83048，mtime_ns `1796124344116184093`）；`map-questions/f2-f3-quizzes.en.json` sha256 `7cbdcfab283cabf4d598ecff02a955e7f85d2172ede3fa5c42d4657add352c80`（136370，mtime_ns `1796124344104184212`）。其餘學生面課文、題目、投影片同 `images/` 相對 s4 亦 BYTE-IDENTICAL。

## 2. s5 對核稿（仍然 UNTOUCHED）

路徑：`/workspace/va-nexus-qa/f2-f6-content-fix-dec1-2611-draft-s5-review-s1/`。SHA256SUMS.txt sha256 `abba073a8bee9ed1fb0cd53d2fef74560eb180e0fe5bc539abef9d43014081f8`（564 bytes，mtime_ns `1796126609806671470`），清單 7／7 MATCH，磁碟 8。STATUS.md sha256 `0e7925486a8bdef7f5fea9877790e482835321cf702425a0cb4af8a85f0b1a7b`（8204，mtime_ns `1796126603938729496`）。

## 3. 更早夾同指引 PDF（仍然 UNTOUCHED）

- s4 SHA256SUMS.txt sha256 `92c41ec568e37f44b1ebcfbfcbd0c34665352f8f7cc98f35e52b4c36007bbdbe`（11496，mtime_ns `1796124472358915942`），清單 114／114 MATCH
- s4 對核稿 SHA256SUMS.txt sha256 `56e31cc9da52588c89026b2dfc320ef24b0fb2952ece728b25fe821bfcc2d09f`（564，mtime_ns `1796125299978731880`）；STATUS.md sha256 `f4fa9c786ecf54cc7ef389c05cc43a04c6ffa1c8fa2d109c450173a825ebe0cc`（9868，mtime_ns `1796125296450766767`）
- s3 SHA256SUMS.txt sha256 `e2c0d1e46d9ac83983d0c2a0143f6ed392ee582f9ca02595b88d4b225c14560e`（11496，mtime_ns `1796122937378094867`）
- 指引 PDF `/workspace/va-nexus-content/edb-va-curriculum-guide-2024/視覺藝術科課程指引-小一至中六-2024.pdf` sha256 `7dbdfbb3e057d213a6ae1790e606daff7dcb7ff982feb8393ab90d7f5dd3169b`（6626608 bytes，mtime_ns `1795853727950520950`）
- 已簽發中一 pack `/workspace/va-nexus-qa/f1-lessons-slides-quizzes-chips-dec1-2611-s3/` SHA256SUMS.txt sha256 `724097de741301fea4b378a6eeab381c473b3c486b4aaf03298fa37911e45963`（1212，mtime_ns `1796091166942467096`），仍然 BYTE-IDENTICAL UNTOUCHED，連 mtime_ns。唔重開中一。

## 4. 本已簽發 pack 說明檔雜湊

- STATUS.md sha256 `94caa08e5624cc837724d0f762202d4f6a0120c225ab7c228f260041ecda6936`（3493，mtime_ns `1796127381383041603`）
- 字表 sha256 `94896887c0b350d340d3ac2dccbe10d6d0e223666ca2921c571ebcee16e25f07`（4301，mtime_ns `1796127381383041603`）
- F2-F3-CHIPS.md sha256 `283cd36eb0c31c14959d993ff5dabb4369c6fee9417734e79fef6739ecf106c7`（1629，mtime_ns `1796127381383041603`）
- F2-F3-CHIPS.json sha256 `a09700eaa164d96aab75a9ad40d1334b3de6d7041eab60d3f24d87f6ceb61f2a`（2075，mtime_ns `1796127381383041603`）

學生面課文、題目、投影片同 `images/` 雜湊見 SHA256SUMS.txt，並同修正草稿 s5 BYTE-IDENTICAL，連 mtime_ns。
