# 單字頁

繁體中文介面的英文單字學習網站。純前端，不需要後端或安裝套件。

## 功能

- **查單字**：約 18 萬筆單字與片語，含音標、中文、例句、搭配詞、詞性家族與字根（冷門字的資料較少）
- **單字本**：收藏、翻卡、標記已熟記或待複習
- **克漏字測驗**：四選一，作答後顯示中文解析
- **易混淆字**：並排比較任兩個字

## 在自己的電腦執行

字典是分檔載入，所以要透過本機伺服器開啟，不能直接點兩下 `index.html`：

```bash
python3 -m http.server 8000
```

然後開啟 <http://localhost:8000>。

## 部署到 GitHub Pages

Settings → Pages → Source 選 **Deploy from a branch** → `main`、`/ (root)` → Save。

## 檔案結構

| 路徑 | 內容 |
|---|---|
| `index.html` | 整個網站：版面、精選單字、程式 |
| `dict/a.json`～`z.json` | 字典，依開頭字母分檔，用到才載入 |
| `tools/` | 重新產生字典的程式 |
| `licenses/` | 資料來源的授權條款 |

學習紀錄存在瀏覽器的 localStorage，不會上傳。

## 重新產生字典

```bash
pip install opencc nltk
bash tools/fetch_data.sh
python3 tools/build_dict.py
```

## 資料來源與授權

| 資料 | 用途 | 授權 |
|---|---|---|
| [ECDICT](https://github.com/skywind3000/ECDICT) | 中文解釋、詞頻、考試標籤、字根 | MIT |
| [WordNet 3.0](https://wordnet.princeton.edu/) | 英文解釋、相似詞、相反詞、詞性家族 | WordNet License |
| [ipa-dict](https://github.com/open-dict-data/ipa-dict) | 音標 | MIT |
| [Tatoeba](https://tatoeba.org/) | 中英例句 | CC BY 2.0 FR |

中文內容由簡體自動轉為繁體，例句經過篩選並標出目標單字。
