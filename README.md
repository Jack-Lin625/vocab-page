# 單字頁

繁體中文介面的英文單字學習網站。純前端，不需要後端或安裝套件。

## 功能

- **今日**：每天一輪 20 個字，先看單字卡再考克漏字，答錯的字當輪重考到答對
- **多益單字**：開新的一輪前可以選 NGSL 或多益，會記住上次的選擇。兩種合計一天一輪，背完後用同一套複習、練習和遊戲，輪次各自編號
- **多益單字快篩**（今日頁）：400 個字依熟悉度評 1～5 顆星，一頁 20 個，評完才看中文，隨時可以離開、修改、清除或依星等篩選，電腦可以按數字鍵 1～5。1～3 顆星的字才進每日一輪，星數少的優先，同星數依官方排名；不到 20 個字時要先評完其他字。星數只決定選字，不影響已經開始的輪次和複習
- **學習統計**（今日頁下方）：背完幾輪和幾個字、複習各階段的字數、未來 7 天每天到期的字數、最常錯的 10 個字；都由現有紀錄計算，不另外儲存
- **這個字我會了**：單字卡上可以標記已經會的字，克漏字照考；第一次就答對，複習直接從隔 7 天開始，答錯就當作不會
- **間隔複習**：完成一輪後隔 1、3、7、14 天複習，每個字的兩題克漏字輪流考，答對進下一階段，答錯回到隔 1 天；每天最多 30 字，逾期最久的優先，到期的字全部複習完才開新的一輪（超過 30 字而順延的也要先複習完，背到一半的那輪可以接著背）
- **查單字**：約 18 萬筆單字與片語，含音標、中文、例句、搭配詞、詞性家族與字根（冷門字的資料較少）
- **單字本**：收藏、翻卡、標記已熟記或待複習
- **常錯字**（單字本頁）：每日一輪、複習和練習答錯的字自動累計，依錯誤次數排序；在不同的 3 天答對就移出，中間答錯重新計算
- **練習**：克漏字（四選一，作答後顯示中文解析）、拼字（看中文打單字）、聽音選字（聽發音四選一）。拼字和聽力可選背過的單字、常錯字或單字本，每次 10 題；結果只影響常錯字，不改變複習進度
- **快答**（練習頁）：60 秒內看英文選中文，連對加分，記錄最高分和最高連對。答錯會計入常錯字，答對不算進移出的天數
- **打怪**（練習頁）：克漏字、拼字、聽音選字混合出題，答對扣怪物的血，答錯扣自己的血。只考背過的單字；每背完 10 輪開放一隻魔王，優先考常錯字。遊戲不影響複習進度
- **填空劇情**（練習頁）：讀英文短篇故事，把單字填回空格，一次一段。每篇有 3 格關鍵選擇，填錯會多出一小段劇情；答對七成以上是好結局。開始前可選四種難度：**簡單**（四選一）、**單字庫**（從整篇的 10 個答案裡選）、**拼字**（只給第一個字母和字數）、**聽力**（先不顯示英文，聽完再四選一，聽不出來可以看文字），最好成績分開記。每段、錯誤分支和結局都可以朗讀，用裝置的英文語音，可選美式或英式、正常或慢速；作答前唸到空格只會停頓。點英文單字可以查意思和收藏，離開後可以接著看
- **用自己的單字做故事**：選 5～10 個單字，複製 prompt 貼給 Claude，再把回傳的 JSON 貼回來，檢查通過就能保存、重玩和刪除。網站不連 AI，也沒有 API key
- **易混淆字**：並排比較任兩個字
- **備份與還原**（頁尾連結）：把收藏、進度、複習紀錄、常錯字、遊戲紀錄、填空劇情和設定匯出成 JSON；匯入時先顯示摘要，確認後才合併，不刪除現有收藏
- **離線使用**：開啟網站一次，等「備份與還原」頁顯示「可以離線使用」，之後沒有網路也能背單字、複習、練習和玩遊戲；字典只存查過的字母
- **加到手機桌面**：從桌面全螢幕開啟，安裝步驟寫在「備份與還原」頁

## 在自己的電腦執行

字典是分檔載入，所以要透過本機伺服器開啟，不能直接點兩下 `index.html`：

```bash
python3 -m http.server 8000
```

然後開啟 <http://localhost:8000>。

## 部署到 GitHub Pages

Settings → Pages → Source 選 **Deploy from a branch** → `main`、`/ (root)` → Save。

## 發布新版

使用者的裝置上存著整個網站，所以**每次改完單字或程式，推送前都要更新版本號**：

```bash
node tools/build_sw.mjs
```

然後把 `index.html` 和 `sw.js` 跟其他改動一起 commit。`index.html`、`rounds/`、`toeic/`、`stories/`、`dict/`、`vendor/`、`icons/`、`manifest.webmanifest` 任何一個改過都要執行；沒有改動時不會變。執行 `build_near.mjs` 時會自動做這一步。

忘記執行的話，`node tools/test_app.mjs` 的「版本」測試會失敗。推送出去就會有問題：已經存好的使用者看不到新內容，第一次來的使用者會載入不到改過的那一輪。補執行一次再推送就會恢復。

使用者怎麼拿到新版：

- 有網路時開啟網站，首頁直接是新版，單字檔也會用新版的內容，其他改過的檔案在背景下載。
- 網站一直開著時，回到畫面（離上次檢查超過 30 分鐘）會檢查新版。下載完顯示「有新版本」，按「更新」才會重新載入；背單字、練習或遊戲進行中不會顯示。
- 只會下載改過的檔案，學習紀錄不受影響。

原理：`index.html` 和 `sw.js` 裡的 `const SITE` 記著版本號和每個檔案內容的指紋。首頁用指紋要檔案，指紋不符就不用，所以新舊版本不會混在一起。這一行不要手動改；合併分支時如果衝突，任選一邊再執行一次上面的指令。

要退回舊版時，不要只退回檔案，退回後也要再執行一次 `node tools/build_sw.mjs`，而且版本號（`n`）要比線上的大。如果比較小，使用者會繼續看到較新的那一版，要關掉所有分頁再開才會換過去；所以先把 `sw.js` 裡的 `n` 改成線上的數字再執行。

### 離線功能出問題時

停用，讓網站回到直接從網路載入：

```bash
node tools/build_sw.mjs off
```

commit `index.html` 和 `sw.js` 並推送。使用者下次連上網路開啟網站時，會移除 Service Worker 和存好的檔案，**學習紀錄不會被清除**。不要直接刪掉 `sw.js`：瀏覽器找不到檔案時會繼續用舊的。修好後重新啟用：

```bash
node tools/build_sw.mjs on
```

只有自己的瀏覽器有問題時：電腦版 Chrome 按 F12 → Application → Service workers → Unregister，再到 Cache storage 刪除 `vocab-page-files`，然後重新整理。不要按「Clear site data」，那會連學習紀錄一起清掉。手機要清除網站資料之前，先匯出備份。

已知限制：

- 網址沒有結尾斜線（`/vocab-page`）時，離線打不開，因為它不在 Service Worker 的範圍內。要用 `/vocab-page/`；加到桌面的版本不受影響。
- 存好的檔案損壞時，會改從網路載入並自動補回；損壞後第一次開啟需要網路。

## 檔案結構

| 路徑 | 內容 |
|---|---|
| `index.html` | 整個網站：版面、精選單字、程式 |
| `dict/a.json`～`z.json` | 字典，依開頭字母分檔，用到才載入 |
| `dict/near.json` | 意思相近的單字，快答用來避開有爭議的選項 |
| `rounds/001.json` 起 | 每日一輪的單字，一輪一檔 |
| `ngsl_1001_2809.csv` | NGSL 第 1001–2809 名的排名和單字，供出題與檢查使用 |
| `toeic/001.json` 起 | 多益單字，一輪一檔，格式和 `rounds/` 相同，每個字都有 `quiz` 和 `quiz2`。檔案只決定官方排名的順序，每輪背哪些字由快篩的星數決定；檔案數寫在 `index.html` 的 `TOEIC_FILES` |
| `stories/001.json` 起 | 填空劇情，一篇一檔；檔案數寫在 `index.html` 的 `STORY_FILES` |
| `tsl_top400.csv` | 從 TSL 選出的 400 個字和官方排名，供出題與檢查使用 |
| `tools/` | 重新產生字典、檢查單字檔和測試的程式 |
| `sw.js` | 離線使用：存好網站的檔案，檢查有沒有新版 |
| `manifest.webmanifest`、`icons/` | 加到桌面時的名稱和圖示；圖示由 `tools/build_icons.mjs` 產生 |
| `vendor/` | 放在專案裡的 Tailwind CSS 4.1.13（產生樣式用） |
| `licenses/` | 資料來源和 Tailwind CSS 的授權條款 |

學習紀錄存在瀏覽器的 localStorage，不會上傳：

| 鍵 | 內容 |
|---|---|
| `vocab.daily` | 每日一輪的進度；`cur.known` 是這輪標記「我會了」的字（選填） |
| `vocab.toeic` | 多益單字：`pick` 是新的一輪要背 `ngsl` 或 `toeic`；`stars` 是評分 `{單字: {s: 1～5, at: 評分時間}}`，沒有的就是還沒評；`done`、`words`、`cur` 和 `vocab.daily` 的格式相同，輪次自己從 1 編號，`cur.list` 是那一輪固定的單字 |
| `vocab.review` | 每個字的複習階段和下次日期，NGSL 和多益共用 |
| `vocab.miss` | 常錯字：`{單字: {n: 錯幾次, on: 上次答錯日, ok: [之後答對的日期]}}` |
| `vocab.game` | 遊戲紀錄：`{blitz: {best: 最高分, combo: 最高連對}, fight: {win: 打倒幾隻一般怪, combo: 最高連對, boss: {第幾隻魔王: 打倒幾次}}}` |
| `vocab.story` | 填空劇情：`{cur: {故事: {at: 開始時間, picks: [每格選的字]}}, done: {故事: {n: 看完幾次, best: 最多答對幾題, good, bad: 看過這種結局沒有, on: 日期}}, mine: [{id, at, story}]}`。故事是內建的編號，或自己的故事的 `id`。`done` 是「簡單」的紀錄；`bank`（單字庫）、`spell`（拼字）和 `listen`（聽力）格式和 `done` 相同。`level` 是上次選的難度，`cur` 裡的 `level` 是那次進度的難度，沒有就是簡單；聽力的 `cur` 還有 `seen`，是看過文字的格子（從 0 算）。這些都是選填 |
| `vocab.book`、`score`、`voice` | 收藏、克漏字答對率、發音設定 |
| `vocab.cache`、`last` | 查過的單字，不放進備份 |

## 新增一輪單字

在 `rounds/` 加入下一個編號的檔案，一檔 20 個字，每個字的格式如下：

```json
{"round": 1, "words": [
  {"w": "allocate", "list": "NGSL", "rank": 1001, "pos": ["v."], "us": "/…/", "uk": "/…/", "zh": "分配",
   "col": [["allocate funds", "撥款"]],
   "ex": [["They [allocate] funds every year.", "他們每年撥款。"]],
   "quiz": {"s": "The city [allocated] more money to schools.", "zh": "市府撥更多錢給學校。", "why": "正確答案的說明",
            "opts": [["干擾選項", "詞性", "中文", "為什麼不對"]]},
   "quiz2": {"s": "…", "zh": "…", "why": "…", "opts": []}}
]}
```

`[方括號]` 標出目標單字；`quiz.s` 的方括號就是答案，可以是變化形，`opts` 要有三個，詞性都要和 `pos` 的第一個相同。同一個字因詞性或意思不同而發音不同時，單字卡必須分別標出發音。`us`、`uk` 放 `pos` 第一個詞性的發音，其他發音寫在 `core`，例如 wind：「名詞「風」唸 /wɪnd/；動詞「纏繞；上發條」唸 /waɪnd/」。瀏覽器的語音只看拼字，這種字還要試聽發音按鈕；唸成別的詞性時，在 `index.html` 的 `SAY` 加上唸法固定的替代拼法。

`quiz2` 是第二題，選填，格式和規則都和 `quiz` 相同；同一輪要嘛全部有，要嘛全部沒有。考的是 `pos` 第一個詞性的常用意思，情境要和 `quiz`、例句明顯不同，句子不能和任何一輪的題目或例句重複。

出題方式：新的一輪只考 `quiz`；間隔複習在第 1、3 次（階段 0、2，隔 1、7 天）考 `quiz2`，第 2、4 次（階段 1、3，隔 3、14 天）考 `quiz`。答錯回到階段 0，隔天考 `quiz2`。沒有 `quiz2` 的字都考 `quiz`。

克漏字的錯誤選項要和句子主題相關，或和空格前後的字搭配相近，難度約多益 600–750，不能一看就無關。但放進句子後，仍必須只有一個答案說得通。這一點檢查程式看不出來，要逐題人工確認。

寫完後檢查格式，並更新快答用的相近單字和版本號：

```bash
python3 tools/check_round.py
node tools/build_near.mjs
```

## 新增一篇填空劇情

在 `stories/` 加入下一個編號的檔案，並把 `index.html` 的 `STORY_FILES` 改成檔案數：

```json
{"story": 1, "kind": "mystery", "title": "英文標題", "zh": "中文標題", "scene": "情境，例如機場", "parts": [
  {"s": "一段英文，用 [方括號] 標出答案。", "zh": "整段的中文", "w": "答案的原形", "pos": "n.", "mean": "中文意思", "why": "正確答案的說明",
   "opts": [["錯誤選項", "詞性", "中文", "為什麼不對"]],
   "turn": {"s": "填錯時多出來的一小段英文劇情", "zh": "中文"}}],
 "end": {"good": {"s": "好結局", "zh": "中文"}, "bad": {"s": "遺憾結局", "zh": "中文"}}}
```

- `kind` 是 `mystery`（懸疑）、`campus`（校園）、`office`（職場）或 `fantasy`（奇幻）。
- 每篇 10 段，每段一格；`opts` 要有三個，詞性和答案相同。答案要是 `toeic/` 的單字，所有故事裡每個字只當一次答案。
- 剛好 3 格有 `turn`，最後一格不能有。填錯後畫面會顯示正確答案，再接 `turn`，所以 `turn` 要寫成「人物一時弄錯，然後回到原來的路」，選哪個錯誤選項都說得通，並能接回下一段。
- 不管走哪條路線，玩家讀到的英文都要在 250～350 字。
- 單字庫難度會把同一篇的 10 個答案放在一起選，所以每一格只能有其中一個字說得通，不能只和三個錯誤選項比。
- 已經發布的故事可以改句子，但不要改答案和選項的單字：看到一半的進度記的是選過的字，字不見了，進度就會從那一格重來。
- 朗讀會自動去掉方括號、一句一句切開。單字的發音用 `node tools/test_app.mjs talk` 列出會唸的文字，再試聽；唸錯時在 `index.html` 的 `TALK_SAY` 加上替代拼法，不要改故事。常見的是過去式 read、當「使用」的 used、人名和縮寫。
- 答案以外的文字用簡單的字；`python tools/check_story.py --hard` 會列出比較難的字。

寫完後執行：

```bash
python3 tools/check_story.py
node tools/build_sw.mjs
```

只有一個合理答案、分支通順，這兩點檢查程式看不出來，要找沒看過答案的人試做，四選一和單字庫都要試。

自己的故事用同樣的格式，但段數等於單字數（5～10），不用 `story` 和 `scene`。

## 測試網頁程式

需要 Node.js，不用安裝套件。會用模擬日期和假的儲存空間，不影響瀏覽器裡的資料：

```bash
node tools/test_app.mjs
node tools/test_app.mjs "!模擬"   # 略過較慢的模擬測試
node tools/test_app.mjs sim        # 列出 60 天模擬每天的數字
node tools/test_app.mjs talk       # 列出 24 篇故事會送去朗讀的文字
```

離線、更新和停用要用真的瀏覽器測試，需要 Chrome 或 Edge。會開一個全新的暫存設定檔，不影響平常用的瀏覽器：

```bash
node tools/test_offline.mjs
node tools/test_offline.mjs 更新   # 只跑名稱有「更新」的
```

## 重新產生字典

```bash
pip install opencc nltk
bash tools/fetch_data.sh
python3 tools/build_dict.py
node tools/build_near.mjs
```

## 調整遊戲難度

數值都在 `index.html` 的 `BLITZ`（快答：秒數、分數）和 `FIGHT`（打怪：血量、傷害、幾輪開放一隻魔王）。

## 資料來源與授權

| 資料 | 用途 | 授權 |
|---|---|---|
| [ECDICT](https://github.com/skywind3000/ECDICT) | 中文解釋、詞頻、考試標籤、字根 | MIT |
| [WordNet 3.0](https://wordnet.princeton.edu/) | 英文解釋、相似詞、相反詞、詞性家族 | WordNet License |
| [ipa-dict](https://github.com/open-dict-data/ipa-dict) | 音標 | MIT |
| [New General Service List (NGSL)](https://www.newgeneralservicelist.com) | 每日一輪的選字與排名 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [TOEIC Service List (TSL) 1.2](https://www.newgeneralservicelist.com/toeic-service-list) | 多益單字的選字與排名 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Tatoeba](https://tatoeba.org/) | 中英例句 | CC BY 2.0 FR |
| [Tailwind CSS](https://tailwindcss.com/) | 網頁樣式 | MIT |

中文內容由簡體自動轉為繁體，例句經過篩選並標出目標單字。

NGSL 的完整出處：New General Service List by Browne, C., Culligan, B., and Phillips, J.，<https://www.newgeneralservicelist.com>，以 CC BY-SA 4.0 授權。本專案有改動：`ngsl_1001_2809.csv` 只保留第 1001–2809 名的排名和單字。

TSL 的完整出處：TOEIC Service List by Browne, C. and Culligan, B.，<https://www.newgeneralservicelist.com/toeic-service-list>，以 CC BY-SA 4.0 授權。本專案有改動：`tsl_top400.csv` 去掉和每日一輪重複的字後，依官方排名取前 400 個字，只保留排名和單字；`advisor`（第 179 名）和第 61 輪的 `adviser` 是同一個字，所以跳過，表裡是第 1～401 名去掉這一個。TOEIC 是 ETS 的註冊商標，本專案和 ETS 沒有關係。
