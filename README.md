# Taipei Bus Reach

**Pick a spot in Greater Taipei and see how far you can get by walking and then taking one bus.**

The app finds the bus stops you can walk to, then every stop on the routes that serve them. It draws the area around all of those stops. The interface is in Chinese.

**English** · [繁體中文](README.zh-TW.md) · [Report a problem](https://github.com/ianlkl11234s/poc-bus-range/issues)

This is a proof of concept (a small test of an idea), and it has no public website.

## What you can do

- **Analyze a spot**: click the map or type coordinates, and set a walking time of 1 to 20 minutes.
- **Read the result**: the number of nearby stops, routes and reachable stops, and the size of the area.
- **Browse stops**: about 16,000 stop records, colored by how large an area each one reaches.
- **Compare two stops**: select both to see their areas together.

## Before you use it

- **It is a rough estimate.** It does not count waiting time, timetables, travel direction or transfers.
- **Areas are simplified.** The first walking area is the outline around the reachable streets. Around each bus stop, the app draws a circle in a straight line, not along streets.
- **The data is old.** The bus stop data is dated 30 November 2025 and does not update.
- **It covers Greater Taipei.** The walking maps are for Taipei, New Taipei and Keelung.

Use it for exploring, not for important decisions.

## Where the data comes from

| Data | Source | Terms |
|---|---|---|
| Bus stops and routes | [TDX](https://tdx.transportdata.tw/), Ministry of Transportation and Communications | [Open Government Data License, version 1.0](https://data.gov.tw/license) |
| Walking network | [OpenStreetMap](https://www.openstreetmap.org/), © OpenStreetMap contributors | Open Database License (ODbL) |
| Base map | CARTO | CARTO's terms |

## How it works

- **Walk along streets, not in a circle**: a circle would ignore how streets connect. For your starting spot, the app [adds up street lengths in the walking network](backend/accessibility.py), then draws the outline of what you can reach.
- **Measure in metres**: longitude and latitude are angles, not distances. The app [converts to TWD97](backend/accessibility.py), Taiwan's metre-based map grid, before it draws circles around stops, merges them and measures the area.
- **Draw a lighter shape**: a merged area has too many points to draw quickly. The app [simplifies the outline and keeps at most 30 of the largest pieces](backend/accessibility.py). It measures the area before simplifying.
- **Show results as they arrive**: the calculation takes a while. The server [sends each map layer as soon as it is ready](frontend/src/hooks/useSSE.ts), using server-sent events (messages pushed over one open connection).
- **Work out stop colors ahead of time**: calculating about 16,000 stops on page load would be too slow. A script [computes each area once](scripts/calculate_station_service_areas.py), for an 8-minute walk, and saves the results.

## Run it on your computer

You need Python 3.10 or later and [Node.js](https://nodejs.org) 22.12 or later. The data is in the repository (about 100 MB), so you don't need any keys.

```bash
git clone --depth 1 https://github.com/ianlkl11234s/poc-bus-range.git
cd poc-bus-range
python3 -m venv venv
source venv/bin/activate
pip3 install -r backend/requirements.txt
cd backend
uvicorn main:app --port 8008
```

Loading the data takes a while. Then open a second terminal in the `poc-bus-range` folder:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:3007.

Built with FastAPI, GeoPandas, OSMnx, React, deck.gl and MapLibre. For the file layout and the API, see the [technical guide](docs/TECHNICAL.md) (in Chinese).

## License

This repository doesn't have a license yet. You can read the code, but please [ask first](https://github.com/ianlkl11234s/poc-bus-range/issues) if you want to reuse it. The data keeps the terms of its sources.

---

A personal project by Migu. Say hello on [Threads](https://www.threads.com/@ianlkl1314).
