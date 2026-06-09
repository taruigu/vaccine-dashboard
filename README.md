# 疫苗預約 / 登記系統 — 統計分析平台

一個純前端（HTML + CSS + JavaScript）的疫苗接種統計視覺化儀表板，使用開源圖表庫 **Apache ECharts** 呈現多維度接種數據。介面文字全為繁體中文，地名採臺灣縣市行政區。

> 模擬資料依資料庫表結構（疫苗、接種點位、使用者、預約、接種、計畫、庫存等 11 張表）產生，僅供展示與分析能力示範之用。

## 線上展示（GitHub Pages）

部署後可直接於瀏覽器開啟：

```
https://<你的GitHub帳號>.github.io/<倉庫名稱>/
```

## 功能總覽

- 總覽 KPI：建檔人數、預約數、接種人次、全程完成率、履約率、不良反應率
- 人群維度：年齡段、性別、人群類型、各縣市分布
- 疫苗維度：分類接種人次、收費占比、劑次完成漏斗、單疫苗 Top10
- 預約流程：狀態 / 渠道占比、履約率儀表盤、時段人流
- 點位與人員：各點位接種量、人員工作量排行
- 健康與不良反應、庫存與供應鏈（含預警清單）、計畫與提醒
- 資料明細表（身分證 / 手機號已脫敏）

## 目錄結構

```
.
├── index.html          # 儀表板主頁
├── css/style.css       # 樣式（深色資料大屏）
├── js/app.js           # 資料載入、彙總、KPI、表格、導覽
├── js/charts.js        # ECharts 圖表渲染
├── data/
│   ├── dataset.js      # 資料（JS 包裝，供瀏覽器直接讀取）
│   └── dataset.json    # 同一份資料的 JSON 版本
├── generate_data.py    # 虛擬資料產生腳本（Python 3）
└── SRS.md              # 軟體需求規格說明書
```

## 本機執行

直接以瀏覽器開啟 `index.html` 即可（資料透過 `data/dataset.js` 載入，圖表庫走 CDN，需連網）。

或啟動本機伺服器：

```bash
python -m http.server 8765
# 開啟 http://localhost:8765
```

## 重新產生模擬資料

```bash
python generate_data.py
```

## 技術

- 原生 HTML5 / CSS3 / JavaScript（ES6），零建置
- [Apache ECharts](https://echarts.apache.org/) 5.x（CDN 載入）
- Python 3（資料產生）
