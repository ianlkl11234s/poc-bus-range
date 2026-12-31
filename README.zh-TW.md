# 大台北公車可達範圍

**在大台北選一個地點，看走路再搭一趟公車可以到多遠。**

程式先找出走得到的公車站牌，再找出經過這些站牌的路線上所有站牌，最後畫出這些站牌周圍的範圍。介面是中文。

[English](README.md) · **繁體中文** · [回報問題](https://github.com/ianlkl11234s/poc-bus-range/issues)

這是概念驗證（用小型實作測試一個想法），沒有公開網站。

## 你可以做什麼

- **分析一個地點**：點地圖或輸入座標，步行時間可設 1 到 20 分鐘。
- **看結果**：附近站牌數、路線數、可到達的站牌數和範圍面積。
- **瀏覽站牌**：約 16,000 筆站牌，顏色代表可到達範圍的大小。
- **比較兩個站牌**：兩個都點選，一起看各自的範圍。

## 使用前請先知道

- **這只是粗略估計。** 沒有計算等車時間、班表、行車方向和轉乘。
- **範圍經過簡化。** 起點的步行範圍是可達街道的外框；公車站牌周圍畫的是直線距離的圓，不是沿街道走。
- **資料是舊的。** 站牌資料日期是 2025 年 11 月 30 日，不會更新。
- **範圍是大台北。** 步行路網只有台北市、新北市和基隆市。

適合拿來探索，不要用來做重要決定。

## 資料從哪裡來

| 資料 | 來源 | 授權 |
|---|---|---|
| 公車站牌和路線 | 交通部 [TDX](https://tdx.transportdata.tw/) 運輸資料流通服務 | [政府資料開放授權條款 1.0 版](https://data.gov.tw/license) |
| 步行路網 | [OpenStreetMap](https://www.openstreetmap.org/)，© OpenStreetMap contributors | Open Database License（ODbL） |
| 底圖 | CARTO | 依 CARTO 規定 |

## 怎麼做到的

- **沿著街道走，不是畫圓**：畫圓會忽略街道怎麼相連。起點的步行範圍是[在步行路網上累加街道長度](backend/accessibility.py)，再畫出走得到之處的外框。
- **用公尺計算**：經緯度是角度，不是距離。程式[先轉成 TWD97](backend/accessibility.py)（台灣以公尺為單位的座標系統），再畫站牌周圍的圓、合併、算面積。
- **畫比較輕的圖形**：合併後的範圍點太多，畫起來慢。程式[簡化外框，最多保留 30 個最大的區塊](backend/accessibility.py)。面積在簡化前就算好。
- **算好一層就先顯示**：整個計算要一點時間。伺服器用 server-sent events（在同一條連線上持續推送訊息），[每個圖層一好就送到畫面](frontend/src/hooks/useSSE.ts)。
- **站牌顏色事先算好**：開頁面時才算約 16,000 筆站牌會太慢。有一支程式用步行 8 分鐘[先把每一筆的範圍算好](scripts/calculate_station_service_areas.py)並存檔。

## 在自己的電腦執行

你需要 Python 3.10 以上和 [Node.js](https://nodejs.org) 22.12 以上版本。資料已經放在 repo 裡（約 100 MB），不需要任何金鑰。

```bash
git clone --depth 1 https://github.com/ianlkl11234s/poc-bus-range.git
cd poc-bus-range
python3 -m venv venv
source venv/bin/activate
pip3 install -r backend/requirements.txt
cd backend
uvicorn main:app --port 8008
```

載入資料需要一點時間。接著在 `poc-bus-range` 資料夾開第二個終端機：

```bash
cd frontend
npm ci
npm run dev
```

打開 http://localhost:3007。

使用 FastAPI、GeoPandas、OSMnx、React、deck.gl 和 MapLibre 製作。檔案結構和 API 請看[技術文件](docs/TECHNICAL.md)。

## 授權

這個 repo 目前還沒有授權條款。你可以閱讀程式碼；如果想拿去使用，請[先詢問](https://github.com/ianlkl11234s/poc-bus-range/issues)。資料仍依各來源的授權。

---

Migu 的個人專案。歡迎到 [Threads](https://www.threads.com/@ianlkl1314) 打招呼。
