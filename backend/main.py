"""
FastAPI Backend for Bus Range Analysis (Lite Version)
Station browser only - no coordinate analysis
"""

import sys
from contextlib import asynccontextmanager
from pathlib import Path

# Add backend directory to Python path for module imports
sys.path.insert(0, str(Path(__file__).parent))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from data_loader import data_loader


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load data on startup"""
    print("Starting up - loading data...", flush=True)
    try:
        data_loader.load_all()
        print("Data loaded successfully", flush=True)
    except Exception as e:
        print(f"Error loading data: {e}", flush=True)
        import traceback
        traceback.print_exc()
        print("Continuing without data - API will be limited", flush=True)
    yield
    print("Shutting down", flush=True)


app = FastAPI(
    title="Bus Station Browser API (Lite)",
    description="公車站點瀏覽 API (精簡版)",
    version="0.2.0-lite",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": "lite",
        "stations_count": len(data_loader.stations),
        "routes_count": len(data_loader.route_to_stations),
    }


@app.get("/api/station/{station_uid}")
async def get_station(station_uid: str):
    """Get station details"""
    station = data_loader.get_station(station_uid)
    if not station:
        return {"error": "Station not found"}
    return station


@app.get("/api/route/{route_uid}/stations")
async def get_route_stations(route_uid: str):
    """Get all stations on a route"""
    station_uids = data_loader.get_stations_by_route(route_uid)
    stations = []
    for uid in station_uids:
        station = data_loader.get_station(uid)
        if station:
            stations.append(station)
    return {"route_uid": route_uid, "stations": stations}


@app.get("/api/stations")
async def get_all_stations():
    """Get all stations with pre-calculated service areas for visualization"""
    stations_with_areas = []
    for uid, station in data_loader.stations.items():
        service_area = data_loader.station_service_areas.get(uid, {})
        stations_with_areas.append({
            "station_uid": uid,
            "station_name": station["station_name"],
            "lat": station["lat"],
            "lng": station["lng"],
            "route_count": len(station.get("routes", [])),
            "connected_stations": service_area.get("connected_stations", 0),
            "service_area_sqkm": service_area.get("service_area_sqkm", 0),
        })
    return {
        "count": len(stations_with_areas),
        "stations": stations_with_areas,
    }


# Mount frontend static files (for Docker deployment)
# This must be after all API routes to avoid conflicts
frontend_dist_path = Path(__file__).parent.parent / "frontend" / "dist"
if frontend_dist_path.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dist_path), html=True), name="static")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
