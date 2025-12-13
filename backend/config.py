"""
Configuration for Bus Range Analysis
"""

from pathlib import Path

# Base paths
PROJECT_ROOT = Path(__file__).parent.parent
BACKEND_ROOT = Path(__file__).parent
DATA_ROOT = PROJECT_ROOT / "data"

# Raw data paths (included in project for standalone deployment)
RAW_DATA_ROOT = DATA_ROOT / "raw"
OSM_WALK_GRAPH_TAIPEI = RAW_DATA_ROOT / "osm_road/taipei/taipei_walk_graph.pkl"
OSM_WALK_GRAPH_NEW_TAIPEI = RAW_DATA_ROOT / "osm_road/new_taipei/new_taipei_walk_graph.pkl"
OSM_WALK_GRAPH_KEELUNG = RAW_DATA_ROOT / "osm_road/keelung/keelung_walk_graph.pkl"

# Legacy: Original source data path (for regenerating preprocessed data)
# SOURCE_DATA_ROOT = Path("/Users/migu/Desktop/資料庫/gen_ai_try/ichef_工作用/GIS/taipei-gis-analytics")
# BUS_STATIONS_RAW = SOURCE_DATA_ROOT / "data/raw/tdx/bus_stations/tri_city_bus_stations_raw_20251130.json"

# Preprocessed data paths
PREPROCESSED_ROOT = DATA_ROOT / "preprocessed"
STATIONS_INDEX_PATH = PREPROCESSED_ROOT / "stations_index.json"
ROUTE_STATIONS_INDEX_PATH = PREPROCESSED_ROOT / "route_stations_index.json"
STATIONS_GEODATAFRAME_PATH = PREPROCESSED_ROOT / "stations.geojson"

# Analysis parameters
DEFAULT_WALK_TIME_MINUTES = 8
DEFAULT_WALK_SPEED_KMH = 5.0  # 5 km/h walking speed

# Coordinate systems
CRS_WGS84 = "EPSG:4326"
CRS_TWD97 = "EPSG:3826"
