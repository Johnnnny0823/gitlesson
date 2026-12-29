# MIS Exam Lab｜資管研究所速成

離線的繁體中文讀書網站：100 張知識卡、70 組比較表、三個考科 111–115 年共 15 份原卷（315 小題）的真題索引與解析、266 題自編變化題、申論工作室、模擬考、錯題與間隔複習。進度存在你的瀏覽器；放在 claude.ai 私人網頁時，另外自動存到自己的雲端存檔。

## 開始使用

需要 Node.js 22 以上。

```bash
cd mis-exam-lab
npm install
npm run dev        # http://127.0.0.1:5173
```

想要一個可以直接雙擊開啟的檔案：`npm run build`，然後打開 `dist/index.html`（單一檔案、可離線）。要用網址看正式版：`npm run preview` → http://127.0.0.1:4173 。

進度跟著「網址」走：`5173`、`4173` 和雙擊檔案各有自己的進度。請固定用一種；要換時，到「計畫與備份」匯出再匯入。

## 原題文字不在這個 repo

這個 GitHub repo 是公開的，所以原卷 PDF 與原題文字都**不會**提交。沒有私有檔時，網站仍可使用全部教材、自編題、真題摘要、頁碼、解析與申論範文，但真題不能直接作答，也不能做歷年整卷。

把私有題文檔 `ccu-med-originals.yaml`、`ccu-mis-originals.yaml`、`nsysu-mis-originals.yaml` 放到 `content/private/`，再執行 `npm run dev` 或 `npm run build`，真題就會出現。`npm run content -- --public` 可以強制產生不含原文的版本。

**含原題的 `dist/index.html` 只供個人學習，不要上傳到公開網站。**

## 資料夾

| 位置 | 內容 |
| --- | --- |
| `content/concepts/` | 知識卡（每章一檔） |
| `content/comparisons.yaml` | 比較表 |
| `content/papers/` | 真題的定位、摘要、參考答案、解析、評分點（不含原題） |
| `content/private/` | 原題文字（不進 git） |
| `content/variants/` | 自編變化題 |
| `content/sources.yaml` | 考卷清單、主題、參考依據 |
| `content/study-plan.yaml`、`labs.yaml` | 15 天計畫、分類互動 |
| `scripts/build-content.mjs` | 檢查內容並編譯，自動產生 `COVERAGE.md` 與 `sources/source-manifest.json` |
| `src/lib/` | 批改、複習排程、掌握度、模考、備份 |
| `src/pages/`、`src/components/`、`src/labs/` | 畫面與互動 |
| `tests/` | 單元測試與瀏覽器測試 |

## 加入新的考古題

1. PDF 放進 `sources/` 對應的資料夾（已被 git 忽略）。只取目標科目的頁面。
2. 在 `content/sources.yaml` 的 `papers` 找到該卷，填入檔名、頁碼、題數，並把 `status` 改為 `verified`。
3. 仿照 `content/papers/` 的格式，寫定位、摘要、答案、逐選項解析。申論要有評分點，總和等於配分。
4. 原題文字寫進 `content/private/<考科>-originals.yaml`。
5. 執行 `npm run content`。題號重複、配分不符、選項數不同或概念不存在時會停下來說明原因。

檔名開頭要和 `sources.yaml` 的考科代號一致：`ccu-med`（中正醫資 管理學）、`ccu-mis`（中正資管 MIS）、`nsysu-mis`（中山資管 MIS）。三個考科的題目、統計與權重模考各自獨立，不要混放。

## 手機與雲端存檔

`dist/index.html` 可以發布成 claude.ai 的私人網頁，在手機上直接打開。網頁宣告 `db`、`user` 後，`src/lib/cloud.ts` 會把進度存到只有本人能讀的 `data/users/<id>`；`src/lib/merge.ts` 負責合併多台裝置的進度。直接開檔案或本機網址時沒有這項功能，行為不變。含原題的版本請維持私人，不要分享或公開。

## 備份

「計畫與備份」可下載完整 JSON，也能匯入（上限 8 MB，格式不符會拒絕，不會動到現有進度）。錯題另可匯出 Markdown 或 JSON。清除瀏覽器資料會一併清掉進度，建議每週備份一次。

## 驗證

```bash
npm run check      # 內容檢查、型別、lint、單元測試、建置、瀏覽器測試
```

第一次跑瀏覽器測試前先執行 `npx playwright install chromium`；已有瀏覽器時可設定 `CHROMIUM_PATH`。

其他文件：[COVERAGE.md](COVERAGE.md)（覆蓋數據）、[CONTENT_QA.md](CONTENT_QA.md)（爭議答案與核對方式）、[TEST_REPORT.md](TEST_REPORT.md)（測試結果與未完成事項）。
