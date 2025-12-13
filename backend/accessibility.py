"""
Accessibility Calculator - Core analysis logic
"""

from typing import Dict, List, Any, Generator, Tuple
import geopandas as gpd
import networkx as nx
from shapely.geometry import Point, Polygon, MultiPolygon
from shapely.ops import unary_union

try:
    import osmnx as ox
except ImportError:
    raise ImportError("osmnx is required. Install with: pip install osmnx")

from config import DEFAULT_WALK_SPEED_KMH, CRS_WGS84, CRS_TWD97
from data_loader import data_loader


def calculate_walk_distance(walk_time_minutes: int, walk_speed_kmh: float = DEFAULT_WALK_SPEED_KMH) -> float:
    """Calculate walking distance in meters from time and speed"""
    return (walk_speed_kmh * 1000 / 60) * walk_time_minutes


def find_nearest_node(G: nx.MultiDiGraph, lng: float, lat: float) -> int:
    """Find nearest graph node to a coordinate"""
    return ox.distance.nearest_nodes(G, lng, lat)


def generate_isochrone(
    G: nx.MultiDiGraph,
    center_lng: float,
    center_lat: float,
    walk_time_minutes: int,
    walk_speed_kmh: float = DEFAULT_WALK_SPEED_KMH,
) -> Polygon:
    """
    Generate an isochrone polygon for walking distance from a point.

    Returns a convex hull of all reachable nodes within the walk time.
    """
    max_distance = calculate_walk_distance(walk_time_minutes, walk_speed_kmh)

    # Find center node
    center_node = find_nearest_node(G, center_lng, center_lat)

    # Get subgraph within walking distance
    subgraph = nx.ego_graph(G, center_node, radius=max_distance, distance="length")

    if subgraph.number_of_nodes() <= 2:
        # Not enough nodes, return a simple buffer
        center_point = Point(center_lng, center_lat)
        # Convert to projected CRS for accurate buffer
        gdf = gpd.GeoDataFrame(geometry=[center_point], crs=CRS_WGS84)
        gdf_proj = gdf.to_crs(CRS_TWD97)
        buffer = gdf_proj.geometry[0].buffer(max_distance)
        gdf_buffer = gpd.GeoDataFrame(geometry=[buffer], crs=CRS_TWD97)
        return gdf_buffer.to_crs(CRS_WGS84).geometry[0]

    # Convert to GeoDataFrame and create convex hull
    nodes_gdf, _ = ox.graph_to_gdfs(subgraph)
    isochrone_polygon = nodes_gdf.unary_union.convex_hull

    return isochrone_polygon


def find_stations_in_polygon(polygon: Polygon) -> List[str]:
    """Find all station UIDs within a polygon"""
    stations_gdf = data_loader.stations_gdf

    # Spatial query
    stations_in_polygon = stations_gdf[stations_gdf.geometry.within(polygon)]

    return stations_in_polygon.index.tolist()


def analyze_accessibility(
    lat: float,
    lng: float,
    walk_time_minutes: int = 8,
) -> Generator[Tuple[str, Dict[str, Any]], None, None]:
    """
    Main accessibility analysis generator.

    Yields (event_type, data) tuples for SSE streaming.
    """
    # Ensure data is loaded
    data_loader.load_all()

    G = data_loader.walk_graph
    if G is None:
        yield ("error", {"message": "Walk graph not loaded"})
        return

    yield ("status", {"text": f"開始分析座標 ({lat:.4f}, {lng:.4f})..."})

    # Step 1: Generate origin isochrone
    yield ("status", {"text": f"計算步行 {walk_time_minutes} 分鐘可達範圍..."})

    try:
        origin_isochrone = generate_isochrone(G, lng, lat, walk_time_minutes)
    except Exception as e:
        yield ("error", {"message": f"無法計算等時圈: {str(e)}"})
        return

    # Convert to GeoJSON-compatible format
    origin_coords = list(origin_isochrone.exterior.coords)

    yield ("layer_update", {
        "layer_id": "origin_isochrone",
        "layer_type": "PolygonLayer",
        "layer_name": "起點步行範圍",
        "data": [{"polygon": origin_coords}],
        "config": {
            "getFillColor": [39, 200, 245, 40],
            "getLineColor": [39, 200, 245, 200],
            "lineWidthMinPixels": 2,
        },
    })

    # Add input point marker
    yield ("layer_update", {
        "layer_id": "input_point",
        "layer_type": "ScatterplotLayer",
        "layer_name": "輸入點",
        "data": [{
            "position": [lng, lat],
            "name": "輸入座標",
            "info": f"({lat:.4f}, {lng:.4f})",
        }],
        "config": {
            "radiusMinPixels": 8,
            "radiusMaxPixels": 15,
        },
    })

    # Step 2: Find nearby stations
    yield ("status", {"text": "搜尋步行可達的公車站點..."})

    nearby_station_uids = find_stations_in_polygon(origin_isochrone)

    if not nearby_station_uids:
        yield ("status", {"text": "步行範圍內無公車站點"})
        yield ("stats_update", {
            "nearby_stations_count": 0,
            "reachable_routes_count": 0,
            "total_reachable_stations": 0,
            "coverage_area_sqkm": 0,
        })
        yield ("done", {"text": "分析完成（無可達站點）"})
        return

    yield ("status", {"text": f"找到 {len(nearby_station_uids)} 個步行可達站點"})

    # Add nearby stations layer
    nearby_stations_data = []
    for uid in nearby_station_uids:
        station = data_loader.get_station(uid)
        if station:
            nearby_stations_data.append({
                "position": [station["lng"], station["lat"]],
                "name": station["station_name"],
                "info": f"路線數: {len(station['routes'])}",
            })

    yield ("layer_update", {
        "layer_id": "nearby_stations",
        "layer_type": "ScatterplotLayer",
        "layer_name": "可步行到達站點",
        "data": nearby_stations_data,
        "config": {
            "radiusMinPixels": 5,
            "radiusMaxPixels": 10,
        },
    })

    # Step 3: Collect all reachable routes
    yield ("status", {"text": "收集可搭乘的公車路線..."})

    reachable_routes = set()
    for uid in nearby_station_uids:
        routes = data_loader.get_routes_by_station(uid)
        reachable_routes.update(routes)

    yield ("status", {"text": f"可搭乘 {len(reachable_routes)} 條公車路線"})

    # Step 4: Find all stations on these routes
    yield ("status", {"text": "計算公車沿線所有站點..."})

    all_reachable_station_uids = set()
    for route_uid in reachable_routes:
        stations_on_route = data_loader.get_stations_by_route(route_uid)
        all_reachable_station_uids.update(stations_on_route)

    yield ("status", {"text": f"公車可達站點共 {len(all_reachable_station_uids)} 個"})

    # Add reachable stations layer (excluding nearby ones to avoid overlap)
    other_stations_uids = all_reachable_station_uids - set(nearby_station_uids)
    reachable_stations_data = []
    for uid in other_stations_uids:
        station = data_loader.get_station(uid)
        if station:
            reachable_stations_data.append({
                "position": [station["lng"], station["lat"]],
                "name": station["station_name"],
                "info": f"路線數: {len(station['routes'])}",
            })

    yield ("layer_update", {
        "layer_id": "reachable_stations",
        "layer_type": "ScatterplotLayer",
        "layer_name": "公車可達站點",
        "data": reachable_stations_data,
        "config": {
            "radiusMinPixels": 3,
            "radiusMaxPixels": 6,
        },
    })

    # Step 5: Calculate total coverage (isochrones for all reachable stations)
    yield ("status", {"text": "計算總可達範圍（這可能需要一些時間）..."})

    # For performance, we'll use a simplified approach:
    # Buffer each station point by walk distance instead of full isochrone
    walk_distance = calculate_walk_distance(walk_time_minutes)

    station_points = []
    for uid in all_reachable_station_uids:
        station = data_loader.get_station(uid)
        if station:
            station_points.append(Point(station["lng"], station["lat"]))

    if station_points:
        # Create GeoDataFrame and buffer in projected CRS
        gdf = gpd.GeoDataFrame(geometry=station_points, crs=CRS_WGS84)
        gdf_proj = gdf.to_crs(CRS_TWD97)

        # Buffer all points
        gdf_proj["geometry"] = gdf_proj.geometry.buffer(walk_distance)

        # Union all buffers
        total_coverage_proj = unary_union(gdf_proj.geometry)

        # Convert back to WGS84
        gdf_coverage = gpd.GeoDataFrame(geometry=[total_coverage_proj], crs=CRS_TWD97)
        gdf_coverage_wgs84 = gdf_coverage.to_crs(CRS_WGS84)
        total_coverage = gdf_coverage_wgs84.geometry[0]

        # Calculate area in km²
        coverage_area_sqkm = total_coverage_proj.area / 1_000_000

        # Simplify for visualization (reduce point count)
        # Use larger tolerance for better performance (0.004 ≈ ~400m for smoother rendering)
        total_coverage_simplified = total_coverage.simplify(0.004, preserve_topology=True)

        # Convert to coordinate list(s) - handle both Polygon and MultiPolygon
        coverage_data = []
        if isinstance(total_coverage_simplified, MultiPolygon):
            # Sort by area and take only the largest polygons (max 20 for performance)
            sorted_polys = sorted(total_coverage_simplified.geoms, key=lambda p: p.area, reverse=True)
            for poly in sorted_polys[:20]:
                if poly.area > 0.0005:  # Filter out small polygons more aggressively
                    coords = list(poly.exterior.coords)
                    # Limit max points per polygon for performance
                    if len(coords) > 200:
                        coords = coords[::len(coords)//200 + 1]
                    coverage_data.append({"polygon": coords})
        else:
            coords = list(total_coverage_simplified.exterior.coords)
            if len(coords) > 300:
                coords = coords[::len(coords)//300 + 1]
            coverage_data.append({"polygon": coords})

        yield ("layer_update", {
            "layer_id": "total_coverage",
            "layer_type": "PolygonLayer",
            "layer_name": "總可達範圍",
            "data": coverage_data,
            "config": {
                "getFillColor": [76, 175, 80, 30],
                "getLineColor": [76, 175, 80, 150],
                "lineWidthMinPixels": 2,
            },
        })
    else:
        coverage_area_sqkm = 0

    # Final stats
    yield ("stats_update", {
        "nearby_stations_count": len(nearby_station_uids),
        "reachable_routes_count": len(reachable_routes),
        "total_reachable_stations": len(all_reachable_station_uids),
        "coverage_area_sqkm": coverage_area_sqkm,
    })

    yield ("done", {"text": "分析完成"})


def analyze_station_coverage(
    station_uid: str,
    walk_time_minutes: int = 8,
) -> Generator[Tuple[str, Dict[str, Any]], None, None]:
    """
    Analyze coverage area for a specific station.

    Similar to analyze_accessibility but starts from a station instead of coordinates.
    """
    # Ensure data is loaded
    data_loader.load_all()

    station = data_loader.get_station(station_uid)
    if not station:
        yield ("error", {"message": f"找不到站點: {station_uid}"})
        return

    yield ("status", {"text": f"分析站點: {station['station_name']}..."})

    # Get station coordinates
    lat = station["lat"]
    lng = station["lng"]

    # Add selected station marker
    yield ("layer_update", {
        "layer_id": "selected_station",
        "layer_type": "ScatterplotLayer",
        "layer_name": "選取站點",
        "data": [{
            "position": [lng, lat],
            "name": station["station_name"],
            "info": f"UID: {station_uid}",
        }],
        "config": {
            "radiusMinPixels": 10,
            "radiusMaxPixels": 20,
        },
    })

    # Get all routes from this station
    routes = station.get("routes", [])
    yield ("status", {"text": f"該站有 {len(routes)} 條路線經過"})

    if not routes:
        yield ("stats_update", {
            "station_name": station["station_name"],
            "route_count": 0,
            "reachable_stations": 0,
            "coverage_area_sqkm": 0,
        })
        yield ("done", {"text": "分析完成（無路線經過）"})
        return

    # Find all stations reachable via these routes
    yield ("status", {"text": "搜尋所有可達站點..."})

    all_reachable_station_uids = set()
    for route_uid in routes:
        stations_on_route = data_loader.get_stations_by_route(route_uid)
        all_reachable_station_uids.update(stations_on_route)

    yield ("status", {"text": f"可達站點共 {len(all_reachable_station_uids)} 個"})

    # Note: Skip reachable stations scatter layer for better performance
    # The coverage polygon already shows the reachable area visually

    # Calculate total coverage
    yield ("status", {"text": "計算總可達範圍..."})

    walk_distance = calculate_walk_distance(walk_time_minutes)

    station_points = []
    for uid in all_reachable_station_uids:
        s = data_loader.get_station(uid)
        if s:
            station_points.append(Point(s["lng"], s["lat"]))

    if station_points:
        gdf = gpd.GeoDataFrame(geometry=station_points, crs=CRS_WGS84)
        gdf_proj = gdf.to_crs(CRS_TWD97)
        gdf_proj["geometry"] = gdf_proj.geometry.buffer(walk_distance)

        total_coverage_proj = unary_union(gdf_proj.geometry)

        gdf_coverage = gpd.GeoDataFrame(geometry=[total_coverage_proj], crs=CRS_TWD97)
        gdf_coverage_wgs84 = gdf_coverage.to_crs(CRS_WGS84)
        total_coverage = gdf_coverage_wgs84.geometry[0]

        coverage_area_sqkm = total_coverage_proj.area / 1_000_000

        # Simplify for visualization (0.004 ≈ ~400m tolerance for better performance)
        total_coverage_simplified = total_coverage.simplify(0.004, preserve_topology=True)

        coverage_data = []
        if isinstance(total_coverage_simplified, MultiPolygon):
            # Sort by area and take only the largest polygons (max 20 for performance)
            sorted_polys = sorted(total_coverage_simplified.geoms, key=lambda p: p.area, reverse=True)
            for poly in sorted_polys[:20]:
                if poly.area > 0.0005:
                    coords = list(poly.exterior.coords)
                    if len(coords) > 200:
                        coords = coords[::len(coords)//200 + 1]
                    coverage_data.append({"polygon": coords})
        else:
            coords = list(total_coverage_simplified.exterior.coords)
            if len(coords) > 300:
                coords = coords[::len(coords)//300 + 1]
            coverage_data.append({"polygon": coords})

        yield ("layer_update", {
            "layer_id": "total_coverage",
            "layer_type": "PolygonLayer",
            "layer_name": "總可達範圍",
            "data": coverage_data,
            "config": {
                "getFillColor": [76, 175, 80, 30],
                "getLineColor": [76, 175, 80, 150],
                "lineWidthMinPixels": 2,
            },
        })
    else:
        coverage_area_sqkm = 0

    # Final stats
    yield ("stats_update", {
        "station_name": station["station_name"],
        "route_count": len(routes),
        "reachable_stations": len(all_reachable_station_uids),
        "coverage_area_sqkm": coverage_area_sqkm,
    })

    yield ("done", {"text": "分析完成"})
