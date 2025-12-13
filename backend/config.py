"""
Configuration for Bus Range Analysis Backend (Lite Version)
"""

from pathlib import Path

# Base paths
PROJECT_ROOT = Path(__file__).parent.parent
BACKEND_ROOT = Path(__file__).parent
DATA_ROOT = PROJECT_ROOT / "data"

# Preprocessed data paths
PREPROCESSED_ROOT = DATA_ROOT / "preprocessed"
STATIONS_INDEX_PATH = PREPROCESSED_ROOT / "stations_index.json"
ROUTE_STATIONS_INDEX_PATH = PREPROCESSED_ROOT / "route_stations_index.json"
STATIONS_GEODATAFRAME_PATH = PREPROCESSED_ROOT / "stations.geojson"

# Coordinate systems
CRS_WGS84 = "EPSG:4326"
CRS_TWD97 = "EPSG:3826"
