# 公車站點瀏覽 (Bus Station Browser) - Lite 版本

瀏覽雙北及基隆地區公車站點及其服務範圍統計資料。

這是精簡版，僅包含站點瀏覽功能。完整版（含座標分析功能）請參考 main 分支。

## 功能

- 站點瀏覽: 瀏覽所有公車站點及其服務範圍統計資料
- 服務面積視覺化: 以顏色區分站點服務範圍大小

## Lite 版本說明

此版本移除了以下功能以大幅降低記憶體需求：
- 座標分析功能（需要步行路網資料約 600-700MB）
- 步行等時圈計算

**記憶體需求比較**：
- 完整版 (main): 約 1.16 GB
- 精簡版 (lite): 約 500 MB

## 資料來源

- 公車站點資料: TDX 公共運輸資料平台 (2024/11/30 版本)

## 專案結構

```
poc-bus-range/
├── backend/
│   ├── main.py             # FastAPI 後端主程式
│   ├── config.py           # 設定檔
│   ├── data_loader.py      # 資料載入模組
│   └── requirements.txt    # Python 依賴
├── frontend/
│   ├── src/
│   │   ├── App.tsx         # 主應用程式
│   │   ├── components/     # React 元件
│   │   ├── pages/          # 頁面元件 (StationBrowser, About)
│   │   ├── store/          # Zustand 狀態管理
│   │   ├── types/          # TypeScript 型別定義
│   │   └── utils/          # 工具函式
│   ├── package.json
│   └── vite.config.ts
├── data/
│   └── preprocessed/       # 預處理資料 (已包含於專案中)
│       ├── stations_index.json
│       ├── route_stations_index.json
│       ├── stations.geojson
│       └── station_service_areas.json
└── Dockerfile
```

## 系統需求

- Python 3.10+
- Node.js 18+
- 約 512MB 可用記憶體

## 安裝與啟動

### 後端 (Backend)

```bash
cd poc-bus-range

# 建立虛擬環境
python -m venv venv
source venv/bin/activate  # macOS/Linux

# 安裝依賴
cd backend
pip install -r requirements.txt

# 啟動服務
python main.py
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

### GET /api/stations

取得所有站點及其服務範圍統計資料。

### GET /api/station/{station_uid}

取得指定站點詳細資料。

### GET /api/route/{route_uid}/stations

取得指定路線的所有站點。

## 技術棧

### 後端
- FastAPI - Web 框架
- GeoPandas - 空間資料處理
- Shapely - 幾何運算

### 前端
- React 19 - UI 框架
- TypeScript - 型別安全
- Deck.gl - 地圖視覺化
- MapLibre GL - 底圖渲染
- Zustand - 狀態管理
- Vite - 建置工具


### Data License & Attribution / 資料授權與來源

本專案使用了多個開放資料來源，各資料遵循其原始授權條款：

1.  **Public Transport Data / 大眾運輸資料**
    * Source: [TDX 交通部運輸資料流通服務平臺](https://tdx.transportdata.tw/)
    * License: [Open Government Data License, version 1.0 (OGDL-Taiwan-1.0)](https://data.gov.tw/license)
