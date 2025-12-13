# 公車可達性分析 (Bus Transit Accessibility Analysis)

輸入座標點位，計算步行可達的公車站點，以及透過這些公車路線可達的所有站點範圍。

## 功能

- 座標分析: 輸入任意座標，計算步行 N 分鐘可達的公車站點及總覆蓋範圍
- 站點瀏覽: 瀏覽所有公車站點及其服務範圍統計資料
- 視覺化呈現: 地圖上顯示等時圈、站點、路線等圖層

## 資料來源

- 公車站點資料: TDX 公共運輸資料平台 (2024/11/30 版本)
- 步行路網: OpenStreetMap

## 專案結構

```
poc-bus-range/
├── backend/
│   ├── main.py             # FastAPI 後端主程式
│   ├── config.py           # 設定檔
│   ├── data_loader.py      # 資料載入模組
│   ├── accessibility.py    # 可達性計算核心邏輯
│   └── requirements.txt    # Python 依賴
├── frontend/
│   ├── src/
│   │   ├── App.tsx         # 主應用程式
│   │   ├── components/     # React 元件 (Map, ControlPanel, LayerControl)
│   │   ├── hooks/          # Custom hooks (SSE)
│   │   ├── pages/          # 頁面元件 (Analysis, StationBrowser, About)
│   │   ├── store/          # Zustand 狀態管理
│   │   ├── types/          # TypeScript 型別定義
│   │   └── utils/          # 工具函式
│   ├── package.json
│   └── vite.config.ts
├── data/
│   ├── preprocessed/       # 預處理資料 (已包含於專案中)
│   │   ├── stations_index.json
│   │   ├── route_stations_index.json
│   │   ├── stations.geojson
│   │   ├── station_service_areas.json
│   │   └── station_service_areas.geojson
│   └── raw/
│       └── osm_road/       # OSM 步行路網圖 (已包含於專案中)
│           ├── taipei/taipei_walk_graph.pkl
│           ├── new_taipei/new_taipei_walk_graph.pkl
│           └── keelung/keelung_walk_graph.pkl
└── scripts/
    ├── start_backend.sh
    ├── start_frontend.sh
    └── calculate_station_service_areas.py
```

## 系統需求

- Python 3.10+
- Node.js 18+
- 約 2GB 可用記憶體 (載入路網資料時)

## 安裝與啟動

### 後端 (Backend)

```bash
# 進入專案目錄
cd poc-bus-range

# 建立虛擬環境
python -m venv venv
source venv/bin/activate  # macOS/Linux
# venv\Scripts\activate   # Windows

# 安裝依賴
cd backend
pip install -r requirements.txt

# 啟動服務
python main.py
# 或使用 uvicorn (支援熱重載)
uvicorn main:app --reload --port 8000
```

### 前端 (Frontend)

```bash
cd frontend

# 安裝依賴
npm install

# 啟動開發伺服器
npm run dev
```

啟動後開啟瀏覽器訪問 http://localhost:5965

## API 端點

### GET /api/health

健康檢查端點，回傳站點與路線數量。

### GET /api/analyze

執行可達性分析，回傳 Server-Sent Events (SSE)。

參數:
- lat (float, 必填): 緯度
- lng (float, 必填): 經度
- walk_time (int, 選填): 步行時間，1-20 分鐘，預設 8

事件類型:
- status: 狀態訊息
- layer_update: 圖層更新 (GeoJSON)
- stats_update: 統計數據
- done: 完成
- error: 錯誤

### GET /api/stations

取得所有站點及其服務範圍統計資料。

### GET /api/station/{station_uid}

取得指定站點詳細資料。

### GET /api/station/{station_uid}/coverage

計算指定站點的覆蓋範圍，回傳 SSE。

### GET /api/route/{route_uid}/stations

取得指定路線的所有站點。

## 技術棧

### 後端
- FastAPI - Web 框架
- OSMnx - 路網分析
- GeoPandas - 空間資料處理
- NetworkX - 圖形計算
- SSE-Starlette - Server-Sent Events
- Shapely - 幾何運算

### 前端
- React 19 - UI 框架
- TypeScript - 型別安全
- Deck.gl - 地圖視覺化
- MapLibre GL - 底圖渲染
- Zustand - 狀態管理
- Vite - 建置工具

## 分析流程

1. 輸入座標: 接收使用者輸入的經緯度
2. 計算起點等時圈: 使用 OSM 路網計算步行 N 分鐘可達範圍
3. 搜尋可達站點: 空間查詢找出等時圈內的公車站點
4. 收集路線: 取得這些站點的所有公車路線
5. 展開沿線站點: 找出這些路線經過的所有站點
6. 計算總覆蓋範圍: 對所有可達站點計算步行等時圈並合併
7. 輸出結果: 即時串流回傳圖層和統計數據

## 效能考量

- 使用 convex hull 簡化等時圈計算，減少複雜多邊形運算
- 使用 buffer 近似個別站點的可達範圍
- 預處理資料減少啟動時間
- GeoDataFrame 空間索引加速地理查詢
- Server-Sent Events 實現即時進度回報

## 資料說明

本專案已包含所有必要的資料檔案，可直接 clone 後使用:

- data/preprocessed/: 預處理後的公車站點資料 (TDX 2024/11/30 版本)
- data/raw/osm_road/: OSM 步行路網圖 (台北市、新北市、基隆市)

如需更新公車站點資料，需自行從 TDX 平台下載原始資料並修改 config.py 進行重新處理。


### Data License & Attribution / 資料授權與來源

本專案使用了多個開放資料來源，各資料遵循其原始授權條款：

1.  **Public Transport Data / 大眾運輸資料**
    * Source: [TDX 交通部運輸資料流通服務平臺](https://tdx.transportdata.tw/)
    * License: [Open Government Data License, version 1.0 (OGDL-Taiwan-1.0)](https://data.gov.tw/license)

2.  **Map Data & Walking Network / 地圖與路網資料**
    * Source: [OpenStreetMap](https://www.openstreetmap.org/)
    * License: This data is available under the Open Database License (ODbL).
    * Attribution: © OpenStreetMap contributors.