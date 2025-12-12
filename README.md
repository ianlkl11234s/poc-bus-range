# 公車可達性分析 (Bus Transit Accessibility Analysis)

輸入座標點位，計算步行可達的公車站點，以及透過這些公車路線可達的所有站點範圍。

## 功能

- 輸入任意座標點
- 計算步行 N 分鐘可達的公車站點
- 找出所有經過這些站點的公車路線
- 計算沿線所有站點的步行可達範圍
- 視覺化呈現總可達範圍

## 資料來源

- 公車站點資料: TDX 公共運輸資料平台
- 步行路網: OpenStreetMap

## 專案結構

```
poc-bus-range/
├── backend/
│   ├── main.py           # FastAPI 後端主程式
│   ├── config.py         # 設定檔
│   ├── data_loader.py    # 資料載入模組
│   ├── accessibility.py  # 可達性計算核心邏輯
│   └── requirements.txt  # Python 依賴
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/   # React 元件
│   │   ├── hooks/        # Custom hooks (SSE)
│   │   ├── pages/        # 頁面元件
│   │   ├── store/        # Zustand 狀態管理
│   │   ├── types/        # TypeScript 型別
│   │   └── utils/        # 工具函式
│   └── package.json
├── data/
│   └── preprocessed/     # 預處理資料 (自動產生)
└── scripts/
    ├── start_backend.sh
    └── start_frontend.sh
```

## 安裝與啟動

### 後端 (Backend)

```bash
# 建立虛擬環境
cd poc-bus-range
python -m venv venv
source venv/bin/activate  # macOS/Linux
# venv\Scripts\activate  # Windows

# 安裝依賴
cd backend
pip install -r requirements.txt

# 啟動服務
python main.py
# 或使用 uvicorn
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

## API 端點

### GET /api/analyze

執行可達性分析，回傳 Server-Sent Events (SSE)。

**參數:**
- `lat` (float): 緯度
- `lng` (float): 經度
- `walk_time` (int, optional): 步行時間（分鐘），預設 8

**事件類型:**
- `status`: 狀態訊息
- `layer_update`: 圖層更新
- `stats_update`: 統計數據
- `done`: 完成
- `error`: 錯誤

### GET /api/health

健康檢查端點。

### GET /api/station/{station_uid}

取得站點詳細資料。

### GET /api/route/{route_uid}/stations

取得路線所有站點。

## 技術棧

### 後端
- FastAPI
- OSMnx (路網分析)
- GeoPandas (空間資料處理)
- NetworkX (圖形計算)
- SSE-Starlette (Server-Sent Events)

### 前端
- React 19
- TypeScript
- Deck.gl (地圖視覺化)
- MapLibre GL (底圖)
- Zustand (狀態管理)
- Vite (建置工具)

## 資料預處理

首次啟動時，後端會自動從 `taipei-gis-analytics` 專案讀取原始資料並建立索引：

1. `stations_index.json`: 站點資訊索引
2. `route_stations_index.json`: 路線-站點對應索引
3. `stations.geojson`: 站點 GeoDataFrame

這些預處理檔案會儲存在 `data/preprocessed/` 目錄下，之後啟動會直接讀取。

## 分析流程

1. **輸入座標** → 接收使用者輸入的經緯度
2. **計算起點等時圈** → 使用 OSM 路網計算步行 N 分鐘可達範圍
3. **搜尋可達站點** → 空間查詢找出等時圈內的公車站點
4. **收集路線** → 取得這些站點的所有公車路線
5. **展開沿線站點** → 找出這些路線經過的所有站點
6. **計算總覆蓋範圍** → 對所有可達站點計算步行等時圈並合併
7. **輸出結果** → 回傳圖層和統計數據

## 效能考量

- 使用 convex hull 簡化等時圈計算
- 使用 buffer 近似個別站點的可達範圍
- 預處理資料減少啟動時間
- 空間索引加速查詢

## License

MIT
