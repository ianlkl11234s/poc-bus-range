"""
FastAPI Backend for Bus Range Analysis
"""

import json
import sys
from contextlib import asynccontextmanager
from pathlib import Path

# Add backend directory to Python path for module imports
sys.path.insert(0, str(Path(__file__).parent))

from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sse_starlette.sse import EventSourceResponse
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from data_loader import data_loader
from accessibility import analyze_accessibility, analyze_station_coverage

# Rate limiter setup
limiter = Limiter(key_func=get_remote_address)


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
    title="Bus Range Analysis API",
    description="公車可達性分析 API",
    version="0.1.0",
    lifespan=lifespan,
)

# Rate limiter state
app.state.limiter = limiter


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    """Handle rate limit exceeded errors"""
    return JSONResponse(
        status_code=429,
        content={
            "error": "Rate limit exceeded",
            "message": "請求過於頻繁，請稍後再試 (Too many requests, please try again later)",
            "retry_after": exc.detail,
        },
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
        "stations_count": len(data_loader.stations),
        "routes_count": len(data_loader.route_to_stations),
    }


@app.get("/api/analyze")
@limiter.limit("45/minute")
async def analyze(
    request: Request,
    lat: float = Query(..., description="Latitude"),
    lng: float = Query(..., description="Longitude"),
    walk_time: int = Query(8, ge=1, le=20, description="Walk time in minutes"),
):
    """
    Analyze bus accessibility from a given point.

    Returns Server-Sent Events with analysis progress and results.
    """

    async def event_generator():
        for event_type, data in analyze_accessibility(lat, lng, walk_time):
            yield {
                "event": event_type,
                "data": json.dumps(data, ensure_ascii=False),
            }

    return EventSourceResponse(event_generator())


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


@app.get("/api/station/{station_uid}/coverage")
@limiter.limit("45/minute")
async def get_station_coverage(
    request: Request,
    station_uid: str,
    walk_time: int = Query(8, ge=1, le=20, description="Walk time in minutes"),
):
    """
    Calculate and return the coverage area for a specific station.
    Returns Server-Sent Events with analysis progress and results.
    """
    async def event_generator():
        for event_type, data in analyze_station_coverage(station_uid, walk_time):
            yield {
                "event": event_type,
                "data": json.dumps(data, ensure_ascii=False),
            }

    return EventSourceResponse(event_generator())


# Mount frontend static files (for Docker deployment)
# This must be after all API routes to avoid conflicts
frontend_dist_path = Path(__file__).parent.parent / "frontend" / "dist"
if frontend_dist_path.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dist_path), html=True), name="static")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
