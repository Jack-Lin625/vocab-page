# 夜間工作紀錄

## 進度（中斷後從第一個沒打勾的項目接著做）

- [x] 1. 修正發音與 1069 題
- [ ] 2. 備份
- [ ] 3. 間隔複習
- [ ] 4. 第 5～10 輪（每輪：寫完、盲測、修正、檢查、commit）
- [ ] 最後：完整測試、檢查表、報告

測試指令：`node tools/test_app.mjs`、`python tools/check_round.py`

## 決定

- 發音：瀏覽器語音不能直接指定音標，所以 `index.html` 的 `SAY` 給它替代拼法。用 Windows 語音（Zira、David）輸出的音素確認過 conduct、content、complex；其他語音引擎沒有測。
