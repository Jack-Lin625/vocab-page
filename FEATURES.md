# 完整模擬考

分支 `full-exam`，從 main 的 548a279（版本 74）開始。2027-01-01 合併到 main（579c4c8）並上線，版本 76。退回點是 548a279（版本 74）。分支先留著。

- [x] 1. 組卷：整回和上、下兩份，題目直接用現有的檔案
- [x] 2. 聽力、休息、閱讀共用計時、題號總覽、標記、提醒、交卷
- [x] 3. 成績、每題解說、和前幾次比較，結果寫回三邊的 `q`
- [x] 4. 「把第 3 回留給模擬考」的開關、備份

| 哪一份 | 聽力 Part 2／3／4 | 閱讀 Part 5／6／7 | 合計 | 閱讀時間 |
|---|--:|--:|--:|--:|
| 整回 | 94（25／39／30） | 100（30／16／54） | 194 | 75 分鐘 |
| 上半 | 46（13／18／15） | 50（15／8／27） | 96 | 37 分 30 秒 |
| 下半 | 48（12／21／15） | 50（15／8／27） | 98 | 37 分 30 秒 |

聽力大約 40 分鐘，半回約 20 分鐘。三回的題數都一樣。

## 替你做的決定

- 上下的分法：Part 2、4、5、6 單數組歸上半，Part 3 雙數段歸上半；Part 7 第 2、5、7、9、11、13、15 組歸上半，文章字數才接近。發布後不能改，不然舊成績會對不上題目。
- Part 2 有 25 題、Part 3 有 13 段，都沒辦法對分，所以上半 46 題、下半 48 題。
- 題號從聽力接著編到閱讀（整回 1～194）。沒有聽力時，閱讀從 1 開始。
- 每一份各自可以做到一半，互不影響，也不影響聽力、模擬題、閱讀和今日練習做到一半的。
- 聽力沒播完就離開，回來時那一段從頭播放，和原本的聽力模擬相同。
- 做到一半語音壞掉，可以跳過聽力；跳過後，已經作答的聽力不算成績，也不寫回紀錄。
- 比較時是和上次做的「同一份」比；同一回的整回、上半、下半都列在一起。
- 空間不足時，交卷的成績全部不寫，畫面上先看得到成績，清出空間後可以再存一次。
- 第 3 回的開關不改已經做到一半的今日練習。匯入備份時，開關保留這台的設定。
- 作答中不顯示「有新版」的提示。

## 測試

- `check_round.py`、`check_story.py`、`build_lists.py check`、`build_sw.mjs check` 都通過。
- `test_app.mjs` 176 項都通過，新增 10 項：組卷、三種份從頭做到交卷、每個 Part 離開再接著做、跨日、時間到、提醒、播放失敗、沒有語音、空間不足、比較、第 3 回的開關、備份、從版本 74 升級。
- 計分：另外用 Python 從題目檔算出「全部選 A」每個 Part 的答對數，和畫面相同。例如第 1 回聽力 27 / 94、閱讀 26 / 100。
- `test_offline.mjs` 單獨執行，44 項都通過，新增 2 項：離線從頭做完第 1 回，中途在聽力、文法、閱讀各關掉或重開一次，每一頁在 320～1280 px 沒有跑版，題號總覽沒有擋住題目，沒有語音時只做閱讀；從版本 74 升級，資料完全不變，離線做完半回後原本做到一半的都能接著做，新舊備份互通。
- WebKit（模擬 iPhone SE、iPhone 13 直的和橫的）：整回、上半、下半和沒有語音各從頭做完一次，沒有跑版，總覽沒有擋住題目，按鈕都按得到，Console 沒有錯誤。
- 沒測：真的手機、iPhone 和 Safari；真的語音（都用假的）；真的坐滿 75 分鐘（測試把時間調快）。

## 線上檢查（2027-01-01，版本 76，電腦的 Chrome，語音是假的）

- 從線上的版本 74 升級：推送前先在線上建立 10 項紀錄，升級後完全相同。斷網後，做到一半的模擬題、閱讀、聽力和今日練習都從原處接著做。
- 斷網後做完模擬考第 1 回下半並交卷，答對 24 / 98，和另外算的相同；關掉再打開，成績還在。
- 全新設定檔是版本 76，可以匯入版本 74 的備份。
- Console 沒有網站本身的錯誤。

# Part 7 閱讀第 2、3 回

分支 `read-more`，從 main 的 0a2f558（版本 73）開始。2027-01-01 合併到 main（7ceca9c）並上線，版本 74。退回點是 0a2f558（版本 73）。分支先留著。

- [x] 1. 第 2 回（難度和第 1 回相同）、第 3 回（稍難，文章比第 2 回長約 18%），共 108 題
- [x] 2. 單獨練一組依回數分開列，名稱加上回數，例如「第 2 回 第 3 組」；弱點分析和今天練什麼自動用到新題目
- [x] 3. 檢查程式、盲測、升級和離線測試

各題型三回合計：主旨 19、細節 54、推論 19、字義 20、句子插入 12、跨篇對照 38。

## 替你做的決定

- 首頁的按鈕放在「第 N 回」標題下面，只寫「第 3 組」；打開後的標題和結果才寫「第 2 回 第 3 組」。
- 第 1 回單獨一組的標題也跟著加上「第 1 回」，題號和紀錄不變。
- 檢查程式的新規則（選項長度、重複的名字和句子等）只用在第 2 回起，第 1 回不改。
- `test_app.mjs` 有 3 個數字因為題庫變大而更新（閱讀細節 23 → 54 題、主旨 5 → 19 題），檢查沒有放寬。`test_offline.mjs` 也有 3 處改成照實際的回數算（答案表、版面的題數、快取的閱讀檔數）。

## 盲測

- 每回兩個 AI 測試者看文章作答，改寫後換新的人重測，各做三輪。定稿的兩回四份答案都是 54 / 54，沒有人找到第二個答案或前後矛盾。
- 不看文章只看題目和選項：第 1 回 69%（基準）；第 2 回 65% → 57% → 66%；第 3 回 86% → 78% → 74%。每回都改滿兩輪。
- 和初稿比，第 2 回 25 題、第 3 回 34 題的題目或選項改過，共 59 題；另外改了 6 組文章的句子。

## 使用限制

- 第 3 回不看文章猜中的比例仍比第 1 回高約 5 個百分點。最好猜的是主旨題，兩個測試者每一題都猜中。
- 盲測的人是 AI，沒有請真人做。每次只有兩個測試者，同一份題目兩人也可能差 6 個百分點。

## 測試

- `check_read.py`、`check_round.py`、`check_story.py`、`build_lists.py check`、`build_sw.mjs check` 都通過。
- `test_app.mjs` 166 項都通過，新增 1 項：三回的首頁、每一組的作答和標出答案、弱點分析、今日練習改出新題目。
- `test_offline.mjs` 單獨執行，42 項都通過，新增 1 項：從版本 73 升級，第 1 回的整回、單獨一組、錯題和今日練習都做到一半，資料完全不變，離線可以接著做，也能做第 2、3 回；新備份可以匯入版本 73 再匯回來，舊備份可以匯入新版。
- 閱讀三回的每一題、每篇文章和首頁在 320～1280 px 都沒有跑版，Console 沒有錯誤。
- 沒測：真的手機、iPhone 和 Safari。

## 線上檢查（2027-01-01，版本 74，電腦的 Chrome）

- 全新設定檔：三回 45 組，連線時和斷網重新整理後都能打開、作答和看解說；整回計時也能開始。
- 從線上的版本 73 升級：10 項紀錄完全相同。斷網後，做到一半的第 1 回整回、單獨一組、錯題和今日練習都從原處接著做。
- 匯入版本 73 的備份：紀錄相同，第 1 回可以接著做。
- Console 沒有網站本身的錯誤。

**出國用的情況**（先存好離線檔案，再擋掉外部網站：Google 字型、線上字典和翻譯 API）：今日、單字卡、文法、閱讀、聽力都能用，Console 沒有網站本身的錯誤。

| 情況 | 打開今日頁 | 重新整理 |
|---|--:|--:|
| 完全斷網 | 0.8 秒 | 0.2 秒 |
| 外部網站不回應，這個網站正常 | 1.0 秒 | 0.3 秒 |
| 外部網站和這個網站都不回應（有訊號但連不出去） | 3.9 秒 | 3.2 秒 |

發現的兩件事，都沒有改：

- 有訊號但連不出去時，每次打開首頁會先等 3 秒，再改用存好的。這是原本的設計，和外部網站無關；開飛航模式就不用等。
- 查內建字典沒有的字時，線上字典不回應要等約 9 秒才顯示說明，期間畫面寫「查詢中」。這個網站也連不上時，查字母還沒存過的單字也要等約 10 秒。其他功能不受影響；出國前先下載整本字典，可以查的字比較多。

聽力用假的語音播放。沒測：真的語音、國外的實際網路、真的手機、iPhone 和 Safari、線上下載整本字典。

# 多益聽力第 2、3 回

分支 `listen-more`，從 main 的 7eb3fd7（版本 71）開始。2027-01-01 合併到 main（2518fa7）並上線，版本 73。退回點是 7eb3fd7（版本 71）。分支先留著。

- [x] 1. 第 2 回（難度和第 1 回相同）、第 3 回（稍難），共 188 題
- [x] 2. 練習分開列出三回，弱點分析和今天練什麼自動用到新題目
- [x] 3. 檢查程式、盲測、升級和離線測試

各題型三回合計：Wh 問句 19、Yes/No 問句 12、選擇問句 11、附加與否定問句 12、請求與建議 11、直述句 10、主旨 36、細節 90、推論 29、說話者意圖 26、下一步 26。

## 替你做的決定

- 練習的名稱加上回數，例如「第 1 回 Part 3 練習」，不然三回分不出來。
- 第 2、3 回的 Part 3、4 選項重寫過：錯誤選項也像真的會發生的事，不聽內容比較難猜。
- Part 2 沒有為了「不聽內容也猜得中」改寫，因為作答前畫面上不會出現 Part 2 的文字。

## 使用限制

- 不聽內容，只看 Part 3、4 的題目和選項，AI 測試者還是猜中約 77%；第 1 回用同樣的方法測是 91%。剩下最好猜的是「說話者意圖」，因為題目會印出那句話。
- 盲測的人是 AI，沒有請真人做。發音只用易錯字清單檢查，沒有逐題試聽。

## 線上檢查（2027-01-01，版本 73，電腦的 Chrome）

- 全新設定檔：三回的模擬和 Part 2～4 練習共 12 個入口，連線時和斷網重新整理後都能打開和作答。
- 從線上的版本 71 升級：紀錄完全相同。斷網後，做到一半的第 1 回模擬、兩個練習、錯題和今日練習都從原處接著做。
- 匯入版本 71 的備份：紀錄相同，第 1 回可以接著做。
- Console 沒有錯誤。斷網時抓不到 Google 字型不算，會改用裝置的字型。
- 聽力用假的語音播放。沒測：真的語音聽起來如何、iPhone 和 Safari。

# 弱點分析和今天練什麼

分支 `weak-plan`，從 main 的 1161fab（版本 64）開始。2027-01-01 和 `import-open-practice` 一起合併到 main（ead096f、d7e66eb）並上線，版本 71。退回點是 1161fab（版本 64）。分支都先留著。

- [x] 1. 弱點分析（練習頁最後一個分頁，今日頁也有連結）
- [x] 2. 今天練什麼（今日頁，在複習和每日一輪下面）
- [x] 3. `vocab.plan`、備份、離線
- [x] 4. 測試

## 挑題規則

1. 先分時間：一半聽力，一半閱讀和文法。10 分鐘時，閱讀和文法輪流，一天一種；20、30 分鐘兩種都有。某一種沒題目了，時間分給其他種。
2. 每一種裡面，先出做錯的，再出弱點題型，最後是沒做過的。錯題和新題依時間輪流，才不會天天只有同樣幾題。
3. 同一題（組）一直答錯，隔 1、3、7 天才再出。答對的不再出，今天做過的今天不再出。
4. 對話、獨白、短文和閱讀都整組出。聽力和閱讀、文法一段一段交錯，先出哪一種也會輪流。
5. 完全沒有紀錄時，第一份每個 Part 都有。題目不夠就照實說，不重複湊數。

## 替你做的決定

- 閱讀是 Part 7，文法是 Part 5 和 6，聽力是 Part 2～4。題型分成這三邊，所以「聽力 細節」和「閱讀 細節」分開算。
- 各 Part 的答對率也要做滿 8 題才顯示。全部答對的題型不算弱點。
- 時間是估的：Part 2 和 5 每題半分鐘，Part 3 和 4 每段 2 分鐘，Part 6 每篇 2.5 分鐘，Part 7 看文章數和題數。
- 答錯的閱讀整組重出，裡面答對過的題目也會再出現，因為不能拆開。
- 閱讀按「對答案」時沒答的題目算錯，和原本練習一組的規則相同。按「結束」時，還沒做的不算錯。
- 今日練習不算進「這週背了幾天」，因為那是背單字的天數。
- 「練這個」一次最多約 10 題。它是自己按的，所以今天答錯的也會出。換練別的題型時，沒做完的那份會被換掉，已經對過答案的紀錄會留著。
- 沿用原本的模擬題、閱讀和聽力畫面，沒有複製一份。
- 改了一個舊測試的時間漏洞（版本 61 升級那項）：原本要在約 0.3 秒內看到「做到第 38 題」，電腦忙的時候會錯過；main 也一樣。現在讓假語音停在那一題，檢查的內容沒有減少。

## 使用限制

- 今日練習和模擬題、閱讀、聽力用同一批題目，所以之後做完整模擬時會遇到看過的題目。
- 聽力只有 94 題。每天 10 分鐘全部答對，大約第 12 天就做完，之後只剩閱讀和文法，畫面會說明。
- 有些題型整個題庫不到 8 題，永遠不會排名，畫面會寫「題庫只有幾題」：Part 7 的主旨、字義、推論、句子插入，聽力除了 Wh 問句、主旨、細節以外的題型。

## 測試結果

- `test_app.mjs` 162 項（舊的 152、新的 10）、`test_offline.mjs` 單獨執行 40 項（舊的 38、新的 2）都通過，沒有刪除或放寬。
- 挑題：沒有紀錄、紀錄很少、全部答對、全部答錯、題目用完、沒有語音、跨日都有測。
- 答對率用固定的紀錄人工算好，和畫面相同。
- 模擬連續 14 天：

| 每天 | 答錯 | 同一題最多出現 |
| --- | --- | --- |
| 10 分鐘 | 沒有 | 1 次 |
| 10 分鐘 | 四分之一 | 3 次 |
| 20 分鐘 | 四分之一 | 4 次 |
| 10、20 分鐘 | 全部 | 4 次 |

  聽力在做完以前天天有，閱讀最多隔一天。
- 從版本 64 升級，模擬題、閱讀、聽力和每日一輪都做到一半：資料完全不變，都可以接著做。舊備份可以匯入新版，新備份可以匯入版本 64。
- 320～1280 px 沒有跑版，Console 沒有錯誤。WebKit 模擬 iPhone SE、13 Mini 和橫放的 iPhone 13 也一樣；沒有語音的 WebKit 會改出閱讀和文法。

**測不到，要用真的 iPhone 確認：** 真的語音唸今日練習、估的時間準不準、iPhone 上語音清單比較晚出現時會不會誤判成沒有語音。

**匯入時紀錄被蓋掉的舊問題，已修正（`import-open-practice`）：** 版本 64 裡，模擬題或閱讀的題目還開著就到「備份與還原」匯入，剛匯入的紀錄會被蓋掉；聽力沒有這個問題。現在合併前會先存好並離開還開著的練習。

**合併後的測試：** `test_app.mjs` 164 項、`test_offline.mjs` 單獨執行 40 項都通過。新增 1 項：今日練習的文法、閱讀、聽力做到一半時匯入（包括空間不足），匯入的紀錄都在，今日練習能接著做完。

**線上檢查（2027-01-01，用線上網址和電腦的 Chrome，語音是假的）：**

- 全新設定檔：弱點分析和今天練什麼都能用，做完一份有結果；斷線重新整理後，看得到上次結果，也能再做完一份。
- 從線上的版本 64 升級：11 項紀錄完全相同，包括單字進度、1249 個評分、標記、模擬題、閱讀和聽力。斷線後，做到一半的都能接著做。
- 版本 64 的備份匯入後每一項都相同。模擬題開著、今日練習做到一半時匯入，匯入的紀錄都在，也都能接著做。同一題兩邊都答過時，留比較新的。
- 320 和 375 px 沒有跑版，Console 沒有錯誤。

---

# 多益聽力練習（Part 2～4）

分支 `toeic-listening`，從 main 的 1a8c93a 開始。2026-12-31 合併到 main（39f9b57）並上線，版本 64。退回點是 1a8c93a（版本 61）。分支先留著。

- [x] 1. 題目 1 回 94 題：Part 2 共 25 題、Part 3 共 13 段 39 題、Part 4 共 10 段 30 題
- [x] 2. 盲測和改寫
- [x] 3. 練習、模擬、重做錯題、接著做
- [x] 4. 備份和離線
- [x] 5. 測試

## 盲測

每題由兩個獨立測試者（AI）作答，他們只看得到「聽得到的文字」和題目，看不到答案。每次重測都換新的測試者。

- 第一次：兩人都 94 題全對。其中 10 題有「另一個選項勉強說得通」或英文不夠自然的意見（第 3、11、14、15、30、34、40、57、90、91 題），全部改寫，重測兩人都 10 題全對，沒有意見。
- 之後用電腦的語音核對發音，發現名詞 estimates 會唸成動詞，所以再改寫第 32～34 題那段對話的一句和第 34 題的選項，重測兩人都 3 題全對。第 34 題改了兩次，所以總共改寫 10 題。

## 替你做的決定

- 每段對話固定一男一女，沒有三人對話，因為裝置常常只有兩種英文語音。
- 模擬模式會把 Part 3、4 的題目也唸出來。作答時間是 Part 2 每題 5 秒、Part 3 和 4 每題 8 秒，沒有另外的總時間。
- 模擬中途離開，還沒播完的那一段會從頭播放；已經播完的不能重聽，也不能回到前面的題目。
- 練習模式的 Part 2 每題作答後就看解說；Part 3、4 做完一段 3 題才對答案和看逐字稿。整個 Part 做完才記成績。
- 練習速度有正常、慢、更慢，會記住；模擬固定用正常速度。
- 真的有聲音之後才能作答。語音沒有開始就立刻結束，也當作播放失敗，不會無聲跳過題目。
- 播放時不讓螢幕自動變暗（裝置支援時），也避開 iPhone 上機器人聲的語音。
- 內部名稱用 `ear`，因為「聽音選字」已經用了 `listen`；紀錄仍然存在 `vocab.listen`。

## 測試結果

- `check_listen.py`、`check_round.py`、`check_story.py`、`build_lists.py check` 和 `build_sw.mjs check` 都通過。
- `test_app.mjs` 152 項、`test_offline.mjs` 單獨執行 38 項都通過，沒有刪除或放寬舊測試。
- 每一題作答和解說在 320、375、768、1280 px 都沒有跑版，Console 沒有錯誤。
- WebKit 模擬 iPhone SE、iPhone 13 Mini 和橫放的 iPhone 13：沒有跑版、按鈕沒有被擋住，Console 沒有錯誤。這裡用的是假的語音，因為這個 WebKit 沒有語音功能。
- 用 Chrome 和 Windows 的真實語音靜音播放過一段對話和模擬的前兩題，男女聲會切換，會自動接下一題。

**線上檢查（2026-12-31，用線上網址和電腦的 Chrome）：**

- 全新設定檔：聽力可以播放和作答；斷網重新整理後，聽力仍然可以播放、接著做。
- 從線上的版本 61 升級：學習進度、1249 個評分、標記、複習、模擬題和閱讀紀錄完全相同；模擬題、閱讀和背到一半的單字都可以接著做。
- 版本 61 匯出的備份可以匯入，匯入後的紀錄相同。Console 都沒有錯誤。

**測不到，要用真的 iPhone 或耳朵確認：**

- iPhone 有哪些英文語音、分不分得出男女、聽起來自不自然
- 靜音開關、鎖定螢幕、來電和切換 App 之後，能不能從那一段重播
- 播放時螢幕會不會變暗
- 用真實語音從頭到尾做完一整回（大約 40 分鐘）
- 難度是不是真的在 750～850 分，AI 測試者判斷不出來

---

# 模擬題第 3～6 回、Part 7 閱讀、Safari 檢查

分支 `mock-more`，從 main 的 5ae240a 開始。2026-12-30 合併到 main（240e766）並上線，版本 61。退回點是 5ae240a（版本 55）。分支先留著，等 iPhone 測完再決定。

- [x] 1. 用模擬的 iPhone Safari（WebKit）檢查
- [x] 2. 模擬題第 3～6 回，共 184 題
- [x] 3. Part 7 閱讀 1 回，共 54 題
- [x] 4. 測試

## Safari 檢查

用 Playwright 的 WebKit 模擬 iPhone SE（320 px）、iPhone 13 Mini 和橫放的 iPhone 13，實際操作每日一輪、快篩、單字庫、模擬題、閱讀、故事、故事拼字、拼字和備份匯出匯入。Playwright 裝在 `C:\Users\Jack\vocab-webkit`，不在專案裡。

- 沒有跑版、沒有按鈕被固定的面板擋到不能按、沒有會自動放大的輸入框（字都在 16 px 以上），Console 沒有錯誤。
- 模擬題的單字面板打開時，會蓋住畫面最下面的內容，按「關閉」就會恢復，原本就是這樣設計。
- 唯一偏小的是「易混淆字」表頭的兩個單字按鈕，高 28 px。改高會連 Chrome 的版面一起變，所以沒有改。

**模擬測不到，要用真的 iPhone 試：**

- 鍵盤跳出來時會不會蓋住輸入框，點輸入框會不會放大畫面
- 朗讀有沒有聲音、有哪些英文語音、靜音開關的影響
- 加到主畫面後全螢幕開啟，瀏海和底部橫條有沒有擋到「文章／題目」按鈕
- 離線使用：存好後開飛航模式再打開；Safari 太久沒開網站時會不會清掉資料
- 備份檔下載到「檔案」，再從「檔案」選回來匯入
- 網址列縮起來時，固定的按鈕和面板會不會跳動；考試日期的選擇器

## 盲測

每題都由兩個獨立測試者（AI）作答，他們只看得到題目，看不到答案。每次重測都換新的測試者。

| 內容 | 題數 | 改寫過的題目 | 第一次盲測 |
|---|--:|--:|---|
| 第 3 回 | 46 | 5 | 兩人全對 |
| 第 4 回 | 46 | 6 | 一人全對；另一人 6 題的字母和自己寫的理由不合 |
| 第 5 回 | 46 | 4 | 兩人全對 |
| 第 6 回 | 46 | 9 | 一人全對；另一人 2 題的字母和自己寫的理由不合 |
| Part 7 | 54 | 5 | 兩人全對 |

- 字母和理由不合的題目當作沒通過，換新的測試者重測，並要求同時寫字母和選項文字，結果都答對。
- 改寫的原因是可能有第二個答案、英文不自然或太容易排除。Part 7 另外修了三篇文章裡前後不合理的句子。
- 改寫後都重測過，兩人都答對。最後只剩「很勉強才說得通」的意見，沒有再改。

## 替你做的決定

- Part 7 放在練習頁，和「模擬題」並排，叫「閱讀」。紀錄存在新的 `vocab.read`，不動原本的 `vocab.mock`，所以舊版網頁仍然能匯入新備份。
- 單獨練一組時，整組做完才對答案；作答中可以改。因為解說會標出答案在哪一句，選一題就看解說會洩漏同組其他題的答案。
- 字義題只寫第幾段，不寫第幾行，因為每種螢幕換行的位置不同。
- 作答前只顯示「單篇、雙篇、三篇」和題數，做完才顯示中文標題，避免先透露內容。
- 做錯的閱讀題和模擬題一樣可以重做，格式相同。

## 測試結果

- `build_sw.mjs check`：版本 61 是最新的。`check_round.py`：154 個檔案、模擬題 6 回、閱讀題 1 回都通過。`check_story.py`：24 篇通過。`build_lists.py check`：6,685 字通過。
- `test_app.mjs`：145 項都通過，新增 4 項：閱讀 3 項、從 5ae240a 升級 1 項（評分、標記、複習、背到一半、模擬題紀錄和四份做到一半的都不變，能接著做）。
- `test_offline.mjs`：36 項都通過，新增 2 項：閱讀每一題在 320～1280 px 的版面、從 5ae240a 升級後離線使用。單獨執行。第一次跑時新寫的 2 項失敗，原因都在測試本身，修正後整套重跑全過。
- 第 1、2 回的檔案和 5ae240a 完全相同。
- 舊測試裡寫死的回數和題數，改成從檔案算；其他檢查和時限都沒有改。

## 上線後檢查

用電腦的瀏覽器開線上網址（畫面寬 375 px），都通過：

- **全新的設定檔**：第 1～6 回和 Part 7（15 組、計時整回）都打得開；斷線後重新整理，也全部打得開。
- **有舊進度的設定檔**：先在線上的版本 55 建立進度，升級到 61 後，12 項紀錄完全相同；做到一半的第 2 回從第 6 題、原本剩下的時間接著做，斷線後可以交卷。
- **舊備份**：在版本 55 匯出的檔案可以匯入 61，內容相同。
- **Console**：沒有錯誤。
- 離線檢查第一次有 1 項失敗，原因是檢查腳本：前一輪先開過「計時 55 分鐘」，按鈕已經變成「接著做」。換一份全新的設定檔重測就通過。

## iPhone 測試清單（還沒測）

用平常開網站的方式打開。Safari 和主畫面圖示的資料是分開的。

1. **進度保留**：打開網站，看到「有新版本」就按旁邊的更新按鈕，再看「今日」和「單字本」。正常：天數、背到一半的位置和收藏都和之前一樣。
2. **模擬題紀錄**：按「練習」→「模擬題」。正常：看得到第 1～6 回，之前的最高分還在，做到一半的那回可以按「接著做」。
3. **離線**：在頁尾按「備份與還原」，等到出現「可以離線使用」，再開飛航模式、關掉網站重新打開。正常：網站打得開，第 6 回也能作答。
4. **匯出備份**：關掉飛航模式，在「備份與還原」按「下載備份檔」，存到「檔案」。正常：「檔案」裡有「單字頁備份-日期.json」。
5. **匯入備份**：在同一頁的「匯入」選剛才的檔案，看完摘要按「確認匯入」。正常：顯示「匯入完成」，進度沒有變少。
6. **鍵盤**：按「練習」→「拼字」，點輸入框。正常：畫面不會放大，打字時看得到題目和輸入框。
7. **Part 7 切換**：按「練習」→「閱讀」，打開第 13 組，往下捲文章，按「題目」再按「第 1 篇」。正常：回到剛才看的位置，按鈕固定在上面，沒有被瀏海擋住。
8. **朗讀**：關掉靜音，打開一張單字卡，按喇叭圖示。正常：聽得到英文發音。

---

# 多益第 602～1250 名、離線測試

分支 `toeic-602-1250`，從 main 的 dbd4eb7 開始。2026-12-30 合併到 main（5ae240a）並上線。

- [x] 1. 修正偶爾失敗的離線測試
- [x] 2. 多益 649 字：單字卡和 1,298 題克漏字（`toeic/031`～`063`）
- [x] 3. 接上快篩、每日一輪、考試倒數、單字庫、模擬題、離線存檔
- [x] 4. 測試

TSL 的 1,250 個字，除了跳過的 `advisor`，全部都有單字卡了。

## 離線測試為什麼偶爾失敗

時限都沒有加長，也沒有刪掉檢查或自動重試。

| 原因 | 改法 |
|---|---|
| 測試途中才建立「新版網站」，會卡住同時進行的其他測試 | 移到測試開始前先建好 |
| 檢查換版時傳訊息給 Service Worker，反而延後它切換 | 改從存檔讀版本 |
| 剛開頁或重新整理後馬上比對文字，畫面還沒畫好 | 等文字出現再比對 |
| 朗讀按鈕的狀態變得太快，隔一段時間看一次會漏掉 | 記錄每次變化 |
| 下載整本字典時，斷線的時間點不固定 | 固定在第二個還沒存的字母斷線 |
| 量時間的 3 項和其他測試搶電腦 | 其他測試跑完後，一項一項單獨跑，時限不變 |
| 電腦停頓後，還沒再看一次就算逾時 | 時間到時再看最後一次 |
| 模擬舊版網站時給了新版的單字庫，舊版永遠存不完 | 改給舊版自己的檔案 |

## 盲測

每題都由兩個獨立測試者（AI）作答，他們只看得到題目，看不到答案。每次重測都換新的測試者。所有題目兩人都答對。

| 批 | 名次 | 題數 | 改寫過的題目 |
|--:|---|--:|--:|
| 1 | 602～701 | 200 | 57 |
| 2 | 702～801 | 200 | 31 |
| 3 | 802～901 | 200 | 37 |
| 4 | 902～1001 | 200 | 17 |
| 5 | 1002～1101 | 200 | 20 |
| 6 | 1102～1201 | 200 | 29 |
| 7 | 1202～1250 | 98 | 16 |
| 合計 | | 1,298 | 207 |

- 改寫的原因是可能有第二個答案、英文不自然、太容易排除，或檢查程式發現格式不合。有些題目改了不只一次，合計約 230 次。
- 改寫後都重測過，留下來的版本沒有人再指出第二個答案或英文不自然。
- 合併前再換掉 institute 第二題的選項 studio（在 art studio 學設計也說得通），改成 magazine，兩個測試者重測都沒有意見。
- 仍有少數基本字的題目被說「太容易」，例如 vanilla、repairperson、diagnostic。這些字本身很具體，選項已經換成同詞性、相近主題的字，再難就會出現第二個答案。

## 替你做的決定

- 字表檔 `tsl_top600.csv` 改名 `tsl_top1250.csv`，內容一次放完整份。
- 有些官方詞性沒有實用的意思，所以不收，例如 sewer、yen、lighter、copyright 的動詞，deluxe 的副詞，renown、candy 只當名詞。
- `housekeep` 很少當動詞用，但它是官方表列的字，所以保留。
- 「交替背」的舊測試改成涵蓋全部多益輪次，不是只有前 30 輪。

## 測試結果

- `build_sw.mjs check`：版本 54 是最新的。`check_round.py`：154 個檔案、模擬題 2 回都通過。`check_story.py`：24 篇、240 個答案都通過。`build_lists.py check`：6,685 字，其中 3,058 個有單字卡，通過。
- `test_app.mjs`：141 項都通過，新增 1 項：從 dbd4eb7 升級後，進度、評分、標記、模擬題紀錄和備份都不變。
- `test_offline.mjs`：34 項都通過，新增 1 項：從 dbd4eb7 升級後離線使用。單獨執行，修好後連跑 3 次都全過（當時有 700 字），全部接上後再跑一次也全過。
- 849 張單字卡（第 21 檔以後）和每一題作答前後，320～375 px 都沒有跑版。
- 舊測試裡隨字數改變的數字，改成從檔案算。「5 顆星的字不出現在選項」的例外原本手寫，漏了 `allocate`，偶爾會失敗，改成直接讀網頁的內建單字。
- 沒有測到：真的手機和 Safari。

---

# 多益模擬題、字典音標

分支 `toeic-practice`，從 main 的 b8850a3 開始。已合併到 main（dbd4eb7）並推送，線上檢查通過。

- [x] 1. 查單字的美式音標改成 /ʌ/（顯示時轉換）
- [x] 2. 模擬題 2 回，共 92 題
- [x] 3. 「模擬題」功能
- [x] 4. 測試

## 字典音標

- `dict/` 完全沒改，使用者不用重新下載。轉換寫在 `index.html` 的 `uh()`，只在顯示時換，存下來的詞條也不變。英式音標不轉換。
- 重音是 /ə/ 的 5,377 筆，轉換 3,943 筆，跳過 1,434 筆。抽 100 筆轉換後的核對，都正確。
- 跳過的約 1,130 筆是別種寫法（əj、ə(、反斜線等），其餘是重音標錯的，例如 reasonableness 標在 -ness、the /ˈðə/。
- 判斷方法：每個重音 /ə/ 都要在拼字找得到對應的 u 或 o，而且後面的子音相符，對不上就整個字照原樣。符合規則但仍然標錯的 54 個字列在例外名單。
- 寧可少換：有些跳過的字其實可以換，例如 multivitamin、kilometre 的重音標法太亂，所以沒動。

## 模擬題

- 每回 Part 5 有 30 題，Part 6 有 4 篇 16 題，每篇一題選句子。題目都是自己寫的，沒有抄或改寫官方題、歷屆題和參考書。
- 兩回合計：詞性 19、時態語態 14、介系詞 10、連接詞 13、代名詞 9、單字 19、選句 8。
- 正確答案的位置：第 1 回 A12 B12 C11 D11，第 2 回 A11 B11 C12 D12，沒有連續四題相同。
- 19 題單字題的答案都是站內的字，但其中 6 題（clarify、proposal、serve、achieve、limited、cover）只有單字庫的資料，沒有單字卡。

## 盲測

每題都由兩個獨立測試者（AI）作答，他們只看得到題目，看不到答案。每次重測都換新的測試者。

| 次數 | 題數 | 兩人答對 | 之後改寫 |
|---|---|---|---|
| 第一次 | 92 | 184／184 | 14 題（多數是錯誤選項太容易排除，沒有明顯的第二個答案） |
| 第二次 | 14 | 28／28 | 1 篇短文（兩處英文可以更自然） |
| 第三次 | 4（那一篇） | 8／8 | 0 題 |

第三次兩個測試者都說那一篇對 750～850 分的人偏簡單。沒有用真人測過難度，所以「750～850 分」是出題目標，不是測量結果。

## 替你做的決定

- 「模擬題」放在練習頁，不加進上方選單，因為手機已經放滿 6 個。
- 一回計時 20 分鐘，可以選不計時。時間到自動交卷，沒作答的算錯。
- 離開頁面、切到別的分頁時不計時，回來接著算。
- 做完一回要交卷才對答案；練單一題型和重做錯題，選完馬上看解說。
- 單一題型除了 7 個考點，還可以練 Part 6 整篇。
- 錯題會一直留著，重做答對才移出。
- 模擬題不影響複習、常錯字、快篩評分，也不算「這週背了幾天」。
- 每題下方列出這題的站內單字，最多 8 個，太基本的字不列。有 3 題的選項都是 other、which 這類字，所以沒有列。

## 測試

- `test_app.mjs` 新增 9 項，共 140 項；`test_offline.mjs` 新增 2 項，共 33 項。原有測試都沒有放寬。
- 從 b8850a3 升級：背到一半的進度、600 字的評分、標記、考試日期、答對率都完全不變，也沒有重新下載字典。
- 備份：沒做過模擬題就不會寫進備份；舊備份可以匯入；舊版網頁也能匯入新備份。
- 離線做完一回、關掉重開接著做、重做錯題、看單字卡、匯出匯入都正常；92 題在 320 和 375 px 都沒有跑版。
- `test_offline.mjs` 整套跑了 3 次：第 1 次 2 項失敗、第 2 次 1 項失敗、第 3 次 33 項全過。三項失敗每次都不同，都是等待時間或捲動速度的檢查；前兩項單獨重跑 3 次都通過。改動前的版本（b8850a3）跑 2 次也有 1 次偶爾失敗，所以判斷是電腦忙的時候才會發生，還沒有修。

# 修正音標、多益第 402～601 名

分支 `toeic-402-601`，從 main 的 5ab23f3 開始。已合併到 main（b8850a3）並推送，線上檢查通過。

- [x] 1. 修正美式音標
- [x] 2. 多益 200 字：單字卡和 400 題克漏字
- [x] 3. 接上快篩、每日一輪、考試倒數、單字庫、離線存檔
- [x] 4. 測試

## 音標

- 單字庫有 321 個字的音標改變，大多是把重音的 /ə/ 改成 /ʌ/，例如 mud /ˈmʌd/、pickup /ˈpɪˌkʌp/。中文和詞性都沒動。
- 規則寫在 `tools/build_lists.py`，少數例外寫在 `fix.json`。`build_lists.py check` 現在遇到重音的 /ə/ 就不通過（`the` 例外）。
- 抽 50 字核對，都正確。
- 沒有重音符號的 /ə/ 都沒動，所以 un- 開頭的字（例如 unload /ənˈloʊd/）維持原樣。
- `dict/` 的 124,551 筆音標裡，還有 5,377 筆是同樣的舊寫法，「查單字」仍會看到。這次沒有改，因為改了以後，下載過整本字典的人要重新下載。

## 盲測

每題都由兩個獨立測試者作答，他們只看得到題目，看不到答案。

| 次數 | 題數 | 兩人答對 | 之後改寫 |
|---|---|---|---|
| 第一次 | 400 | 800／800 | 43 題（可能有第二個答案，或英文不自然） |
| 第二次 | 43 | 86／86 | 4 題（輕微疑慮） |
| 第三次 | 4 | 8／8 | 0 題 |

第三次之後只剩兩個輕微的英文語感意見，沒有第二個答案，也沒有詞性不合。

## 替你做的決定

- 第 402～601 名剛好 200 個字，都收進來。`advisor`（第 179 名）繼續跳過。
- `statistics` 和每日一輪已有的 `statistic` 當成不同的字，照官方保留。
- 字表檔 `tsl_top400.csv` 改名 `tsl_top600.csv`。
- 單字本補例句時，保留單字庫的音標，不換成字典的舊寫法。以前就收藏的字，存下來的舊音標不會改。
- 在單字庫標過「會」的新單字，快篩仍然要自己評分，標記不會變成星數。
- 優先確保只有一個答案，所以有些錯誤選項比較容易排除。

## 「升級：考試倒數之前」為什麼偶爾按不到 examDrop

今日頁要等單字檔載入後，才會畫出考試倒數和「刪除」按鈕。測試重新整理後只等 50 毫秒就按，電腦忙的時候按鈕還沒出現。改成等按鈕出現再按，檢查內容沒有變。讓單字檔晚 0.6 秒載入時，舊寫法 2 次都失敗，新寫法 2 次都通過。

## 測試結果

- `build_sw.mjs check`：版本 46 是最新的。`check_round.py`：121 個檔案都通過。`check_story.py`：24 篇、240 個答案都通過。`build_lists.py check`：6,685 字，其中 2,409 個有單字卡，通過。
- `test_app.mjs`：131 項都通過，新增 1 項：從 0b67537 升級後，進度、評分、標記和備份都不變。
- `test_offline.mjs`：31 項都通過，新增 2 項：從 0b67537 升級後離線使用，以及 200 張單字卡、400 題作答前後在 320 和 375 px 的寬度。單獨執行。
- 改了舊測試裡隨字數改變的數字（400 個字改成 600、20 輪改成 30 輪等），內建單字的例外名單多了 mandatory、vendor、considerably、comply。模擬舊版的測試改用舊版的 `near.json`，評分也只放舊版有的字。
- 沒有測到：真的手機和 Safari。

---

# 單字庫、考試倒數先建議多益快篩

分支 `word-browse`，從 main 的 165b9d2 開始。已經合併到 main（0b67537）。

- [x] 1. 字表：高中 1～6 級、NGSL、TSL
- [x] 2. 單字庫畫面和標記
- [x] 3. 考試倒數先建議多益快篩
- [x] 4. 測試

## 字數

| 字表 | 字數 |
|---|---|
| 高中 1 級 | 1,024 |
| 高中 2 級 | 1,034 |
| 高中 3 級 | 1,014 |
| 高中 4 級 | 1,022 |
| 高中 5 級 | 1,007 |
| 高中 6 級 | 1,024 |
| NGSL | 2,809 |
| TSL | 1,250 |
| 去掉重複後 | 6,685（2,209 個有完整單字卡） |

官方每級是 1,002 條，一條可能寫了好幾個字（例如 actor/actress），拆開後會比較多。

## 抽查結果

每張字表抽 50 字，核對中文、詞性和音標，有一項錯就算錯。每次修正後換一批字再抽。

| 字表 | 第一次 | 第二次 | 第三次 |
|---|---|---|---|
| 高中 1 級 | 4% | 0% | 2% |
| 高中 2 級 | 10% | 2% | 4% |
| 高中 3 級 | 8% | 2% | 0% |
| 高中 4 級 | 4% | 2% | 0% |
| 高中 5 級 | 8% | 0% | 4% |
| 高中 6 級 | 10% | 4% | 0% |
| NGSL | 6% | 2% | 0% |
| TSL | 12% | 2% | 0% |

第一次之後，把沒有單字卡的 4,476 個字全部逐字看過並修正。第三次找到的錯都是音標，也修正了。沒抽到的字裡可能還有少數音標錯誤。

## 替你做的決定

字表：

- 同一個高中單字出現在兩級時，算在較低的那一級。
- 只是寫法不同的合成一個字，清單上寫「也寫成」；actor 和 actress 這種算兩個字。
- 大考中心附錄（國名、數字、月份等）沒有收。
- 中文、詞性和音標優先用單字卡的，其次用現有字典，再人工修正。
- 三份字表的授權不同，所以分開存檔。清單檔共約 630 KB，不用下載字典。

畫面：

- 可以同時選好幾張字表。搜尋會找整個單字庫，不受選的範圍限制，結果會列出字在哪些字表。
- 標記後，那個字留在原位，不會馬上從清單消失，免得按錯下一個字。重新選範圍後才更新。
- 再按一次同一個標記就取消。
- 只看中文時，還沒點開就不顯示發音按鈕，免得先聽到答案。
- 選的範圍和顯示方式會記住，但不放進備份。
- 導覽列多了「單字庫」，320 px 的手機把字縮成 13 px 才放得下。

標記和單字本：

- 標「不會」時加進單字本；原本就收藏的字不會動。
- 改成「會」或取消時，因為標記才加進去、也還沒整理過的字會移出單字本，可以按「復原」。已經標成待複習或已熟記的會留著。
- 有單字卡的字加進單字本後會補上例句。沒有的要翻到背面才查字典，免得標幾個字就下載很多字典檔；離線又沒存那個字母時，只有中文、詞性和音標。
- 匯入備份時，同一個字保留最近標記的。

考試倒數：

- 還有多益單字沒評分時，不管背不背得完，都先建議做快篩。考前 7 天只建議複習，不建議快篩。

## 「下載：到一半斷線」為什麼偶爾失敗

這項測試會刪掉一部分存好的檔案，並讓單字檔連不上，確認畫面顯示「準備中」。但瀏覽器自己的快取裡還有同樣的檔案，所以不用網路就補回來了：實際看到伺服器收到 0 個請求，檔案已經補滿 144 / 144。「準備中」只出現很短的時間，電腦慢一點就看不到。網站本身沒有問題。

改成連瀏覽器的快取一起清掉，並檢查得更嚴：伺服器真的收到請求，而且斷線的 2 秒內一直顯示「準備中」、檔案數不足。另外，離線重新開啟後改成等今日頁載入完再比對。改完後連續跑 12 次都通過。改之前跑 12 次也沒有重現失敗，所以原因是從上面的數字推斷的。

## 測試結果

- `build_sw.mjs check`：版本 44 是最新的。`check_round.py`：111 個檔案都通過。`check_story.py`：24 篇、240 個答案都通過。`build_lists.py check`：通過。
- `test_app.mjs`：130 項都通過，新增 10 項。
- `test_offline.mjs`：29 項都通過，新增 2 項：從 165b9d2 升級後離線使用單字庫，以及 6,685 個字的清單捲動。單獨執行。
- 6,685 個字全部列出時，同時只畫附近約 80 個字。電腦上一格約 7～9 毫秒，捲動時沒有空白。把處理器放慢 4 倍、每格捲 150 px 時，一格約 8 毫秒，95% 在 75 毫秒內。
- 改了兩項舊測試要比對的內容：導覽列從 5 個連結變成 6 個；考試倒數的建議多了快篩。
- 沒有測到：真的手機和 Safari。

---

# 考試倒數、5 分鐘模式、故事答錯回到複習、下載整本字典

分支 `study-plan`，從 main 的 af158bb 開始。已經合併到 main（165b9d2）並推送。

- [x] 1. 考試倒數
- [x] 2. 5 分鐘模式
- [x] 3. 故事答錯回到複習
- [x] 4. 下載整本字典
- [x] 5. 測試

## 考前字數的算法

從今天的複習紀錄開始，一天一天算到考試前一天，規則和實際使用相同：每天最多複習 30 字，到期的字全部複習完才開新的一輪，一天最多一輪，考前 7 天不開。背到一半的那輪算今天背完。

- 速度看最近 28 天：平均幾天背一次、幾天開一輪、新單字第一次作答的答錯率。
- 從第一筆紀錄算起不到 7 天，用預設值：每天都背、一天一輪、答錯 20%。畫面會說明。
- 答錯用累積的方式分配，不用亂數，所以同樣的紀錄每次結果相同。

全新的使用者用預設值：考前 30 天約 180 字，60 天約 300 字，90 天約 420 字，180 天約 780 字。

## 替你做的決定

考試倒數：

- 只填名稱、沒填日期也能存，不顯示倒數。兩個都清空再儲存，等於刪除。只能設定一個考試。
- 考試當天不算可以背的日子，建議只複習到期的字。
- 還沒評分的多益單字不算進「還沒背的字」，畫面會列出有幾個，並請使用者先評分。
- 複習的答錯率沒有紀錄，所以用新單字的答錯率代替。
- 匯入備份時，這台裝置已經有設定就保留這裡的。

5 分鐘模式：

- 複習字一樣受每天 30 字的上限。常錯字先出今天還沒練過的，再依錯誤次數。
- 常錯字有克漏字就考克漏字（兩題隨機），沒有的考拼字。同一次不會重複考同一個字。
- 切換到其他頁面，時間照樣走。字都練完就提早結束。
- 「這週」是週一到週日。每日一輪、複習和 5 分鐘練習有作答才算，只看單字卡、練習、遊戲和故事不算。
- 新增 `vocab.days` 記下背的日期，因為複習紀錄只留最後一次的日期。升級前的日子從舊紀錄推算，可能少算只有複習的那幾天。

故事答錯：

- 今天已經到期的字，今天照樣複習，但階段也回到第一階段。
- 「一天最多一次」指的是複習日期。常錯字的錯誤次數照原本的規則累計。
- 不佔今天 30 字的複習額度。全部複習完的字答錯，也會重新開始複習。
- 正在背、還沒背完的那一輪，算還沒背過。

下載整本字典：

- 顯示的 38 MB 是存在裝置上的大小；網站會壓縮後傳輸，實際流量比較小。
- 一個字母一檔，斷線後從沒下載完的那個字母重新下載，前面的不重抓。連上網路會自己繼續；自己按暫停的不會。
- 開始前先檢查空間，並多留 20 MB 給網站以後更新。寫到一半空間不足時，刪掉這次下載的，原本查過的字母留著。
- 刪除會刪掉所有存好的字母，包括查過才存的，要再按一次確認。

## 測試結果

- `build_sw.mjs check`：版本 41 是最新的。`check_round.py`：111 個檔案都通過。`check_story.py`：24 篇、240 個答案都通過。
- `test_app.mjs`：120 項都通過，新增 16 項。沒有放寬原有的測試。
- `test_offline.mjs`：27 項都通過，新增 3 項：下載字典的完整流程、空間不足和暫停，以及從 af158bb 升級後離線使用三個新功能。
- 估計和實際模擬比較 60 天：全部答對時，輪數和每天的積壓完全相同；答錯 20% 時，和三組模擬的平均相差 12% 以內。
- 每天看故事答錯 3 個背過的字，60 天模擬最多積壓 36 字，不會一直增加；但新的一輪會從 16～17 輪減少到 12 輪。
- `test_offline.mjs` 要單獨執行。和其他測試同時跑時，電腦太忙會逾時。
- 沒有測到：真的手機、Safari、真的把裝置空間用完（用模擬的錯誤測試）。

## 還沒解決

合併 `story-audio` 前，「拼字的輸入框不會被手機鍵盤擋住」在 `resize` 模式（舊版 Android）連續失敗 4 次，之後重跑都通過，也沒有再重現，所以找不到原因。可能是電腦太忙、測試只等 150 毫秒，但沒有證實。建議用舊版 Android 手機實際試一次拼字。

---

# 填空劇情：朗讀和聽力難度

分支 `story-audio`，從 main 的 3a206c8 開始。

- [x] 1. 朗讀：播放、停止、語速，空格停頓
- [x] 2. 聽力難度，成績分開記
- [x] 3. 檢查 24 篇的朗讀文字和發音
- [x] 4. 測試

## 替你做的決定

- 語速和腔調沿用原本的設定（`vocab.voice`），和其他頁面共用。播放中改設定，會從那一段的開頭重唸。
- 語速按鈕原本就壞了：它和快篩的評分用了同一個名字，按了沒有作用。已經修正，其他頁面的語速按鈕也恢復正常。
- 作答前唸到空格停頓 1.2 秒，慢速 1.8 秒，畫面同時顯示「空格」。
- 連按「播放」是從頭重唸。作答、換段、離開、換頁、切換分頁和重新整理都會停止。
- 一句超過 160 個字元（慢速 100 個）時，在逗號切開，沒有逗號才在空白切。
- 空格前的 a、an：簡單和聽力照唸，因為內建故事的四個選項都能接；單字庫、拼字和自己的故事不唸，免得洩漏答案的開頭。
- 聽力換段和看結局時自動播放；錯誤分支要自己按播放。其他三種難度不自動播放。
- 聽力作答後中文直接展開。標題裡的答案先遮住，中文標題看完才顯示，和單字庫、拼字相同。
- 結局列出看過文字的是第幾格。錯誤分支和結局看文字不算。因為沒有聲音而看文字也算，但不影響對錯和成績。
- 選好的腔調沒有安裝時，用其他英文語音；完全沒有英文語音時不會用中文語音硬唸，改請使用者看文字。
- 優先用裝置內建的語音，離線才有聲音。網路語音沒有回應或失敗時，從那一句改用內建的；再按一次腔調會重試網路語音。
- 有些瀏覽器失敗時沒有任何通知，所以 8 秒沒有開始（網路語音 5 秒），或唸得比預期久很多，就當作失敗。
- 含有聽力進度，或上次選的是聽力的新備份，不能匯入還沒更新的舊版網頁；舊備份匯入新版沒有問題。

## 替代拼法

用這台電腦的 Windows 美式語音（Zira、David）把 24 篇全部合成一次，取出每個字的音素，和字典音標比對。數字、時間、日期都正確，例如 9:40、1,900、1950、May 5、Goldfish77。下面的字會唸錯，加上替代拼法後重新合成確認過。只影響朗讀，畫面不變。

| 原文 | 改唸 | 原因 |
|---|---|---|
| Dr. / Mr. / Mrs. / Ms. | Doctor / Mister / Missis / Miz | 去掉句點，不會被當成句尾 |
| résumé | rezza-may | 會唸成動詞 resume |
| Ito | Eetoe | 會唸成 I、T、O 三個字母 |
| read（過去式，例如 Wendel read the date） | red | 會唸成現在式 |
| read（第 10 篇第 8 段，skim the story and read） | reed | 在空格斷開後，David 會唸成過去式 |
| used（使用） | yewsed | 會唸成 used to 的音 |
| use（Use short sentences、people use） | yews | 會唸成名詞的音 |
| compact（very compact） | kompact | 會唸成名詞的音 |

## 測試結果

- `check_round.py`：111 個檔案都通過。
- `check_story.py`：24 篇、240 個答案都通過。
- `test_app.mjs`：104 項都通過，新增 7 項，包括從 3a206c8 升級、舊備份匯入，以及 24 篇送去朗讀的文字（沒有方括號，作答前不含答案）。
- `test_offline.mjs`：24 項都通過，新增 3 項：連按、換段、失敗、沒有語音和重新整理；離線用聽力看完 24 篇，375 px 沒有跑版；從 3a206c8 看到一半時升級。這三項用假的語音，才能重現失敗。
- 另外用 Chrome 和 Windows 的真語音手動試過：整段唸完、連按 6 次、停止、重新整理，以及英式網路語音連不上時改用內建語音。只確認了播放的事件和音素，沒有用耳朵聽。
- 沒有測到：英式語音的發音（這台電腦沒有裝英式語音）、真的手機、Safari、真正的 GitHub Pages。

---

# 填空劇情三種難度

分支 `story-hard`，從 main 的 f843aa2 開始。

- [x] 1. 三種難度：簡單、單字庫、拼字
- [x] 2. 紀錄分開記，備份和升級
- [x] 3. 盲測單字庫，改寫 33 句
- [x] 4. 測試
- [x] 5. 合併到 main

## 替你做的決定

- 改句子時不動答案和選項的單字，看到一半的故事升級後不會斷掉。
- 單字庫顯示填進空格的樣子（例如 frustrated），句首的大寫改成小寫，整篇的順序固定。
- 「已使用」是已經填好的格子的答案。選錯的字還沒用掉，後面仍可以選。
- 單字庫選錯時，只說那個字要填在後面的空格，不先透露它的中文。
- 拼字打成原形時提示再試一次，不算錯。打成其他變化形或拼錯算答錯。按「不會，看答案」也算答錯。é 可以打成 e。
- 英文標題裡有還沒作答的答案時先遮住（第 1 篇 briefcase、第 4 篇 ferry）。中文標題在單字庫和拼字要看完才顯示，但故事清單照樣有中文標題。
- 作答前仍可以點內文的其他英文單字查中文。
- 每篇同時只保留一個進行中的進度。重新開始用目前選的難度，看完後重玩用同一種難度。
- 好結局的門檻三種難度相同。
- 拼字在手機上不會自動跳出鍵盤，用滑鼠的裝置會自動把游標放進輸入框。數字鍵選答案只用在簡單。

## 盲測

每題由兩個沒看過答案的子代理作答，一個和我同模型，一個較小的模型。他們先從 10 個字裡選，再逐一判斷其他 9 個字說不說得通（強、中、弱）。只要有一人說「中」以上就改寫，再換新的子代理重測整篇。改過的格子也重測四選一。

| 回合 | 單字庫 | 有第二答案的格 | 改過的格重測四選一 |
|---|---|--:|---|
| 1 | 24 篇、240 格 | 28 | － |
| 2 | 改過的 15 篇、150 格 | 6 | 28 格，都只有一個合理答案 |
| 3 | 6、10、11、20、21、22，60 格 | 5 | 6 格，都只有一個合理答案 |
| 4 | 20、21、22，30 格 | 0 | 5 格，都只有一個合理答案 |

四輪共單字庫 960 次作答、四選一 78 次，沒有一次和答案不符。第 4 輪結束時，每一格都沒有「中」以上的第二答案，只剩一些「弱」的（文法通、意思明顯較差）。

之後 10-1、20-1、22-4 換成你寫的句子，再測這 3 格和 20-9。四選一都只有一個合理答案。單字庫裡 22-4 和 20-9 通過，另外兩格留下已接受的第二答案：

| 篇-格 | 答案 | 說得通的第二答案 | 為什麼說得通 |
|---|---|---|---|
| 10-1 | newsletter | bulletin（中） | school bulletin 也可以是定期發送的校園刊物 |
| 20-1 | mechanic | technician（中） | car technician 是真的職稱，也會修車 |

- 小改了三次，每次都還有人判「中」，所以句子維持你的原文。
- 你決定接受，不再盲測。兩格的第二答案都不到「強」，八次作答也沒有人選錯。通過盲測的舊句子，一句拆解了 newsletter，一句提早露出 20-9 的答案 technician。
- 在單字庫選 bulletin 或 technician 會算答錯。簡單和拼字不受影響。
- 換句子後第 20、22 篇超過 350 字，所以刪了這兩篇結局裡的幾個字，劇情不變。

改寫的 33 句：

| 篇-格 | 原本 | 改成 |
|---|---|---|
| 2-7 | All papers had to arrive by Friday. It was already Thursday night, and Leo did not want to miss the [deadline]. | The newspaper took papers only until Friday at noon. It was already Thursday night, and Leo had to hurry to meet the [deadline]. |
| 2-9 | On Friday morning, he carried his envelope to the newspaper. "Yours is the last [submission]," said the woman at the desk. "Forty students have already sent us their papers." | On Friday morning, he carried his envelope to the newspaper. The woman at the desk looked inside. "One résumé, one letter, one test score," she said. "Your [submission] is complete. We already have forty others." |
| 5-2 | At ten o'clock, a man in a long coat came in. "I have a [reservation] for tonight," he said. "I called this afternoon. The name is Cole." | At ten o'clock, a man in a long coat came in. "I made a [reservation] this afternoon," he said. "You're keeping a room for me. I'm Cole." |
| 6-2 | Each new student got a small [booklet]. It had twenty pages, with a map and the bus times inside. | Each new student got a [booklet] of twenty pages, with a map and the bus times, but no names or phone numbers. |
| 6-4 | Ana wanted to learn painting, but that class was full. Only the [fitness] class had space: running, jumping, and lifting heavy things at six in the morning. | Ana wanted to learn painting, but that class was full. Only a class in [fitness] had space: running, jumping, and lifting heavy things at six in the morning. |
| 6-6 | Nobody told her where the class was, so she opened the school [directory], a long list of teachers, classrooms, and phone numbers. | Her little book did not say where the class was, so she opened the school [directory]. It listed every teacher's name, room, and phone number. |
| 7-3 | Mr. Ito, the [architect], drew plans for every new room and showed them to the workers. | Mr. Ito, the [architect], only drew the plans for the new rooms. Other people would build them. |
| 7-5 | Rosa put a sign by the front door: "We are sorry for the [inconvenience]. It will be noisy here, and there is no hot water." | Rosa put a sign by the front door: "If the work causes you any [inconvenience], we are sorry. It will be noisy here, and there is no hot water." |
| 7-7 | Bo read the plans carefully. "The [specification] says that each wall is 10 centimeters thick," he said. "But this wall is 90!" | Bo read the plans. "Here is the [specification] for the walls," he said. "It says 10 centimeters thick. But this wall is 90!" |
| 7-9 | Behind the wall stood the old bank's safe! Nobody could open it. All work stopped, and the [installation] of the new lights had to wait. | Behind the wall stood the old bank's safe! Nobody could open it. All work stopped. The new lights were still in the store, and their [installation] had to wait. |
| 10-1 | Every Friday, Kay and her friends sent out a school [newsletter]: four pages of campus news, photos, and jokes. | Every Friday, Kay and her friends sent out a school [newsletter]. It read like a friendly letter, with four pages of campus news, photos, and jokes. |
| 10-4 | One day, a student named Ravi brought Kay a story. "The school cafeteria throws away good food every night," he said. Kay wanted to [publish] it so that everyone could read it. | One day, a student named Ravi brought Kay a story. "The school cafeteria throws away good food every night," he said. Kay wanted to [publish] it on page one next Friday, in front of nine hundred readers. |
| 11-6 | She also sent Dr. Chen an [itinerary] with his flight times, his hotel, and the plan for each day. | She also planned Dr. Chen's [itinerary]: fly in on May 4, sleep at the Park Hotel, speak on May 5 at ten. |
| 13-3 | In the morning, she called Mr. Bond, the owner of the building. "There is a [vacancy] above you," he said. "Nobody has lived in that apartment since May." | In the morning, she called Mr. Bond, the owner of the building. "But there is a [vacancy] above you," he said. "I'm looking for someone to rent that apartment. Nobody has lived there since May." |
| 15-7 | Eva, the new [trainee], had been there only two weeks and was still learning the job. But her note was the best: "Let us help you!" | Eva's name card said "[trainee]." After two weeks, she was still learning the job. But her note was the best: "Let us help you!" |
| 15-10 | Hugo opened the envelope with his December [paycheck] and read the number twice. It was more than he had ever earned in one month. | Hugo opened the envelope with his December [paycheck]. With the bonus, it was more than he had ever earned in one month. He read the number twice. |
| 16-8 | "It looks so [casual]," said Bree, "like something to wear at home on Sunday." "Good," said Otto. "Then no thief will want it." | "It looks too [casual] for a party," said Bree, "like something to wear at home." "Good," said Otto. "Then no thief will want it." |
| 17-1 | Sam had a night job in a big [warehouse] near the sea. Thousands of boxes waited there for trucks or ships. | Sam had a night job in a [warehouse] near the sea. Thousands of boxes waited on its shelves for trucks or ships. |
| 17-7 | "Did you lose a box with an engine?" Rose asked. "Oh, no!" said the man. "That was part of another [shipment]. It should be on a train to Green Hill Hospital now." | "Did you lose a box with an engine?" Rose asked. "Oh, no!" said the man. "We made another [shipment] today to Green Hill Hospital. It should be on the train!" |
| 19-7 | They could not agree. "Think about our most [loyal] customers," Lena said. "They have come to us every day for twenty years. They will leave if we change it." | They could not agree. "Think about our most [loyal] customers," Lena said. "They don't spend much, but they have come every day for twenty years. They will leave if we change it." |
| 20-1 | Tilly was a [mechanic] in a town of machines. She fixed cars, clocks, and even flying bicycles in her small garage. | Tilly was a car [mechanic] in a town of machines. She had no special training, but in her small garage, she could fix any car or flying bicycle. |
| 20-2 | One night, she heard a noise outside, at the town's [disposal] yard, where people threw away old and broken things. | One night, she heard a noise at the [disposal] yard. People threw things away there, and nothing was used again. |
| 20-3 | There sat a small tin man with one arm. "Please don't throw me away," he said. "[Recycle] me! Turn me into something new, like a cup or a lamp." | There sat a small tin man with one arm. "Please don't throw me away," he said. "[Recycle] me! Melt me and make a cup or a lamp." |
| 20-9 | The mayor's [technician], a man with special training in big machines, came to the garage. "The town's light machine has stopped," he said. "I can't fix it." | The mayor's [technician] came to Tilly's garage. "I'm no mechanic," he said. "I only run the town's light machine. It has stopped, and I can't fix it." |
| 21-3 | Wren opened the computer. Every [transaction] was there: each time the company bought or sold something, there was a new line. | Wren opened the computer and saw a list. Each line was one [transaction]. It had happened between Pine Toys and another company: one bought, and the other sold. |
| 21-6 | Then she saw the [cumulative] total for the year. Month after month, the wrong amounts had been added together: 48,000 dollars were missing! | The year's total was [cumulative]: each month was added to the months before it. The wrong amounts had grown: 48,000 dollars were missing! |
| 21-10 | The files showed everything. Each month, there was a [deduction] of fifty dollars from every worker's pay "for coffee." But the coffee was free! | The files showed everything. Each month, every worker's pay was smaller because of a [deduction]: minus fifty dollars "for coffee." But the coffee was free! |
| 22-4 | On the big day, a man with a deep voice called out the names. He was the [announcer]. "Next, from Room 12, Lin Wu!" he said. | On the big day, a man with a deep voice sat by the stage. He was not giving a talk. He was the [announcer], and he called out each name. "Next, Lin Wu!" he said. |
| 22-5 | Lin walked to the [microphone] and said hello. Her voice came out loud and clear, even in the last row. | Lin spoke into the [microphone] and said hello. Her voice came out loud and clear, even in the last row. |
| 22-7 | Then a phone rang and [interrupted] her in the middle of a sentence. She stopped, and she forgot what came next. | Then a loud phone [interrupted] her talk in the middle of a sentence. She stopped, and she forgot what came next. |
| 22-8 | She was [frustrated]. She had worked so hard, but everything was going wrong. She wanted to run off the stage. | She felt [frustrated]. She had worked so hard, but everything was going wrong. She wanted to run off the stage. |
| 22-10 | Everyone stood up. "[Congratulations]!" said her teacher, and she shook Lin's hand. "You were great up there!" | Everyone stood up. "[Congratulations] on a great talk!" said her teacher, and she shook Lin's hand. "You were wonderful!" |
| 24-2 | The work was [worldwide]. In one night, he went to Brazil, Kenya, Japan, and forty other countries. | His work was [worldwide], and no country was left out. In one night, he went to Brazil, Kenya, Japan, and forty other countries. |

## 測試結果

改完故事和版本號之後，四個檢查同時完整跑一次；合併到 main 後、推送前再跑一次，結果相同：

- `check_round.py`：111 個檔案都通過。
- `check_story.py`：24 篇、240 個答案都通過。
- `test_app.mjs`：97 項都通過，新增 6 項，包括從 f843aa2 升級後故事進度、評分、每日一輪和複習都不變。
- `test_offline.mjs`：21 項都通過，新增 3 項：離線用單字庫和拼字看完 24 篇（375 px 沒有跑版）、手機鍵盤不擋輸入框、從 f843aa2 看到一半時升級。
- 新的離線升級測試寫好後，第一次和其他測試一起跑時逾時一次。原因和下一節記的相同：測試問舊版 Service Worker 問得太密。改成每秒問一次，期限和檢查內容沒有變；之後完整跑一次通過。
- 手機鍵盤是在電腦瀏覽器裡縮小畫面模擬的。沒有測到：真的手機和鍵盤、Safari、真正的 GitHub Pages。

---

# 填空劇情

分支 `story-mode`，從 main 的 a994bb2 開始。

- [x] 1. 故事格式和 `tools/check_story.py`
- [x] 2. 遊玩畫面、`vocab.story`、備份
- [x] 3. 用自己的單字做故事
- [x] 4. 24 篇故事，240 個多益單字
- [x] 5. 盲測和修正
- [x] 6. 測試

## 替你做的決定

- 每篇 10 段，每段一格。不管走哪條路線（三段分支、哪種結局），英文都在 250～350 字。
- 答對 7 題以上是好結局；自己的故事是答對七成以上。
- 關鍵選擇填錯時，內文照樣顯示正確答案，再接一小段「一時弄錯」的劇情，然後回到主線。所以選哪個錯誤選項，多出來的劇情都一樣。
- 作答前不顯示中文和解說，答完後中文預設收起來。
- 答錯加入常錯字。答對時和其他練習相同，算常錯字「答對的一天」。不計入克漏字答對率。
- 自己的故事段數等於單字數（5～10），最多存 100 篇。
- 離線時字典沒有存的字，改用多益單字檔的中文。
- 優先確保只有一個合理答案，所以有些錯誤選項比較容易排除。
- 先平行寫好全部故事再逐批盲測，最後才一批 4 篇 commit，沒有照「上一批 commit 後才寫下一批」的順序。

## 盲測

每題由兩個沒看過答案的子代理作答，一個和我同模型，一個較小的模型。先看題目作答，再看完整劇情和分支。改過的故事換新的子代理重測，所以同一篇會出現好幾次。

| 回合 | 篇 | 題數 | 說得通的其他答案 | 處理 |
|---|---|--:|---|---|
| b1 | 1～4 | 40 | 無 | 修改分支和結局矛盾 |
| b2 | 1～8 | 80 | 1 個偏弱到中 | 修改第 5、7、8 篇的時間和動機 |
| b3 | 1、3～8 | 70 | 無 | 修改 1、3、5～8 |
| b4 | 9～12 | 40 | 1 個中 | 分支不再推翻前一段，修改 9～12 |
| b5、b6 | 1、3、5～16 | 140 | 無 | 修改 1、3、5、6、9、11～16 |
| b7～b9 | 1、3、5、6、9、11～24 | 190 | 無 | 修改 1、5、6、9、11～24 |
| c1～c3 | 除了 4、7、8、10 | 200 | 無 | 修改 2、15、16、17、22、24 |
| d1 | 2、15、16、17、22、24 | 60 | 無 | 修改 17、22 |
| e1 | 17、22 | 20 | 無 | 沒有中等以上的問題 |

共 840 題、1680 次作答，1 次和答案不符：b4 第 12 篇第 5 格寫了 nightly，該測試者自己說全部答對，後來四次都答對。

盲測後的修改幾乎都是劇情：

- 分支推翻前一段剛說的事，例如第 10 篇說數字下面有紅線，分支卻說線畫錯地方。
- 結局和前文矛盾，例如第 2 篇只收三年級學生，壞結局卻請他明年再來。
- 時間和人物位置，例如第 5 篇小偷早上就離開，晚上還在車站。
- 東西突然出現，例如第 8 篇的辣椒、第 21 篇的警察。

重測之後沒有再重測的小改動：第 5、8 篇的中文解說，以及第 17 篇刪掉幾個英文字（字數超過上限）。

## 測試結果

- `check_round.py`：111 個檔案都通過。
- `check_story.py`：24 篇、240 個答案都通過。故意弄壞 16 種情況，都抓得到。
- `test_app.mjs`：91 項都通過，新增 10 項。
- `test_offline.mjs`：18 項都通過，連續完整跑兩次。新增 3 項：從 a994bb2 背到一半時升級、離線看完全部內建故事、貼上錯誤 JSON 和含有 HTML 的內容。後兩項在 375 px 檢查沒有跑版。
- 離線測試時發現貼上的故事有很長的字串會把畫面撐寬，已修正。
- `test_offline.mjs` 原本偶爾會卡在「換成新版」，改動前就有。原因是測試每 50 毫秒問舊版 Service Worker 一次版本，讓它一直忙，瀏覽器就不換手。改成每秒問一次，期限和檢查內容都沒有變。同時跑 6 個時，改之前 18 次卡住 3 次，改之後 18 次都通過。
- 沒有測到：真的手機、Safari、真正的 GitHub Pages，也沒有把 prompt 實際貼給 Claude 試過。

---

# 多益單字增加到 400 個

分支 `toeic-201-400`，從 main 的 b3e9477 開始。

- [x] 1. 單字表：TSL 官方第 202～401 名
- [x] 2. `toeic/011.json`～`020.json`，每個字兩題
- [x] 3. 盲測和修正
- [x] 4. 接到網站
- [x] 5. 測試

## 替你做的決定

### 1. 單字表

- 前 200 個字跳過第 179 名 `advisor`，已經用掉第 201 名 `cleaner`，所以這次取第 202～401 名，湊滿 200 個。第 401 名是 `accustom`。
- 新的 200 個字和 NGSL 1001～2809 沒有重複，也沒有找到只差拼法的字，所以沒有跳過任何字。
- `tsl_top200.csv` 改名 `tsl_top400.csv`，檢查程式、README 一起改。
- 照官方寫法保留 `headquarter`、`pant`、`congratulation`、`sightsee`、`accustom` 等字，卡片說明實際常用的形式，例如 headquarters、pants。
- `check_round.py` 讀官方表時改成一行一個字，因為 `ice cream` 中間有空格；檢查項目沒有減少。

### 2. 題目

- 優先確保只有一個合理答案，所以有些錯誤選項比較容易排除。

### 3. 網站

- 選字規則、每天一輪和複習上限都沒有改。
- `promptly`、`economical`、`reimburse` 原本就是內建單字，處理方式和之前的 4 個字相同。
- Windows 美式語音把 `coordinate` 唸成名詞，在 `SAY` 加上替代拼法。這是比對音素得到的，沒有用耳朵聽過；英式語音沒有檢查。
- `dict/near.json` 從 2898 組增加到 3288 組，原本的都還在。使用者第一次更新會多下載約 300 KB。

## 測試結果

- `check_round.py`：111 個檔案都通過。
- `test_app.mjs`：81 項都通過，新增 2 項：從 b3e9477 升級（單字卡、克漏字、背完三種狀態，加上新舊備份互通）、背完前 200 字後接著評新單字。
- `test_offline.mjs`：15 項都通過，新增 1 項：從 b3e9477 背到一半時升級，關掉伺服器後評新單字、背完一輪。
- 原有測試裡的總數、頁數、輪數從 200 字改成 400 字，沒有放寬檢查。
- Chrome 375 px：20 頁快篩、200 張新單字卡和 400 題新題目（作答前後）都量過，沒有超出畫面。
- 沒有測到：真的手機、Safari、真正的 GitHub Pages。

---

# 多益單字接到網站

分支 `toeic-course`，從 toeic-words 的 463984e 開始，合併 main 的 abe1bbe。

- [x] 1. 修 3 題（luggage、eligible、weekday）
- [x] 2. 快篩：1～5 顆星的熟悉度
- [x] 3. 多益的每日一輪
- [x] 4. 離線
- [x] 收尾：完整測試、實際操作、README

## 替你做的決定

### 1. 修 3 題

- 照指定的字替換，並改寫選項的詞性、中文和解析。兩個沒看過答案的子代理都答對 3 題，沒有第二個說得通的選項。
- 測試者提到 necessary 靠文法就能排除，難度偏低；這是指定的字，所以保留。

### 2. 快篩

- 原本的「會／不會」還沒開始寫就改成 1～5 顆星，沒有舊格式要處理。
- 評分前可以聽發音，但「看中文」按鈕不能按；清除評分後中文也會收起來。
- 評分後那個字留在原位，不會馬上從「還沒評」消失，免得畫面移動按錯。換頁、換篩選或重新進入時才更新名單。
- 再按同一顆星不會清除，要按「清除」，免得連點誤刪。
- 滑鼠點過的字就是數字鍵要評的字；一頁最後一個字評完會停在原地。
- 網址是 `#toeic`，手機的返回鍵可以回到今日頁。在這一頁不顯示「有新版本」，免得按鈕移位。

### 3. 多益的每日一輪

- 多益的進度存在 `vocab.toeic`，不放進 `vocab.daily`，NGSL 的輪次完全不受影響；就算退回舊版網站，NGSL 的進度也照常。
- 背到一半時不能換另一種，要先背完那一輪。
- 背過的字清除評分後，不會再排進新的一輪。
- 4～5 顆星的字不會當題目。inventory、postpone、expire、eligible 這 4 個字原本就是內建單字，仍可能出現在內建單字的克漏字和錯誤選項裡。自己收藏到單字本的字也照常出題。
- 魔王改成依 NGSL 和多益合計的輪數開放。
- 匯入備份時，多益不能只比輪次，因為兩台裝置的第 1 輪可能是不同的字；備份裡這裡沒背過的字會補上，並接著這裡的編號。評分取最近評的一次。
- 查單字找不到 mister、fax、e-book、résumé 時，改用多益單字的詞條；其他有重音符號的字（naïve）去掉符號再查。
- Windows 的語音把 résumé 唸成動詞 resume，在 `SAY` 加上替代拼法。200 個字用 Windows 美式語音的音素和音標比對過，其他沒有唸錯詞性的。

### 4. 離線

- `dict/near.json` 是 `build_near.mjs` 產生的，加入多益單字後有更新；原本的 2568 組都還在，現在是 2898 組。`dict/` 的字典和 `rounds/` 都沒有改。
- 加入多益後，使用者第一次更新會多下載約 300 KB。

## 測試結果

- `check_round.py`：101 個檔案都通過。
- `test_app.mjs`：79 項都通過，新增 19 項（快篩 3、多益 10、備份 2、線上版升級 1、交替模擬 3）。
- `test_offline.mjs`：14 項都通過，新增 1 項：線上版 abe1bbe 背到一半時升級，關掉伺服器後評分、背完一輪多益，重新整理和恢復連線後進度都在。
- 瀏覽器（Chrome，電腦 1280 px、手機 375 px）：評 40 個字、重新整理、篩選、背完一輪多益、看統計、拼字、查 résumé、備份頁。沒有左右捲動，Console 沒有訊息。375 px 時每顆星 58 × 52 px，間隔 8 px。
- 沒有測到：真的手機、螢幕閱讀器的實際朗讀（只確認了標籤和狀態）、真正的 GitHub Pages。

### 60 天模擬：NGSL 和多益交替

每天準時做，多益的 200 個字都評 1～3 顆星。「積壓」是當天複習完還剩的到期字數。

| 答對情況 | 前 30 天最多積壓 | 後 30 天最多積壓 | 最久連續積壓 | 開了幾輪 | 複習總字數 |
|:--|--:|--:|--:|--:|--:|
| 全部答對 | 50 | 40 | 6 天 | 25 | 1620 |
| 答錯 20% | 41 | 53 | 12 天 | 16 | 1688 |

和只背 NGSL 的結果相同，因為合計一天還是只有一輪，積壓不會越來越多。

---

# 離線使用進度

分支 `offline-app`，從 main 的 fce07da 開始。

- [x] 1. 外部檔案改放在專案裡（552c581）
- [x] 2. 加到手機桌面（b9f362d）
- [x] 3. 離線使用（f4f2224）
- [x] 4. 瀏覽器實際操作（電腦、375 px）與收尾

## 替你做的決定

### 1. 外部檔案

- Google Fonts 改成載入完才套用。第一次開啟時會先看到系統字型，再換成原本的字型。

### 2. 加到手機桌面

- 圖示是兩張單字卡、字母 a 和螢光筆畫線，由 `tools/build_icons.mjs` 產生。
- iPhone 的狀態列用系統預設樣式，不和網頁內容重疊。

### 3. 離線使用

- 每個檔案都用內容的指紋（SHA-256）核對，不只看版本號。首頁向網站要單字檔時也帶著指紋，所以新舊版本不會混用；代價是改過檔案後一定要執行 `node tools/build_sw.mjs`。
- 有網路時開啟網站，首頁直接是新版，不用按更新。「有新版本」只在網站開著時換了新版才出現。
- 首頁 3 秒內沒有完整收到，就用存好的版本。
- 背單字、複習、練習和打怪進行中，不顯示「有新版本」，免得畫面移動按錯選項；快答切到其他頁面也算進行中。結束或離開後才顯示。
- 更新只下載改過的檔案，上一版的檔案多留一版，還開著舊版的分頁可以繼續用。
- 全部檔案都存好才顯示「可以離線使用」。沒下載完時，5 秒後重試一次，之後每 30 秒和恢復連線時再試。
- 字典改版後，離線時先用舊的字典，連線查到新的才換掉。
- 查字典或載入單字檔，10 秒沒有回應就當作失敗並說明，以前會一直等。
- 多做了停用開關：`node tools/build_sw.mjs off`。

## 測試結果

- `check_round.py`：91 個檔案都通過。單字檔改過但沒有更新版本號時會提醒。
- `test_app.mjs`：58 項都通過，新增 1 項檢查版本號有沒有更新。
- `test_offline.mjs`（新增）：9 項都通過。用 Chrome 在 `/vocab-page/` 底下測試，離線是真的關掉伺服器。包含離線背一輪、複習、快答、打怪，發布新版，下載到一半斷線，不支援 Service Worker，以及停用再啟用。快答的 60 秒是把時鐘往前撥，沒有真的等。
- 畫面（電腦 1280 px、手機 375 px）：換成專案裡的 Tailwind 前後，今日、查單字、單字本、易混淆字、備份頁的截圖完全相同；練習頁是隨機題目，沒有逐點比對。沒有左右捲動，正常連線時 Console 沒有訊息。
- 過程中修正：字型網站沒有回應時，離線準備不會開始；按更新時舊版剛好在忙，會等 30 秒才換版。
- 沒有確認到的：沒有用真的 iPhone 或 Android 測，瀏海和底部橫條是用 Chrome 模擬；也還沒有在真正的 GitHub Pages 上測。

---

# 遊戲模式進度

分支 `game-modes`，從 main 的 b833113 開始。

- [x] 1. 60 秒快答（0fc668f）
- [x] 2. 打怪模式（06514d7）
- [x] 3. 瀏覽器實際操作（電腦、375 px）與收尾

## 替你做的決定

### 1. 60 秒快答

- 答對得 10 分，連對時每題多加 2 分，最多多加 10 分；答錯不扣分，只中斷連對。
- 答完立刻換下一題，上一題的對錯和正確意思顯示在選項下面，不停下來佔用時間。
- 換題後 0.25 秒內的點擊不算，避免連點誤答下一題。
- 至少要 4 個字才能玩。字少時會重複出現，但不會連續兩題同一個字。
- 同一場裡同一個字答錯多次，常錯字只加一次。
- 切到網站的其他頁面，時間照走，回來會看到結果。按「結束」離開或重新整理，不記最高分，已經答錯的字仍留在常錯字。
- 最高分和最高連對分開記，不分題目來源。
- 選項排除相近的意思：中文有任何相同的字、互為相似詞、同家族，或在字典裡有相同的解釋，都不會同時出現。最後一項預先算好放在 `dict/near.json`，由 `tools/build_near.mjs` 產生。
- 中文解釋裡含英文的括號（例如 glass 的「複數 glasses」）不顯示，免得洩漏答案。

### 2. 打怪模式

- 自己 100 血。一般怪 120 血、答錯扣 20；魔王 260 血、答錯扣 12。答對扣 10，連對時每題多 2，最多多 10。
- 用模擬算過：答對八成時，一般怪約 11 題、魔王約 23 題，勝率各約九成；答對七成時勝率約六成和五成。
- 魔王共 9 隻，對應目前的 91 輪，血量都相同，差在名稱和外形。打倒過的可以再打。
- 魔王優先考錯最多次的 20 個常錯字，只從背過的字裡挑；收藏或查過但沒背過的不考。
- 克漏字隨機用第一題或第二題。
- 沒有安裝語音、或播放失敗時不出聽力題。按「聽不到」會換一個字，這場不再出聽力，不算答錯。
- 分出勝負當下就存紀錄。中途離開或重新整理，那一場不算，已經答的結果保留在常錯字。
- 切到網站的其他頁面再回來，可以接著打。
- 輸的次數不記錄。

### 備份

- 遊戲紀錄合併時，每一項取較高的，不相加，重複匯入同一份不會變多。

## 測試結果

- `check_round.py`：91 個檔案都通過。
- `test_app.mjs`：57 項都通過，其中 12 項是這次新增的（快答 5、打怪 6、遊戲紀錄備份 1）。
- 瀏覽器（電腦 1280 px、手機 375 px）：快答跑滿 60 秒（途中切到其他頁面）、打完一場魔王、匯出再匯入新舊備份。沒有左右捲動，Console 沒有訊息，遊戲前後 `vocab.review` 完全相同。
- 過程中修正：怪物圖在樣式產生前會把手機畫面撐寬到 420 px，改用固定的 CSS 尺寸。
- 沒有確認到的：沒有用真的手機測，也沒有聽到實際的發音；相近意思的排除靠字典資料，沒有逐題人工看過。

---

# 練習功能進度

分支 `practice-features`，從 main 的 001ef75 開始。

- [x] 1. 這個字我會了（cf7df43）
- [x] 2. 常錯字清單（17109df）
- [x] 3. 拼字和聽力練習（3f3d11b）
- [x] 4. 瀏覽器實際操作（電腦、375 px）與收尾

## 替你做的決定

### 1. 這個字我會了

- 最後一張單字卡按下標記後留在原地，不直接開始考克漏字，不然沒有機會取消。
- 開始考克漏字之後不能再改標記。
- 結果頁的字數由複習紀錄算出來，不另外存欄位；沒有標記任何字時也會顯示（0 個已經會、20 個從頭複習）。

### 2. 常錯字清單

- 清單放在「單字本」頁，上方可切換「我的收藏／常錯字」，導覽列不增加項目。
- 只從這次更新之後開始累計，不用舊的作答紀錄回填。
- 每日一輪只看第一次作答：當輪重考答錯不加次數，重考答對也不算「答對的一天」。
- 移出後又答錯，會重新加入，從錯 1 次算起。
- 同一天答對多次只算一天；當天先錯後對，算答對一天。
- 匯入備份時，同一個字取最近作答的一份；同一天就取錯比較多次的。之前已經移出的字，匯入舊備份會再出現（和收藏的規則一樣）。
- 每日單字的詞條不存進清單，要看時才載入；只有字典找不回來的字才存詞條。

### 3. 拼字和聽力練習

- 網址沿用 `#quiz`，只把導覽列的名稱改成「練習」，舊書籤不用改。
- 「背過的單字」只算背完的輪次，背到一半的那輪不算。
- 來源不到 10 個字時，有幾個考幾個。
- 拼字可以按「不會，看答案」，算答錯。送出空白不算作答。
- 中文解釋裡如果寫出英文單字（例如 glass 的「複數 glasses」），題目會先遮住。
- 聽音選字聽不到時可以跳過，跳過不算答錯。慢速按鈕只影響那一次播放。
- 選項挑發音接近的字。用音標判斷同音，寧可多排除：只差重音、弱母音（affect／effect）、美式彈舌（metal／medal）也不會同時出現。沒有音標的字不出聽力題。
- 克漏字原本就有答對率，照舊計算；拼字和聽力不計入答對率。
- 練習到一半重新整理，那組題目會結束，已經答的結果保留在常錯字清單。
- 來源的單字太少時，聽力會多載入幾輪單字檔，只用來挑發音接近的選項。

## 測試結果

- `check_round.py`：91 個檔案都通過。
- `test_app.mjs`：45 項都通過，其中 19 項是這次新增的。
- 瀏覽器（電腦 1280 px、手機 375 px）：三個功能都操作過，沒有左右捲動，Console 沒有訊息。
- 沒有確認到的：測試用的瀏覽器不會真的發出聲音，只確認送出的單字、語速和語音正確。

### 60 天模擬

每天準時做、能開新的一輪就背完。「積壓」是當天複習完還剩的到期字數。

| 每輪標記 | 答對情況 | 前 30 天最多積壓 | 後 30 天最多積壓 | 最久連續積壓 | 開了幾輪 | 複習總字數 |
|--:|:--|--:|--:|--:|--:|--:|
| 0 | 全部答對 | 50 | 40 | 6 天 | 25 | 1620 |
| 8 | 全部答對 | 30 | 32 | 8 天 | 29 | 1530 |
| 15 | 全部答對 | 75 | 55 | 15 天 | 39 | 1495 |
| 0 | 答錯 20% | 41 | 53 | 12 天 | 16 | 1688 |
| 8 | 答錯 20% | 26 | 20 | 13 天 | 18 | 1662 |
| 15 | 答錯 20% | 40 | 32 | 13 天 | 20 | 1594 |

積壓不會隨時間越來越多。另外用簡化模型跑 200 組種子、1000 天（答錯 20%）：前後半段的平均積壓都差不多（標記 0 個約 11 字、15 個約 17 字）。

但每輪標記 15 個時，尖峰比沒標記高：最多 113 字、最久 22 天清空（沒標記是 61 字、14 天）。原因是標記多時會一連開好幾輪，很多字在 7 天和 14 天後同一天到期。
