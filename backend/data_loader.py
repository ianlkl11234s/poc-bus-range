"""
Data Loader - Load and preprocess bus station data
"""

import json
import pickle
from pathlib import Path
from typing import Dict, List, Any, Optional

import geopandas as gpd
import networkx as nx
import pandas as pd
from shapely.geometry import Point

from config import (
    OSM_WALK_GRAPH_TAIPEI,
    OSM_WALK_GRAPH_NEW_TAIPEI,
    OSM_WALK_GRAPH_KEELUNG,
    PREPROCESSED_ROOT,
    STATIONS_INDEX_PATH,
    ROUTE_STATIONS_INDEX_PATH,
    STATIONS_GEODATAFRAME_PATH,
    CRS_WGS84,
)


class DataLoader:
    """Load and manage bus station and road network data"""

    def __init__(self):
        self.stations: Dict[str, Dict[str, Any]] = {}
        self.route_to_stations: Dict[str, List[str]] = {}
        self.stations_gdf: Optional[gpd.GeoDataFrame] = None
        self.walk_graph: Optional[nx.MultiDiGraph] = None
        self.station_service_areas: Dict[str, Dict[str, Any]] = {}  # Pre-calculated service areas
        self._loaded = False

    def load_all(self, force_reload: bool = False) -> None:
        """Load all data (from preprocessed if available)"""
        if self._loaded and not force_reload:
            return

        # Check if preprocessed data exists
        if self._preprocessed_exists() and not force_reload:
            print("Loading from preprocessed data...")
            self._load_preprocessed()
        else:
            print("Building indices from raw data...")
            self._build_from_raw()
            self._save_preprocessed()

        # Load walk graph
        print("Loading OSM walk graph...")
        self._load_walk_graph()

        # Load service areas if available
        self._load_service_areas()

        self._loaded = True
        print(f"Data loaded: {len(self.stations)} stations, {len(self.route_to_stations)} routes")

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

        stations_list = []

        for station in raw_data["data"]:
            station_uid = station["StationUID"]
            station_name = station["StationName"].get("Zh_tw", "")
            pos = station["StationPosition"]
            lat = pos["PositionLat"]
            lng = pos["PositionLon"]

            # Collect routes from stops
            routes = []
            for stop in station.get("Stops", []):
                route_uid = stop["RouteUID"]
                routes.append(route_uid)

                # Build reverse index
                if route_uid not in self.route_to_stations:
                    self.route_to_stations[route_uid] = []
                if station_uid not in self.route_to_stations[route_uid]:
                    self.route_to_stations[route_uid].append(station_uid)

            # Store station info
            self.stations[station_uid] = {
                "station_uid": station_uid,
                "station_name": station_name,
                "lat": lat,
                "lng": lng,
                "routes": list(set(routes)),
                "stop_count": len(station.get("Stops", [])),
            }

            stations_list.append({
                "station_uid": station_uid,
                "station_name": station_name,
                "lat": lat,
                "lng": lng,
                "route_count": len(set(routes)),
                "stop_count": len(station.get("Stops", [])),
                "geometry": Point(lng, lat),
            })

        # Create GeoDataFrame
        self.stations_gdf = gpd.GeoDataFrame(stations_list, crs=CRS_WGS84)
        self.stations_gdf = self.stations_gdf.set_index("station_uid")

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

    def _load_walk_graph(self) -> None:
        """Load and merge OSM walk graphs"""
        graphs = []

        for graph_path in [OSM_WALK_GRAPH_TAIPEI, OSM_WALK_GRAPH_NEW_TAIPEI, OSM_WALK_GRAPH_KEELUNG]:
            if graph_path.exists():
                print(f"  Loading {graph_path.name}...")
                with open(graph_path, "rb") as f:
                    G = pickle.load(f)
                    graphs.append(G)
            else:
                print(f"  Warning: {graph_path} not found")

        if graphs:
            # Compose all graphs into one
            if len(graphs) == 1:
                self.walk_graph = graphs[0]
            else:
                print("  Composing graphs...")
                self.walk_graph = nx.compose_all(graphs)

            print(f"  Walk graph: {self.walk_graph.number_of_nodes()} nodes, {self.walk_graph.number_of_edges()} edges")
        else:
            raise FileNotFoundError("No OSM walk graph found")

    def _load_service_areas(self) -> None:
        """Load pre-calculated service areas if available"""
        service_areas_path = PREPROCESSED_ROOT / "station_service_areas.json"
        if service_areas_path.exists():
            print("Loading pre-calculated service areas...")
            with open(service_areas_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            # Index by station_uid
            for item in data:
                self.station_service_areas[item["station_uid"]] = item
            print(f"  Loaded {len(self.station_service_areas)} service area records")
        else:
            print("  Service areas not found (run calculate_station_service_areas.py)")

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
