#!/usr/bin/env python3
"""
計算所有公車站點的可服務面積

執行方式:
    cd poc-bus-range
    python scripts/calculate_station_service_areas.py

輸出:
    data/preprocessed/station_service_areas.json
"""

import json
import time
import sys
from pathlib import Path

# 確保可以 import 專案模組
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root / "backend"))

import geopandas as gpd
from shapely.geometry import Point
from shapely.ops import unary_union


def main():
    # 載入資料
    preprocessed_dir = project_root / "data" / "preprocessed"

    print("載入站點資料...")
    with open(preprocessed_dir / "stations_index.json", "r", encoding="utf-8") as f:
        stations = json.load(f)

    with open(preprocessed_dir / "route_stations_index.json", "r", encoding="utf-8") as f:
        route_to_stations = json.load(f)

    print(f"  站點數: {len(stations)}")
    print(f"  路線數: {len(route_to_stations)}")

    # 參數
    WALK_TIME_MINUTES = 8
    WALK_SPEED_KMH = 5.0
    WALK_DISTANCE_M = (WALK_SPEED_KMH * 1000 / 60) * WALK_TIME_MINUTES
    print(f"  步行距離: {WALK_DISTANCE_M:.0f} 公尺 ({WALK_TIME_MINUTES} 分鐘)")

    def calculate_service_area(station_uid):
        """計算單一站點的可服務面積"""
        station = stations[station_uid]
        routes = station.get("routes", [])

        # 找所有可連接的站點
        connected_uids = set()
        for route_uid in routes:
            if route_uid in route_to_stations:
                connected_uids.update(route_to_stations[route_uid])

        if not connected_uids:
            return 0, 0

        # 建立所有站點的 buffer
        points = []
        for uid in connected_uids:
            s = stations.get(uid)
            if s:
                points.append(Point(s["lng"], s["lat"]))

        if not points:
            return 0, 0

        # 轉換到投影座標系計算
        gdf = gpd.GeoDataFrame(geometry=points, crs="EPSG:4326")
        gdf_proj = gdf.to_crs("EPSG:3826")  # TWD97
        gdf_proj["geometry"] = gdf_proj.geometry.buffer(WALK_DISTANCE_M)

        # 合併並計算面積
        union = unary_union(gdf_proj.geometry)
        area_sqkm = union.area / 1_000_000

        return area_sqkm, len(connected_uids)

    # 計算所有站點
    print(f"\n開始計算 {len(stations)} 個站點的可服務面積...")
    start = time.time()

    results = []
    for i, (uid, station) in enumerate(stations.items()):
        area, connected = calculate_service_area(uid)
        results.append({
            "station_uid": uid,
            "station_name": station["station_name"],
            "lat": station["lat"],
            "lng": station["lng"],
            "route_count": len(station.get("routes", [])),
            "connected_stations": connected,
            "service_area_sqkm": round(area, 2),
        })

        if (i + 1) % 2000 == 0:
            elapsed = time.time() - start
            remaining = elapsed / (i + 1) * (len(stations) - i - 1)
            print(f"  已完成 {i+1}/{len(stations)} ({elapsed:.1f}s, 預估剩餘 {remaining:.0f}s)")

    total_time = time.time() - start
    print(f"\n計算完成！總耗時: {total_time:.1f} 秒")

    # 統計分析
    areas = [r["service_area_sqkm"] for r in results]
    print(f"\n========== 統計結果 ==========")
    print(f"\n可服務面積統計 (km²):")
    print(f"  最小: {min(areas):.2f}")
    print(f"  最大: {max(areas):.2f}")
    print(f"  平均: {sum(areas)/len(areas):.2f}")
    sorted_areas = sorted(areas)
    print(f"  中位數: {sorted_areas[len(areas)//2]:.2f}")

    # Top 10 最大服務面積
    print(f"\n服務面積 Top 10:")
    top10 = sorted(results, key=lambda x: -x["service_area_sqkm"])[:10]
    for i, r in enumerate(top10, 1):
        print(f"  {i}. {r['station_name']}: {r['service_area_sqkm']:.2f} km² "
              f"({r['route_count']} 路線, {r['connected_stations']} 連接站)")

    # Bottom 10 最小服務面積 (排除0)
    print(f"\n服務面積最小的 10 站 (非零):")
    non_zero = [r for r in results if r["service_area_sqkm"] > 0]
    bottom10 = sorted(non_zero, key=lambda x: x["service_area_sqkm"])[:10]
    for i, r in enumerate(bottom10, 1):
        print(f"  {i}. {r['station_name']}: {r['service_area_sqkm']:.2f} km² ({r['route_count']} 路線)")

    # 面積分布
    print(f"\n面積分布:")
    ranges = [(0, 10), (10, 30), (30, 50), (50, 100), (100, 200), (200, 500)]
    for low, high in ranges:
        count = len([a for a in areas if low <= a < high])
        pct = count / len(areas) * 100
        print(f"  {low:3d}-{high:3d} km²: {count:5d} 站 ({pct:5.1f}%)")

    # 儲存結果
    output_path = preprocessed_dir / "station_service_areas.json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    print(f"\n結果已儲存至: {output_path}")

    # 額外輸出摘要檔
    summary = {
        "total_stations": len(results),
        "calculation_time_seconds": round(total_time, 1),
        "walk_time_minutes": WALK_TIME_MINUTES,
        "walk_distance_meters": WALK_DISTANCE_M,
        "stats": {
            "min_area_sqkm": min(areas),
            "max_area_sqkm": max(areas),
            "avg_area_sqkm": round(sum(areas)/len(areas), 2),
            "median_area_sqkm": sorted_areas[len(areas)//2],
        },
        "top10": top10,
        "bottom10": bottom10,
    }
    summary_path = preprocessed_dir / "station_service_areas_summary.json"
    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print(f"摘要已儲存至: {summary_path}")


if __name__ == "__main__":
    main()
