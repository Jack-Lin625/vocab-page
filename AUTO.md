狀態：全部完成

- 線上是版本 76，main 和 GitHub 相同。完整模擬考（`full-exam`）已完成、合併並上線，線上檢查都通過。
- 沒有做到一半的工作，也沒有還沒合併的分支。做完的本機分支已經刪除，內容都在 main；下面舊紀錄寫的「分支先留著」是當時的情況。

# 待處理

使用者回報的問題記在這裡，新的放最上面。這裡只做紀錄，使用者說要修才動手；修好後打勾，寫上 commit 和版本號。

格式：`- [ ] 日期｜裝置和瀏覽器｜在哪一頁、做了什麼｜看到什麼、原本應該怎樣`

目前沒有回報的問題。

還沒測：真的手機（iPhone、Safari）、真的語音、真的坐滿 75 分鐘。

---

（上一次）`full-exam` 已合併到 main 並上線（版本 76），線上檢查都通過

# 1/1：合併 full-exam 並上線

**退回點：`548a279`，版本 74**（合併前核對過，main 和遠端都是這一版）。

- 線上如果會遺失進度或打不開，用 `git revert` 退回，不 force push，版本號往上加。
- 分支先留著。
- [x] 1. 用 `--no-ff` 合併到 main（579c4c8）
- [x] 2. 在 main 重跑全部測試：`test_app.mjs` 176 項、`test_offline.mjs` 單獨執行 44 項，和 7 個資料、版本檢查，都通過
- [x] 3. 推送 main，線上換成版本 76，index.html 和 sw.js 和 commit 相同
- [x] 4. 線上檢查：從版本 74 升級、離線、全新設定檔匯入版本 74 的備份，都通過，結果寫在 `FEATURES.md`
- [x] 5. 更新 FEATURES.md 和 AUTO.md 並推送

---

（上一次）`full-exam` 做完了（版本 76），後來已合併上線（見上一節）

# 完整模擬考（分支 full-exam）

版本 74 是升級測試的舊版。每完成一項就更新這裡並 commit，中斷後從第一個沒打勾的項目接著做。做完就停。

`read-more` 在開始前就已經合併上線（見下一節），線上的 index.html、sw.js、read/002.json、read/003.json 再核對過一次，和 main 相同，所以沒有重做。

- [x] 1. 組卷（整回和上、下兩份）、`vocab.full` 的格式和檢查
- [x] 2. 聽力、休息、閱讀共用計時、題號總覽、標記、提醒、交卷
- [x] 3. 結果、和前幾次比較、寫回 q
- [x] 4. 「把第 3 回留給模擬考」的開關、備份
- [x] 5. 測試：`test_app.mjs` 新增項目
- [x] 6. 測試：真的瀏覽器（升級、離線、版面）、WebKit
- [x] 7. 全部舊測試，`test_offline.mjs` 單獨執行
- [x] 8. README.md、FEATURES.md、回報

做法：和今日練習一樣，沿用聽力、模擬題、閱讀原本的作答畫面、播放和計時。那三個畫面的 key 是 full 開頭時，就從 `vocab.full` 拿作答。程式在 `index.html` 的「8c6」那一節。

---

（上一次）`read-more` 已合併到 main 並上線（版本 74），線上檢查都通過

# 1/1：合併 read-more 並上線

**退回點：`0a2f558`，版本 73**（合併前核對過，main、遠端和線上都是這一版）。

- 線上如果會遺失進度或打不開，用 `git revert` 退回，不 force push，版本號往上加。
- 分支都先留著，不加新功能，不改題目。
- [x] 1. 用 `--no-ff` 合併到 main（7ceca9c）
- [x] 2. 在 main 重跑 `build_sw.mjs check`、`check_round.py`、`test_app.mjs`，再單獨跑 `test_offline.mjs`：166 項和 42 項都通過
- [x] 3. 推送 main，線上換成版本 74，內容和 commit 相同
- [x] 4. 線上檢查：全新設定檔、從版本 73 升級、匯入版本 73 的備份、擋掉外部網站，都通過，結果寫在 `FEATURES.md`
- [x] 5. 更新 FEATURES.md 和 AUTO.md 並推送

---

（上一次）`read-more` 做完了（版本 74），後來已合併上線（見上一節）

# Part 7 閱讀第 2、3 回，共 108 題

從 main 的 0a2f558（版本 73）開，版本 73 也是升級測試的舊版。每完成一項就更新這裡並 commit，中斷後從第一個沒打勾的項目接著做。做完就停。

- [x] 1. 第 2 回 `read/002.json`：初稿、盲測、改寫、重測（看文章三輪都 54/54；不看文章 65% → 66%，第 1 回用同樣方法測是 69%）
- [x] 2. 第 3 回 `read/003.json`（稍難）和檢查程式 `check_read.py`：看文章三輪都 54/54；不看文章 86% → 78% → 74%，已改滿兩輪
- [x] 3. 程式：`READS` 改成 3、單獨練一組分回數、離線清單、版本 74
- [x] 4. 測試：三回的首頁和解說、弱點分析、從版本 73 升級、新舊備份、離線
- [x] 5. 全部舊測試（`test_offline.mjs` 單獨執行）、320～1280 px、Console：`test_app.mjs` 166 項、`test_offline.mjs` 42 項都通過
- [x] 6. README.md、FEATURES.md、回報

---

（上一次）`listen-more` 已合併到 main 並上線（版本 73），線上檢查都通過

# 1/1：合併 listen-more 並上線

**退回點：`7eb3fd7`，版本 71**（合併前核對過，main、遠端和線上都是這一版）。

- 線上如果會遺失進度或打不開，用 `git revert` 退回，不 force push，版本號往上加。
- 分支都先留著，不加新功能，不改題目。
- [x] 1. 用 `--no-ff` 合併到 main（2518fa7）
- [x] 2. 在 main 重跑 `build_sw.mjs check`、`check_round.py`、`test_app.mjs`，再單獨跑 `test_offline.mjs`：165 項和 41 項都通過
- [x] 3. 推送 main，線上換成版本 73，內容和 commit 相同
- [x] 4. 線上檢查：全新設定檔、從版本 71 升級、匯入版本 71 的備份，都通過，結果寫在 `FEATURES.md`
- [x] 5. 更新 FEATURES.md 和 AUTO.md 並推送

---

（上一次）`listen-more` 做完了（版本 73），後來已合併上線（見上一節）

# 1/1：多益聽力第 2、3 回

從 main 的 7eb3fd7（版本 71）開，版本 71 也是升級測試的舊版。每完成一項就更新這裡並 commit，中斷後從第一個沒打勾的項目接著做。做完就停。

- [x] 1. 檢查程式：發音、選項長度、各題型題數、三回之間重複的名字和句子（`check_listen.py`，`--types` 列出題數）
- [x] 2. 第 2 回 `listen/002.json`
  - [x] 初稿 94 題，檢查程式通過
  - [x] 盲測（聽內容兩人、不聽內容猜題）、改寫、重測
- [x] 3. 第 3 回 `listen/003.json`（稍難：間接回答多、正確選項換句話說）
  - [x] 初稿
  - [x] 盲測、改寫、重測
- [x] 4. 程式：`EARS` 改成 3、練習的按鈕分回數、離線清單、版本號
- [x] 5. 測試：從版本 71 升級、做到一半接著做、新舊備份、離線
- [x] 6. 全部舊測試（`test_offline.mjs` 單獨執行）、320～1280 px、Console：`test_app.mjs` 165 項、`test_offline.mjs` 41 項都通過
- [x] 7. README.md、FEATURES.md、回報

題型分配（第 2、3 回相同）：Part 2 是 Wh 5，其他五種各 4；Part 3、4 是主旨 13、細節 24、推論 12、說話者意圖 10、下一步 10。

---

（上一次）`weak-plan` 和 `import-open-practice` 已合併到 main 並上線（版本 71），等使用者用 iPhone 測試

# 1/1：合併 weak-plan 和 import-open-practice 並上線

**退回點：`1161fab`，版本 64**（合併前核對過，main 和遠端都是這個 commit）。

- 線上如果會遺失進度或打不開，用 `git revert` 退回，不 force push，版本號往上加。
- 所有分支和 worktree 都先留著，不加新功能。
- [x] 1. `weak-plan`：修正 `planTier()` 的分號（`newest` 和 `n` 原本會變成全域變數）
- [x] 2. 合併到 main（--no-ff，不 squash）：先 `weak-plan`（ead096f），再 `import-open-practice`（d7e66eb）
- [x] 3. 新增測試：今日練習做到一半時匯入備份（01185ce），沒有發現問題，程式不用改
- [x] 4. `test_app.mjs` 164 項、`test_offline.mjs` 單獨執行 40 項都通過；已推送，線上是版本 71，內容和 commit 相同
- [x] 5. 線上檢查都通過，結果寫在 `FEATURES.md`

---

（上一次）`weak-plan` 做完了，後來已合併上線（版本 71，見上一節）

# 12/31：弱點分析和今天練什麼

分支 `weak-plan`，從 main 的 1161fab 開（線上是版本 64，也是升級測試的舊版）。不合併、不推送、不動 main。每完成一項就更新這裡並 commit，中斷後從第一個沒打勾的項目接著做。做完就停。

- [x] 1. 程式：弱點分析（練習頁）、今天練什麼（今日頁）、`vocab.plan`、備份。都在 `index.html` 的「8c5」那一節
- [x] 2. 挑題規則、14 天模擬、答對率核對、升級和備份的測試（`test_app.mjs`）
- [x] 3. 真的瀏覽器：離線、升級、320～1280 px、Console（`test_offline.mjs`）、WebKit
- [x] 4. 全部舊測試，`test_offline.mjs` 單獨執行（162 項和 40 項都通過）
- [x] 5. README.md、FEATURES.md

決定和測試結果寫在 `FEATURES.md` 最上面。

---

（上一次）`import-open-practice` 完成（版本 65），後來已和 `weak-plan` 一起合併上線（版本 71）

# 12/31：練習還開著時匯入備份，匯入的紀錄被蓋掉

- 問題：模擬題或閱讀的題目還開著，直接到備份頁匯入，剛匯入的對錯、成績和做到一半的會被記憶體裡的舊紀錄蓋掉。聽力測過沒有這個問題。
- [x] 1. 新測試：三種練習開著時匯入，加上空間不足的情況。修正前模擬題和閱讀失敗，聽力通過
- [x] 2. 修正 `applyBackup()`：合併前先存好並離開還開著的練習。`reloadState()` 沒有改，它再呼叫一次時已經沒有開著的練習，不會寫入
- [x] 3. 全部測試通過：`test_app.mjs` 153 項，`test_offline.mjs` 單獨執行 38 項
- 和 `weak-plan`（版本 69）一起合併時：在暫存資料夾試過，只有 `index.html` 的版本那一行（`const SITE`）、`sw.js` 和這個檔案有衝突。前兩個用版本號較大的那份，再執行 `node tools/build_sw.mjs`；試合併後略過較慢的模擬測試，其他 163 項都通過。

---

（上一次）`toeic-listening` 已合併到 main 並上線（版本 64），等使用者用 iPhone 測試

# 12/31：合併 toeic-listening 並上線

**退回點：`1a8c93a`，版本 61**（合併前核對過，main、遠端和線上都是這一版）。

- 線上如果會遺失進度或打不開，用 `git revert` 退回，不 force push，版本號往上加。
- `toeic-listening` 和 `mock-more` 分支先留著。
- [x] 1. 合併到 main（39f9b57，不 squash），`test_app.mjs` 152 項、`test_offline.mjs` 單獨執行 38 項都通過
- [x] 2. 12/31 09:50 推送，線上是版本 64，內容和 commit 相同
- [x] 3. 線上檢查都通過，結果寫在 `FEATURES.md`

# 12/31：多益聽力練習（Part 2～4）

每完成一項就更新這裡並 commit，中斷後從第一個沒打勾的項目接著做。做完就停。

- [x] 1. 題目 `listen/001.json`：Part 2 共 25 題、Part 3 共 13 段 39 題、Part 4 共 10 段 30 題；檢查程式 `tools/check_listen.py`
- [x] 2. 盲測（第一次兩人都 94 題全對；10 題有輕微疑慮，改寫後換兩個新的測試者重測，都全對、沒有疑慮；後來 estimates 被語音唸成動詞，第 32～34 題那段改寫一句，再換兩人重測也全對。第 34 題改了兩次，總共改寫 10 題）：每題兩個沒看過答案的測試者，有第二個答案或英文不自然就改寫，換新的測試者重測
- [x] 3. 練習頁的「聽力」：練習模式、模擬模式、重做錯題、接著做、播放失敗可以重播
- [x] 4. 備份（新的 `vocab.listen`）和離線
- [x] 5. 新增測試，跑全部舊測試（`test_offline.mjs` 單獨執行）
- [x] 6. 320～1280 px、Console、WebKit
- [x] 7. README.md、FEATURES.md

## 替你做的決定

- 每段對話固定一男一女，沒有三人對話，因為裝置常常只有兩種英文語音。
- 練習頁已經有「聽音選字」（內部名稱 `listen`），所以新功能的內部名稱用 `ear`，紀錄仍然存在 `vocab.listen`。
- 其他決定、盲測和測試結果、要用 iPhone 確認的項目都寫在 `FEATURES.md`。

---

（上一次）`mock-more` 已合併到 main 並上線，等使用者用 iPhone 測試

# 12/30 晚上：合併 mock-more 並上線

**退回點：`5ae240a`，版本 55**（2026-12-30 21:10 核對過，線上的 index.html 和 sw.js 和這個 commit 相同）。

- 線上如果會遺失進度或打不開，用 `git revert` 退回，不 force push，版本號往上加。小的版面問題只記錄、不改。
- 不刪 `mock-more`，等使用者用 iPhone 測完再說。
- [x] 1. 合併到 main（240e766，不 squash），`test_app.mjs` 145 項、`test_offline.mjs` 單獨執行 36 項都通過
- [x] 2. 21:20 推送，線上是版本 61，內容和 commit 相同
- [x] 3. 線上檢查都通過（結果和 iPhone 測試清單寫在 `FEATURES.md`）

# 12/30 的工作

使用者今天一整天不在，不要問問題。需要決定的事選最保守的做法，記在下面「替你做的決定」。每完成一項就更新這裡並 commit，中斷後從第一個沒打勾的項目接著做。

開始時間：2026-12-30 09:22

**排程或其他工作階段先看這裡：** 45 分鐘內有檔案修改或 commit，或有別的工作階段正在這個資料夾工作，就立刻結束，不要改任何東西。

## A. 推送 toeic-602-1250

- [x] 1. origin/main 是 dbd4eb7、toeic-602-1250 是 ac045f2
- [x] 2. institute 的 quiz2 選項 studio 換成 magazine，盲測後更新離線存檔和版本號（142c1e8，版本 55）
- [x] 3. 用 `--no-ff` 合併到 main（5ae240a），不開 Pull Request，noreply 信箱，檢查表沒有 commit
- [x] 4. 所有檢查通過才推送：`test_app.mjs` 141 項、`test_offline.mjs` 單獨執行 34 項，都是第一次全過
- [x] 5. 全新的瀏覽器設定檔檢查線上：快篩 1249 個字、第 63 檔可以背、離線可以用

A 由另一個工作階段「TOEIC 練習推送與單字補完」完成（使用者先前交代的同一份工作），這裡沒有重複推送。

## B. 分支 mock-more（從 main 的 5ae240a 開，5ae240a 也是升級測試的舊版）

只有 A 可以推送。B 全部在這個分支做，不合併、不推送。

- [x] 1. Safari 檢查（結果和要用真的 iPhone 測的項目寫在 `FEATURES.md`）
  - 用 Playwright 的 WebKit 模擬 iPhone，實際操作每日一輪、快篩、單字庫、模擬題、故事、拼字和備份匯出匯入。Playwright 裝在專案資料夾外面，不 commit。
  - 檢查跑版、按鈕被擋住、輸入框自動放大和 Console 錯誤。修正找到的問題，Chrome 的結果不能變。
  - 列出 WebKit 模擬測不到、一定要用真的 iPhone 測的項目。
  - 裝不起來就記下原因，直接做第 2 項。
- [x] 2. 模擬題第 3～6 回（下面的表）
  - 每回 Part 5 共 30 題、Part 6 共 4 篇 16 題，格式和規則照第 1、2 回，全部原創，不重複考同一句型和單字。
  - 難度比前兩回高：句子更長、選項更接近，但仍然只能有一個答案。
  - 每題由兩個獨立測試者盲測，有第二個答案或英文不自然就改寫，再重測。每做完一回就檢查並 commit。
  - 不改第 1、2 回的題目和選項順序。
- [x] 3. Part 7 閱讀 1 回
  - 共 54 題：單篇 10 篇 29 題、雙篇 2 組 10 題、三篇 3 組 15 題，全部原創。
  - 題型包含主旨、細節、推論、字義、句子插入和跨篇對照。解說用中文，並標出答案在文章的哪一句。
  - 手機上方便來回看文章和題目。可以單獨練一組，也可以計時 55 分鐘做完一回。
  - 盲測規則和第 2 項相同。
- [x] 4. 測試（版本 61；`test_app.mjs` 145 項、`test_offline.mjs` 單獨執行 36 項都通過）
  - 升級後所有進度、評分、標記、模擬題紀錄和備份都不變，做到一半的模擬題也能接著做。
  - 離線可以用，320～375 px 沒有跑版。
  - 更新離線存檔和版本號，所有檢查全部通過，不放寬測試。`test_offline.mjs` 單獨執行。

全部做完就停，不自己加新功能。

## 回報格式

A 和 B 分開列：commit、檢查結果、Safari 找到和修正的問題、各回盲測改了幾題、執行多久、替我做的決定、還沒完成的部分。

## 模擬題進度

| 內容 | 檔案 | 狀態 | 盲測後改寫 |
|---|---|---|---|
| 第 3 回 | mock/003.json | 完成（8913098） | 5 題 |
| 第 4 回 | mock/004.json | 完成（d5923de） | 6 題 |
| 第 5 回 | mock/005.json | 完成（9628366） | 4 題 |
| 第 6 回 | mock/006.json | 完成（2166d67） | 9 題 |
| Part 7 | read/001.json | 完成（5064e05） | 5 題，另外修三篇文章的句子 |

## 替你做的決定

- 開始時發現另一個工作階段已經在做 A，所以等它推送、檢查完線上才開分支，沒有重複做。等待時先在暫存資料夾寫題目。
- 「易混淆字」表頭的兩個單字按鈕只有 28 px 高，但改高會動到 Chrome 的版面，所以只記錄、不改。
- Part 7 的紀錄存在新的 `vocab.read`，不動原本的模擬題紀錄；單獨練一組時整組做完才對答案，因為解說會標出答案在哪一句。其他決定寫在 `FEATURES.md`。
- `test_app.mjs` 最後一次把 145 項分給幾個程序同時跑，測試內容沒有改。

## 紀錄

- 09:22 開始。09:30 main 推送到 5ae240a，09:32 線上檢查通過。
- 10:27 B 全部完成，沒有合併，也沒有推送。

# 上一次的紀錄（多益第 602～1250 名、離線測試）

使用者睡覺中，整晚不要問問題。需要決定的事選最保守的做法，記在下面「替你做的決定」。每完成一項就更新這裡並 commit，中斷後從第一個沒打勾的項目接著做。

開始時間：2026-12-30 00:41

## A. 推送 toeic-practice

- [x] 1. 確認 origin/main 是 b8850a3、toeic-practice 是 773b61b（這份進度等 A 做完、開了新分支再 commit）
- [x] 2. 用 `--no-ff` 合併到 main，不開 Pull Request；commit 用 GitHub noreply 信箱；檢查表不 commit
- [x] 3. 所有檢查通過才推送：00:49 推送 dbd4eb7（`test_app.mjs` 140 項、`test_offline.mjs` 33 項第一次就全過，沒有重跑）
  - `test_offline.mjs` 單獨執行。只有已知的等待時間或捲動速度項目失敗時，單獨重跑那幾項，連續 3 次都過才算通過。其他失敗一律不推送。
  - 只推送 main，不 force push，不放寬測試。
- [x] 4. 用全新的瀏覽器設定檔檢查線上（00:53 通過，版本 47；線上和離線各做完兩回並交卷）：兩回模擬題可以做、可以交卷、離線可以用

A 沒通過的話：不推送，也不還原，記下原因，改從 toeic-practice 開 B 的分支繼續做。

## B. 分支 toeic-602-1250（從 main 的 dbd4eb7 開，dbd4eb7 也是升級測試的舊版）

今晚只有 A 可以推送。B 全部在這個分支做，不合併、不推送。

- [x] 1. 修正偶爾失敗的離線測試
  - 找出每一項的原因，改成等到狀態出現再檢查。不可以加長時限、刪掉檢查或自動重試。
  - 修完整套連續跑 3 次都要全過。試 1 小時還修不好，就記下原因，先做第 2 項。
- [x] 2. 補完多益單字：TSL 官方第 602～1250 名，從 `toeic/031.json` 開始，每檔 20 字，最後一檔可以不滿。`advisor` 繼續跳過。
  - 每 100 字一批：寫完、盲測、改寫、檢查通過、commit，再做下一批。額度用完時，做好的批次要是完整的。
  - 格式照 `toeic/021`～`030`。錯誤選項要比之前難：詞性相同、主題相近，不可以一看就能排除，但仍然只能有一個答案。
  - 每題由兩個獨立測試者盲測，有第二個答案或英文不自然就改寫，再重測。
- [x] 3. 接上現有功能和測試
  - 快篩、每日一輪、考試倒數、單字庫、模擬題和離線存檔都要包含已完成的字。沒全部做完，也要先接上做好的批次。
  - 升級後進度、評分、標記、模擬題紀錄和備份都不變。
  - 375 px 沒有跑版，所有檢查全部通過，不放寬測試。

全部做完就停，不自己加新功能。

## 回報格式

A 和 B 分開列：commit、檢查結果、做到第幾名、盲測改了幾題、執行多久、替我做的決定、還沒完成的部分。

## 單字批次進度

| 批 | 檔案 | 名次 | 狀態 | 盲測後改寫 |
|--:|---|---|---|---|
| 1 | 031～035 | 602～701 | 完成（6833662） | 57 題 |
| 2 | 036～040 | 702～801 | 完成（cd4db53） | 31 題 |
| 3 | 041～045 | 802～901 | 完成（b68dd76） | 37 題 |
| 4 | 046～050 | 902～1001 | 完成（cca7a9a） | 17 題 |
| 5 | 051～055 | 1002～1101 | 完成（94f1ad8） | 20 題 |
| 6 | 056～060 | 1102～1201 | 完成（df2e753） | 29 題 |
| 7 | 061～063 | 1202～1250 | 完成（94dcacb） | 16 題 |

## 替你做的決定

- 字表檔 `tsl_top600.csv` 改名 `tsl_top1250.csv`，內容一次放完整份。
- 測試者說「太容易」的題目也盡量改寫；很具體的基本字（vanilla、diagnostic 等）改成同詞性、相近主題的選項後，就不再加難，免得出現第二個答案。
- 官方詞性沒有實用意思的不收：sewer、yen、lighter、copyright 的動詞，deluxe 的副詞；renown、candy 只當名詞。
- `housekeep` 很少當動詞用，但它是官方表列的字，所以保留。
- 離線測試裡量時間的 3 項改成其他測試跑完後單獨跑，時限不變。
- 每批 commit 前都跑格式檢查和程式測試；離線測試太久，只在第 1 批前連跑 3 次，和全部接上後再跑一次。
- 盲測比 commit 早完成：後面幾批先寫好、測好，再照順序一批一批接上和 commit。

## 紀錄

- 00:41 開始。00:49 A 推送，00:53 線上檢查通過。
- 01:59 離線測試修好，單獨連跑 3 次，每次 34 項全過（原因寫在 `FEATURES.md`）。修的過程中，第一次連跑時有 2 項失敗，找到原因修好後重新算 3 次。
- 02:00 第 1 批 commit。
- 02:10 第 3 批的程式測試有 1 項失敗：測試裡「網頁內建單字」的例外名單是手寫的，漏了第 1 批的 `allocate`，選項隨機抽到時才會失敗。改成直接從網頁讀（c8fc9ea），該項跑 30 次都過，再繼續。
- 02:26 第 7 批 commit，1,249 字全部完成。每批 commit 前程式測試 141 項都通過。
- 02:30 全部接上後（版本 54），離線測試單獨跑一次，34 項全過。

# 上一次的紀錄（多益模擬題、字典音標）

分支：`toeic-practice`（從 main 的 b8850a3 開，b8850a3 也是升級測試的舊版）。不推送、不合併、不動 main。檢查表不 commit。

開始時間：2026-12-29 22:36（B 從 22:49 開始）

- [x] 0. `toeic-402-601` 用 `--no-ff` 合併到 main（b8850a3），五個檢查通過後推送，線上檢查通過
- [x] 1. 字典音標：顯示時轉換，統計轉換和跳過的筆數，抽 100 筆核對
- [x] 2. 模擬題 2 回 92 題：`mock/001.json`、`002.json`，檢查程式 `tools/check_mock.py`
- [x] 3. 兩個獨立測試者盲測，改寫後重測
- [x] 4. 「模擬題」功能、備份
- [x] 5. 測試：升級（b8850a3）、備份、離線、320～375 px
- [x] 6. 版本號、五個檢查、README.md、FEATURES.md

決定、盲測和測試結果寫在 FEATURES.md 最上面。

# 上一次的紀錄（修正音標、多益 402～601 名）

分支：`toeic-402-601`（從 main 的 5ab23f3 開；升級測試的舊版是 word-browse 的合併 commit 0b67537）。已經合併到 main（b8850a3）並推送。檢查表不 commit。

開始時間：2026-12-29 20:57

- [x] 0. 確認 bdb99a1 已經合併並推送到 origin/main，開分支
- [x] 1. 音標：改 `tools/build_lists.py` 和 `fix.json`，加檢查，抽 50 字核對
- [x] 2. 字表 `tsl_top400.csv` 改名 `tsl_top600.csv`，加上第 402～601 名
- [x] 3. `toeic/021.json`～`030.json`（每檔寫完、`check_round.py` 通過就 commit）
- [x] 4. 每題兩個獨立測試者盲測，改寫後重測
- [x] 5. 接上快篩、每日一輪、考試倒數、單字庫、離線
- [x] 6. 升級測試（0b67537）、examDrop 的測試時機
- [x] 7. 版本號、五個檢查、375 px、README.md、FEATURES.md

五個檢查：`build_sw.mjs check`、`check_round.py`、`check_story.py`、`build_lists.py check`、`test_app.mjs`，另外 `test_offline.mjs` 單獨執行。

決定、盲測和測試結果寫在 FEATURES.md 最上面。

# 上一次的紀錄（單字庫、考試倒數先建議多益快篩）

分支：`word-browse`（從 main 的 165b9d2 開，165b9d2 也是升級測試的舊版）。已經做完，合併到 main（0b67537）。檢查表不 commit。

- [x] 0. `study-plan` 用 `--no-ff` 合併到 main（165b9d2），五個檢查通過後推送，線上檢查通過
- [x] 1. 字表：來源、使用規定、清單檔、抽查三次
- [x] 2. 單字庫畫面、標記、備份
- [x] 3. 考試倒數先建議多益快篩
- [x] 4. 「下載：到一半斷線」偶爾失敗的原因
- [x] 5. 測試：升級、備份、離線、捲動、320～375 px
- [x] 6. 版本號、README.md、FEATURES.md、五個檢查

決定、抽查結果和測試結果寫在 FEATURES.md 最上面。

# 上一次的紀錄（考試倒數、5 分鐘模式、故事答錯回到複習、下載整本字典）

分支：`study-plan`（從 main 的 af158bb 開，af158bb 也是升級測試的舊版）。不推送、不合併、不動 main。檢查表不 commit。

- [x] 0. `story-audio` 用 `--no-ff` 合併到 main（af158bb），五個檢查通過後推送，線上檢查通過
- [x] 1. 考試倒數
- [x] 2. 5 分鐘模式
- [x] 3. 故事答錯回到複習
- [x] 4. 下載整本字典
- [x] 5. 測試：升級、備份、跨日、跨年、60 天模擬、離線、375 px
- [x] 6. 版本號、README.md、FEATURES.md、四個檢查

# 上一次的紀錄（填空劇情：朗讀和聽力難度）

分支：`story-audio`（從 main 的 3a206c8 開）。不推送、不動 main。檢查表不 commit。

- [x] 1. 確認 main 和 origin/main 都是 3a206c8，開分支
- [x] 2. 朗讀：一句一句播放、空格停頓、停止、語速
- [x] 3. 聽力難度、分開的成績、備份
- [x] 4. 檢查 24 篇的朗讀文字和發音，加替代拼法
- [x] 5. 程式測試：`test_app.mjs` 新增 7 項
- [x] 6. 瀏覽器測試：升級、失敗、離線、375 px
- [x] 7. 版本號、README.md、FEATURES.md、四個檢查

決定、替代拼法和測試結果寫在 FEATURES.md 最上面。會唸的文字列在 `朗讀檢查表.md`（不 commit）。

# 上一次的紀錄（填空劇情三種難度）

分支：`story-hard`（從 main 的 f843aa2 開）。完成後用 `--no-ff` 合併到 main。檢查表不 commit。

- [x] 1. 確認 main 和 origin/main 都是 f843aa2，開分支
- [x] 2. 三種難度的畫面、分開的紀錄、備份和升級測試
- [x] 3. 第一輪盲測：240 格，28 格有第二答案
- [x] 4. 改寫 33 句，重測三輪，直到沒有第二答案
- [x] 5. 版本號、離線存檔、README.md、FEATURES.md
- [x] 6. 四個檢查
- [x] 7. 10-1、20-1、22-4 換成使用者寫的句子；10-1 和 20-1 的第二答案已接受，理由寫在 FEATURES.md
- [x] 8. 合併到 main，檢查通過後推送

決定、盲測表和測試結果寫在 FEATURES.md 最上面。

# 上一次的紀錄（填空劇情）

分支：`story-mode`（從 main 的 a994bb2 開）。不推送、不動 main。檢查表不 commit。

- [x] 1. 故事格式和 `tools/check_story.py`
- [x] 2. 遊玩畫面、`vocab.story`、備份
- [x] 3. 用自己的單字：prompt、貼回 JSON、保存、重玩、刪除
- [x] 4. 24 篇故事（每次 4 篇：寫完 → 盲測 → 修改 → 檢查通過 → commit）
- [x] 5. 盲測
- [x] 6. 完整測試、FEATURES.md、回報

盲測和測試結果寫在 FEATURES.md 最上面。

## 故事進度

每個字只當一次答案，共 240 個。

| 篇 | 類型 | 情境 | 答案 | 狀態 |
|--:|---|---|---|---|
| 1 | 懸疑 | 機場 | briefcase、terminal、departure、identification、contradict、attendant、inquire、baggage、destination、promptly | 完成 |
| 2 | 校園 | 申請實習 | internship、résumé、applicant、eligible、enclose、certificate、proficiency、submission、deadline、sincerely | 完成 |
| 3 | 職場 | 商店退貨 | merchandise、refund、warranty、cashier、coupon、replacement、defect、bargain、retailer、receipt | 完成 |
| 4 | 奇幻 | 飛天渡輪 | ferry、captain、cabin、depart、aisle、luggage、commuter、shortly、obtain、prohibit | 完成 |
| 5 | 懸疑 | 飯店 | reservation、housekeeper、suite、lobby、receptionist、complimentary、cancellation、occupancy、confidential、jewelry | 完成 |
| 6 | 校園 | 新生第一週 | orientation、enroll、semester、instructor、directory、booklet、admission、optional、assignment、fitness | 完成 |
| 7 | 職場 | 辦公室整修 | renovation、contractor、architect、electrical、installation、specification、inconvenience、relocate、completion、workplace | 完成 |
| 8 | 奇幻 | 龍的晚餐 | ingredient、flavor、recipe、beverage、dine、cater、patron、luncheon、spacious、accommodate | 完成 |
| 9 | 懸疑 | 美術館 | sculpture、clue、inspect、thoroughly、exit、cabinet、fountain、logical、spite、notify | 完成 |
| 10 | 校園 | 校刊 | publish、rewrite、omit、underline、newsletter、bulletin、skim、subscriber、media、popularity | 完成 |
| 11 | 職場 | 研討會 | seminar、attendee、itinerary、confirmation、postpone、coordinate、brochure、overview、banquet、availability | 完成 |
| 12 | 奇幻 | 時間圖書館 | renew、expire、valid、precede、unreal、alike、subscription、annually、photocopy、manual | 完成 |
| 13 | 懸疑 | 公寓漏水 | tenant、leak、plumber、lease、closet、drawer、seldom、vacancy、ladder、correspondence | 完成 |
| 14 | 校園 | 問卷調查 | questionnaire、respondent、graph、incomplete、prediction、infer、realistic、aspect、commonly、illogical | 完成 |
| 15 | 職場 | 新主管 | trainee、supervise、overtime、productivity、feedback、delegate、paycheck、bonus、efficiently、coworker | 完成 |
| 16 | 奇幻 | 裁縫店 | garment、protective、compact、affordable、showroom、oval、casual、exclusive、designate、innovative | 完成 |
| 17 | 懸疑 | 倉庫 | inventory、shipment、warehouse、container、dock、stack、carrier、machinery、defective、overnight | 完成 |
| 18 | 校園 | 義賣活動 | donation、flyer、organizer、decorate、generous、refreshment、recipient、venue、indoor、accomplishment | 完成 |
| 19 | 職場 | 公司合併 | merger、franchise、profitable、headquarter、broker、finalize、loyal、memorandum、shortage、impact | 完成 |
| 20 | 奇幻 | 鐵皮助手 | instruct、appliance、battery、mechanic、upgrade、disposal、recycle、usage、productive、technician | 完成 |
| 21 | 懸疑 | 查帳 | audit、accountant、transaction、invoice、deduction、password、folder、delete、accurately、cumulative | 完成 |
| 22 | 校園 | 演講比賽 | presenter、projector、microphone、announcer、interrupt、duration、outstanding、congratulation、frustrate、preview | 完成 |
| 23 | 職場 | 報帳 | reimburse、commute、fare、transit、voucher、overdue、automate、incur、authorize、administrative | 完成 |
| 24 | 奇幻 | 月亮郵局 | courier、packet、stationery、distribution、urgent、worldwide、behalf、signature、verify、anniversary | 完成 |

## 替你做的決定

- 每段一格，10 段。總字數不管走哪條路線（包含三段分支和較長的結局）都在 250～350。
- 答對 7 題以上是好結局。
- 關鍵選擇填錯時，內文照樣顯示正確答案，再接一小段「一時弄錯」的劇情，然後回到主線。
- 作答前不顯示中文和解說；答完後中文預設收起來。
- 答錯加入常錯字；答對時和其他練習相同，算常錯字「答對的一天」。不計入克漏字答對率。
- 自己的故事段數等於單字數（5～10），答對七成以上是好結局。
- 離線時字典沒有存的話，常錯字清單改用多益單字檔的中文，不會顯示載入失敗。

## 紀錄

- 開始前先跑一次測試：`test_offline.mjs` 的「網站一時又給舊首頁」失敗一次，單獨重跑通過。後來找到原因是測試問得太頻繁，已修正，詳見 FEATURES.md。

---

# 上一次的紀錄（多益 201～400 名）

分支：`toeic-201-400`（從 main 的 b3e9477 開）。不推送、不動 main。

- [x] 1. 單字表：`tsl_top200.csv` 改名 `tsl_top400.csv`，加上第 202～401 名
- [x] 2. `toeic/011.json`～`020.json` 都寫完並 commit
- [x] 3. 盲測：每題兩個子代理
- [x] 4. 接到網站
- [x] 5. 測試與收尾

決定和測試結果寫在 FEATURES.md 最上面。檢查表沒有 commit。

## 盲測

每題由兩個沒看過答案的子代理作答（一個和我同模型，一個較小的模型），並列出其他說得通的選項。

| 回合 | 題數 | 答錯 | 處理 |
|---|--:|--:|---|
| 1 | 400 | 0 | 有疑慮的 18 題全部修改 |
| 2 | 18 | 0 | 3 題還有輕微疑慮，再改：accustom 第 1 題、congratulation 第 2 題、sightsee 第 2 題 |
| 3 | 3 | 0 | 沒有疑慮 |

改過的 18 題：

- 第 1 題：trainer、completion、overdue、ferry、accustom
- 第 2 題：accommodate、subscribe、authorize、congratulation、taker、sculpture、duration、defective、sightsee、casual、prediction、definite、pant

## commit

| 項目 | commit |
|---|---|
| 1. 單字表 | 354d5aa |
| 2. 第 11～20 檔 | 29ef68d、3727791、cd501ea、ac284ba、ce28718、cd36e23、f62f32e、c4c3eb2、b8ee6a8、5ec19cb |
| 3. 盲測修正 | d3382a7 |
| 4、5. 網站與測試 | f04a801 |
| 文件 | 最後一個 commit |

---

# 上一次的紀錄（多益前 200 字）

當時的分支：`toeic-words`

- [x] 1. 完成離線使用（offline-app）：接手時已完成（552c581、b9f362d、f4f2224、4534883），重跑測試都通過
- [x] 2. 獨立檢查離線功能（offline-app）：1 個高、2 個中的問題已修正，補了 4 項測試
- [x] 3. 學習統計（stats-page，從 offline-app 開）
- [x] 4. 多益單字前 10 輪（toeic-words，從 stats-page 開）
- [x] 收尾

沒有跳過的項目。沒有推送、沒有動 main，`rounds/`、`dict/` 的資料和 `vocab.*` 的格式都沒有改。

## 你要檢查的步驟

1. 目前停在 `toeic-words`，它包含 `offline-app` 和 `stats-page` 的全部內容。**排程要停用，或讓專案留在這個分支**：另外兩個分支的 AUTO.md 還是「進行中」，切過去的話排程會以為沒做完。
2. 執行 `python -m http.server 8000`，開 <http://localhost:8000>，看「今日」頁最下面的學習統計。
3. 到「備份與還原」頁，等到顯示「可以離線使用」，關掉伺服器再重新整理，網站要能照常使用。
4. 看下面「替你做的決定」和「沒把握的題目」，抽查 `toeic/` 幾題。
5. 沒問題的話，把想上線的分支合併到 main（只要離線就合併 `offline-app`，加統計就合併 `stats-page`），執行 `node tools/build_sw.mjs`，再推送。
6. 上線後用真的 iPhone 和 Android 試一次：安裝到桌面、開飛航模式重新開啟。這部分我沒辦法測。

## commit

| 項目 | commit |
|---|---|
| 1. 離線使用 | 552c581、b9f362d、f4f2224、4534883（接手前就有） |
| 2. 獨立檢查與修正 | 2032874（升級測試）、06c6f30（修正）、d2096ec（還原有副作用的寫法） |
| 3. 學習統計 | 457cdc8、29ea337（合併離線修正） |
| 4. 多益第 1～10 輪 | b51106b、e554179、2065d0f、f819777、f5304ea、d8cf0c2、a44f2bf、4cf68b2、e2bf6d2、9b84ad8，overtime 的修正在最後一個 commit |
| 進度紀錄 | 0daf55e、6b86716、10414f0、9f3014f、最後一個 commit |

## 測試結果（toeic-words）

- `check_round.py`：101 個檔案都通過（原本 91 個加多益 10 個）。故意弄壞檔案測過，`rounds/` 的檢查結果和改之前相同。
- `test_app.mjs`：60 項都通過，新增 2 項（學習統計）。
- `test_offline.mjs`：13 項都通過，新增 4 項（從 fce07da 升級、連續發布新版、網站一時給舊首頁、存檔損壞），在 `/vocab-page/` 用 Chrome 實測，離線是真的關掉伺服器。
- 實際操作（電腦 1280 px、手機 375 px）：背完一輪、答錯一題、看統計、離線狀態、六個頁面、關掉伺服器後重新整理，都正常。沒有左右捲動，Console 沒有訊息，網站沒有讀取 `toeic/`，也沒有存進離線快取。
- 沒有測到：真的手機、Safari、真正的 GitHub Pages。

## 多益單字：替你做的決定

- 授權：官網的 TSL 頁面寫明 CC BY-SA 4.0，已寫進 README。字表是官方的 TSL 1.2（`TSL_12_stats.csv`）。
- TSL 和現有 1809 字沒有拼法完全相同的字。第 179 名 `advisor` 就是第 61 輪的 `adviser`，算重複跳過，由第 201 名 `cleaner` 補上。
- `résumé`、`café` 照官方拼法保留重音符號，卡片註明也寫成 resume、cafe。**接到網站前要處理**：拼字題打不出重音符號，字典也只收沒有符號的寫法。
- 新增 `tsl_top200.csv`，讓檢查程式核對單字和官方排名。
- `distractor`（干擾選項）、`mister` 這類字對一般人不算實用，但照官方排名保留。
- 每輪都用兩個新的子代理盲測（一個和我同模型、一個用較小的模型），只給題目和選項，並要求不讀其他檔案。
- `banquet` 第一題和 `indoor` 第二題最後只照測試者的建議修順英文，選項沒變，所以沒有再測一次。其他改過的題目都重測通過。

## 沒把握的題目

最後的版本都沒有中等或強的疑慮。下面幾題請優先看：

- 6 distractor：考試術語，兩題都在講出題，情境比較窄。
- 6 mini：so small that 的意思和 mini 重複，測試者說可以接受。
- 1 fax：情境比較過時，但它是官方第 9 名。
- 9 overtime：選項 holiday、vacation 要靠「六點以後」才能排除。
- 多數題目的錯誤選項比 `rounds/` 容易排除，因為優先確保只有一個答案。

### 多益單字進度

每輪：寫完 → 兩個沒看過答案的子代理盲測 → 修正並用新的子代理重測 → `check_round.py` 通過 → commit → 才做下一輪。

| 輪 | 狀態 | 盲測後改過的題目 |
|--:|---|---|
| 1 | 完成 | client、mister（英文不夠自然） |
| 2 | 完成 | résumé（代名詞不清楚） |
| 3 | 完成 | inventory（furniture 也有點通，改寫兩次）、rental、warranty、attendant（英文不夠清楚）、bicycle（a/an 不合） |
| 4 | 完成 | cellphone（情境不自然、flashlight 也有點通，改寫兩次） |
| 5 | 完成 | keyboard（英文不夠自然）、passport（說法太絕對） |
| 6 | 完成 | departure（arrival 也有點通）、unreal、banquet（英文不夠自然） |
| 7 | 完成 | shortly（選項詞性不對）、inspection（說法太絕對） |
| 8 | 完成 | merger（opening 也有點通）、indoor（wild 也有點通，改寫兩次）、soccer（內容會過時）、certificate（a/an 不合） |
| 9 | 完成 | briefcase（jacket 也有點通）、respondent（driver 也有點通）、dessert（meat、breakfast 也有點通）、overnight、battery（英文不夠自然） |
| 10 | 完成 | 無 |

## 紀錄

- 2026-12-28 12:05 接手。離線功能的 FEATURES.md 四項都已勾選，最後一次 commit 是 4534883，工作目錄沒有未 commit 的程式。
- stats-page 和 toeic-words 在獨立檢查期間先開好，離線修正後再把 offline-app 合併進來，所以歷史裡有合併的 commit。

## 獨立檢查找到的問題

| 程度 | 問題 | 處理 |
|---|---|---|
| 高 | 瀏覽器存檔的索引損壞後（斷電、磁碟錯誤），有網路也打不開網站 | 已修正：讀不出來就改從網路載入，並重新存好 |
| 中 | 上一個新版還沒套用又發布新版，舊的清理會刪到新版剛存好的檔案，離線打不開 | 已修正：有更新的版本在下載或等待時先不清理，下載完再核對一次 |
| 中 | 發布後網站一時又給舊首頁，會退回舊版，按「更新」沒有用 | 已修正：網路上的首頁比存好的舊，就用存好的 |
| 低 | 網路極慢（約 2.6 KB/s）時，還沒存好的單字檔會先顯示載入失敗，再按一次就好 | 不改，條件很窄 |
| 低 | 沒有結尾斜線的 `/vocab-page` 離線打不開 | 程式無法處理，寫進 README |
| 低 | 新版換掉了某輪的字，背到一半斷線退回舊版，那個字這輪不會考 | 不改，已完成的紀錄都在 |
| 低 | 空間一直不足時，每 30 秒重試一次下載 | 不改，網站照常使用 |

審查者另外建議呼叫 `navigator.storage.persist()`，請瀏覽器不要在空間不足時清掉資料。這是新功能，沒有做，留給你決定。

修正時試過讓「可以離線使用」早點顯示，但審查者的情境在高負載時會出錯（停用後馬上重新啟用，離線打不開），所以還原。狀態最多晚 30 秒更新，不影響使用。

## 學習統計：替你做的決定

- 背到一半的那輪不算「背完」，它的字也不算。
- 「複習進度」是每個字接下來要做第幾次複習，四次都答對算「全部複習完」。
- 「未來 7 天」從明天算起。今天和之前到期、還沒複習的字，日期要等複習後才知道，所以不算進去，畫面上有說明；今天要複習的字數本來就顯示在最上面。
- 數字是到期的字數，不是當天會複習的字數（每天最多 30 字）。
- 沒有資料時只顯示一句說明；只有常錯字時，只顯示輪數和常錯字。
- 作答中不顯示；載入失敗、全部輪次背完時照常顯示。
- 截圖檢查過 375 px 和 1280 px、淺色和深色、沒有資料、1 輪、91 輪加 600 多個常錯字，沒有左右捲動。
