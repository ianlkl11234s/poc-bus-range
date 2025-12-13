"""
Data Loader - Load and preprocess bus station data (Lite Version)
Station data only - no walk graph
"""

import json
from pathlib import Path
from typing import Dict, List, Any, Optional

import geopandas as gpd
import pandas as pd
from shapely.geometry import Point

from config import (
    PREPROCESSED_ROOT,
    STATIONS_INDEX_PATH,
    ROUTE_STATIONS_INDEX_PATH,
    STATIONS_GEODATAFRAME_PATH,
    CRS_WGS84,
)


class DataLoader:
    """Load and manage bus station data (Lite version - no walk graph)"""

    def __init__(self):
        self.stations: Dict[str, Dict[str, Any]] = {}
        self.route_to_stations: Dict[str, List[str]] = {}
        self.stations_gdf: Optional[gpd.GeoDataFrame] = None
        self.station_service_areas: Dict[str, Dict[str, Any]] = {}
        self._loaded = False

    def load_all(self, force_reload: bool = False) -> None:
        """Load all data (from preprocessed if available)"""
        import sys

        if self._loaded and not force_reload:
            return

        print("=" * 50, flush=True)
        print("Starting data loading (Lite version)...", flush=True)
        print(f"  Working directory: {Path.cwd()}", flush=True)
        print(f"  PREPROCESSED_ROOT: {PREPROCESSED_ROOT}", flush=True)
        print(f"  PREPROCESSED_ROOT exists: {PREPROCESSED_ROOT.exists()}", flush=True)

        try:
            # Check if preprocessed data exists
            if self._preprocessed_exists() and not force_reload:
                print("Loading from preprocessed data...", flush=True)
                self._load_preprocessed()
                print("  Preprocessed data loaded successfully", flush=True)
            else:
                print("Building indices from raw data...", flush=True)
                self._build_from_raw()
                self._save_preprocessed()

            # Load service areas if available
            print("Loading service areas...", flush=True)
            self._load_service_areas()

            self._loaded = True
            print("=" * 50, flush=True)
            print(f"Data loaded successfully: {len(self.stations)} stations, {len(self.route_to_stations)} routes", flush=True)

        except Exception as e:
            print(f"Error during data loading: {e}", file=sys.stderr, flush=True)
            import traceback
            traceback.print_exc()
            raise

    def _preprocessed_exists(self) -> bool:
        """Check if preprocessed data files exist"""
        return (
            STATIONS_INDEX_PATH.exists()
            and ROUTE_STATIONS_INDEX_PATH.exists()
            and STATIONS_GEODATAFRAME_PATH.exists()
        )

    def _load_preprocessed(self) -> None:
        """Load preprocessed index files"""
        with open(STATIONS_INDEX_PATH, "r", encoding="utf-8") as f:
            self.stations = json.load(f)

        with open(ROUTE_STATIONS_INDEX_PATH, "r", encoding="utf-8") as f:
            self.route_to_stations = json.load(f)

        self.stations_gdf = gpd.read_file(STATIONS_GEODATAFRAME_PATH)
        self.stations_gdf = self.stations_gdf.set_index("station_uid")

    def _build_from_raw(self) -> None:
        """Build indices from raw bus station data

        Note: This method requires raw TDX data which is not included in the repository.
        The preprocessed data files should be used instead.
        """
        raise FileNotFoundError(
            "Raw bus station data is not included in this repository. "
            "Please ensure preprocessed data exists in data/preprocessed/ or "
            "provide raw TDX data and update config.py accordingly."
        )

    def _save_preprocessed(self) -> None:
        """Save preprocessed data"""
        PREPROCESSED_ROOT.mkdir(parents=True, exist_ok=True)

        with open(STATIONS_INDEX_PATH, "w", encoding="utf-8") as f:
            json.dump(self.stations, f, ensure_ascii=False, indent=2)

        with open(ROUTE_STATIONS_INDEX_PATH, "w", encoding="utf-8") as f:
            json.dump(self.route_to_stations, f, ensure_ascii=False, indent=2)

        # Reset index for saving
        gdf_to_save = self.stations_gdf.reset_index()
        gdf_to_save.to_file(STATIONS_GEODATAFRAME_PATH, driver="GeoJSON")

        print(f"Preprocessed data saved to {PREPROCESSED_ROOT}")

    def _load_service_areas(self) -> None:
        """Load pre-calculated service areas if available"""
        service_areas_path = PREPROCESSED_ROOT / "station_service_areas.json"
        if service_areas_path.exists():
            print("  Loading pre-calculated service areas...", flush=True)
            with open(service_areas_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            # Index by station_uid
            for item in data:
                self.station_service_areas[item["station_uid"]] = item
            print(f"  Loaded {len(self.station_service_areas)} service area records", flush=True)
        else:
            print("  Service areas not found (optional)", flush=True)

    def get_station(self, station_uid: str) -> Optional[Dict[str, Any]]:
        """Get station info by UID"""
        return self.stations.get(station_uid)

    def get_stations_by_route(self, route_uid: str) -> List[str]:
        """Get all station UIDs for a route"""
        return self.route_to_stations.get(route_uid, [])

    def get_routes_by_station(self, station_uid: str) -> List[str]:
        """Get all route UIDs for a station"""
        station = self.stations.get(station_uid)
        return station["routes"] if station else []


# Global data loader instance
data_loader = DataLoader()
