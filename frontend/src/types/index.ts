/**
 * Type definitions for Bus Range Analysis
 */

// View state for Deck.gl map
export interface ViewState {
  latitude: number;
  longitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
  transitionDuration?: number;
}

// Layer data from backend
export interface LayerData {
  layer_id: string;
  layer_type: string;
  layer_name: string;
  data: unknown[];
  config?: Record<string, unknown>;
}

// Layer registry for state management
export interface LayerRegistry {
  [key: string]: LayerData;
}

// Bus station data
export interface BusStation {
  station_uid: string;
  station_name: string;
  lat: number;
  lng: number;
  routes: string[];
  stop_count: number;
}

// Analysis result
export interface AccessibilityResult {
  input_point: {
    lat: number;
    lng: number;
  };
  walk_time_minutes: number;
  nearby_stations: BusStation[];
  reachable_routes: string[];
  all_reachable_stations: BusStation[];
  coverage_area_sqkm: number;
  origin_isochrone: GeoJSONPolygon;
  total_coverage: GeoJSONPolygon;
}

// GeoJSON types
export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface GeoJSONMultiPolygon {
  type: 'MultiPolygon';
  coordinates: number[][][][];
}

// SSE event types
export type SSEEventType =
  | 'status'
  | 'layer_update'
  | 'stats_update'
  | 'done'
  | 'error';

export interface SSEStatusEvent {
  text: string;
}

export interface SSELayerUpdateEvent {
  layer_id: string;
  layer_type: string;
  layer_name: string;
  data: unknown[];
  config?: Record<string, unknown>;
}

export interface SSEStatsUpdateEvent {
  nearby_stations_count: number;
  reachable_routes_count: number;
  total_reachable_stations: number;
  coverage_area_sqkm: number;
}

export interface SSEDoneEvent {
  text: string;
}

export interface SSEErrorEvent {
  message: string;
}

// Stats data structure
export interface AnalysisStats {
  nearby_stations_count: number;
  reachable_routes_count: number;
  total_reachable_stations: number;
  coverage_area_sqkm: number;
}

// Layer order and display names
export const LAYER_ORDER: Array<{ key: string; name: string }> = [
  { key: 'origin_isochrone', name: '起點步行範圍' },
  { key: 'input_point', name: '輸入點' },
  { key: 'nearby_stations', name: '可步行到達站點' },
  { key: 'reachable_stations', name: '公車可達站點' },
  { key: 'total_coverage', name: '總可達範圍' },
];

// Station browser layer order
export const STATION_BROWSER_LAYER_ORDER: Array<{ key: string; name: string }> = [
  { key: 'all_stations', name: '所有站點' },
  { key: 'selected_station', name: '選取站點' },
  { key: 'reachable_stations', name: '可達站點' },
  { key: 'total_coverage', name: '服務範圍' },
];

// Station data with service area
export interface StationWithServiceArea {
  station_uid: string;
  station_name: string;
  lat: number;
  lng: number;
  route_count: number;
  connected_stations: number;
  service_area_sqkm: number;
}

// Station coverage stats
export interface StationCoverageStats {
  station_name: string;
  route_count: number;
  reachable_stations: number;
  coverage_area_sqkm: number;
}
