/**
 * Station Browser Page - Browse all stations and view their coverage
 */

import { useEffect, useState, useMemo, useCallback } from 'react';
import DeckGL from '@deck.gl/react';
import { Map as MapGL } from 'react-map-gl/maplibre';
import { ScatterplotLayer } from '@deck.gl/layers';
import { useMapStore } from '../store/useMapStore';
import { useStationSSE } from '../hooks/useStationSSE';
import { createDeckLayer } from '../utils/layerFactory';
import type { StationWithServiceArea, StationCoverageStats } from '../types';
import 'maplibre-gl/dist/maplibre-gl.css';
import './StationBrowserPage.css';

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

// Color scale for service area (small to large)
const getStationColor = (serviceArea: number, maxArea: number): [number, number, number, number] => {
  const ratio = Math.min(serviceArea / maxArea, 1);
  // Blue (small) -> Green (medium) -> Yellow (large) -> Red (max)
  if (ratio < 0.25) {
    return [66, 133, 244, 200]; // Blue
  } else if (ratio < 0.5) {
    return [52, 168, 83, 200]; // Green
  } else if (ratio < 0.75) {
    return [251, 188, 4, 200]; // Yellow
  } else {
    return [234, 67, 53, 200]; // Red
  }
};

export function StationBrowserPage() {
  const { viewState, setViewState, layers, isLoading, statusMessages } = useMapStore();

  // Local state
  const [stations, setStations] = useState<StationWithServiceArea[]>([]);
  const [loadingStations, setLoadingStations] = useState(true);
  const [selectedStation, setSelectedStation] = useState<StationWithServiceArea | null>(null);
  const [analyzeKey, setAnalyzeKey] = useState(0);
  const [coverageStats, setCoverageStats] = useState<StationCoverageStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Calculate max service area for color scaling
  const maxServiceArea = useMemo(() => {
    return Math.max(...stations.map((s) => s.service_area_sqkm), 1);
  }, [stations]);

  // Filter stations based on search
  const filteredStations = useMemo(() => {
    if (!searchQuery.trim()) return stations;
    const query = searchQuery.toLowerCase();
    return stations.filter((s) => s.station_name.toLowerCase().includes(query));
  }, [stations, searchQuery]);

  // Load stations on mount
  useEffect(() => {
    const loadStations = async () => {
      try {
        const response = await fetch('/api/stations');
        const data = await response.json();
        setStations(data.stations);
      } catch (error) {
        console.error('Failed to load stations:', error);
      } finally {
        setLoadingStations(false);
      }
    };
    loadStations();
  }, []);

  // Handle station click
  const handleStationClick = useCallback((station: StationWithServiceArea) => {
    setSelectedStation(station);
    setCoverageStats(null);
    setAnalyzeKey((k) => k + 1);
  }, []);

  // Handle stats update from SSE
  const handleStatsUpdate = useCallback((stats: StationCoverageStats) => {
    setCoverageStats(stats);
  }, []);

  // Use station SSE hook
  useStationSSE({
    stationUid: selectedStation?.station_uid ?? '',
    walkTime: 8,
    enabled: selectedStation !== null && analyzeKey > 0,
    onStatsUpdate: handleStatsUpdate,
  });

  // Create layers
  const deckLayers = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const layerList: any[] = [];

    // Total coverage layer (from backend)
    if (layers.total_coverage) {
      const layer = createDeckLayer(layers.total_coverage, 'total_coverage');
      if (layer) layerList.push(layer);
    }

    // Reachable stations layer (from backend)
    if (layers.reachable_stations) {
      const layer = createDeckLayer(layers.reachable_stations, 'reachable_stations');
      if (layer) layerList.push(layer);
    }

    // All stations layer
    if (stations.length > 0) {
      layerList.push(
        new ScatterplotLayer<StationWithServiceArea>({
          id: 'all_stations',
          data: stations,
          getPosition: (d) => [d.lng, d.lat] as [number, number],
          getColor: (d) => getStationColor(d.service_area_sqkm, maxServiceArea),
          getRadius: (d) => {
            // Larger radius for stations with larger service areas
            return 30 + (d.service_area_sqkm / maxServiceArea) * 70;
          },
          radiusMinPixels: 3,
          radiusMaxPixels: 12,
          pickable: true,
          opacity: selectedStation ? 0.4 : 0.8,
          onClick: ({ object }) => {
            if (object) {
              handleStationClick(object);
            }
          },
        })
      );
    }

    // Selected station layer (from backend)
    if (layers.selected_station) {
      const layer = createDeckLayer(layers.selected_station, 'selected_station');
      if (layer) layerList.push(layer);
    }

    return layerList;
  }, [stations, maxServiceArea, selectedStation, layers, handleStationClick]);

  // Handle view state change
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onViewStateChange = (params: any) => {
    const { viewState: newViewState } = params;
    if (newViewState) {
      setViewState({
        latitude: newViewState.latitude,
        longitude: newViewState.longitude,
        zoom: newViewState.zoom,
        pitch: newViewState.pitch ?? 0,
        bearing: newViewState.bearing ?? 0,
      });
    }
  };

  // Get tooltip content
  const getTooltip = ({ object }: { object?: unknown }) => {
    if (!object) return null;
    const station = object as StationWithServiceArea;
    if (station.station_name) {
      return {
        html: `
          <div style="padding: 8px; font-family: sans-serif;">
            <div style="font-weight: 600; margin-bottom: 4px;">${station.station_name}</div>
            <div style="font-size: 12px; color: #aaa;">
              路線數: ${station.route_count}<br/>
              服務面積: ${station.service_area_sqkm.toFixed(2)} km²
            </div>
          </div>
        `,
        style: {
          backgroundColor: 'rgba(26, 26, 46, 0.95)',
          borderRadius: '6px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        },
      };
    }
    return null;
  };

  return (
    <div className="station-browser-page">
      {/* Map */}
      <div className="map-container">
        <DeckGL
          viewState={viewState}
          onViewStateChange={onViewStateChange}
          controller={true}
          layers={deckLayers}
          getTooltip={getTooltip}
        >
          <MapGL mapStyle={MAP_STYLE} />
        </DeckGL>
      </div>

      {/* Control Panel */}
      <div className="station-panel">
        <div className="station-panel-header">
          <h2>站點瀏覽器</h2>
          <p className="station-panel-description">
            點擊站點查看其公車可達範圍，顏色代表服務面積大小
          </p>
        </div>

        {/* Color Legend */}
        <div className="legend-section">
          <h3>服務面積圖例</h3>
          <div className="legend-items">
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: 'rgb(66, 133, 244)' }} />
              <span>小 (&lt;25%)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: 'rgb(52, 168, 83)' }} />
              <span>中 (25-50%)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: 'rgb(251, 188, 4)' }} />
              <span>大 (50-75%)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: 'rgb(234, 67, 53)' }} />
              <span>最大 (&gt;75%)</span>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="search-section">
          <input
            type="text"
            placeholder="搜尋站點名稱..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Station List */}
        <div className="station-list-section">
          <h3>站點列表 ({filteredStations.length.toLocaleString()})</h3>
          {loadingStations ? (
            <div className="loading-text">載入中...</div>
          ) : (
            <div className="station-list">
              {filteredStations.slice(0, 100).map((station) => (
                <div
                  key={station.station_uid}
                  className={`station-list-item ${selectedStation?.station_uid === station.station_uid ? 'selected' : ''}`}
                  onClick={() => handleStationClick(station)}
                >
                  <div className="station-name">{station.station_name}</div>
                  <div className="station-meta">
                    {station.route_count} 路線 · {station.service_area_sqkm.toFixed(1)} km²
                  </div>
                </div>
              ))}
              {filteredStations.length > 100 && (
                <div className="more-stations">
                  還有 {filteredStations.length - 100} 個站點...
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selected Station Info */}
        {selectedStation && (
          <div className="selected-station-section">
            <h3>選取站點</h3>
            <div className="selected-station-info">
              <div className="station-name-large">{selectedStation.station_name}</div>
              <div className="station-uid">UID: {selectedStation.station_uid}</div>
            </div>

            {isLoading ? (
              <div className="loading-coverage">
                <div className="loading-spinner" />
                <span>計算中...</span>
              </div>
            ) : coverageStats ? (
              <div className="coverage-stats">
                <div className="stat-row">
                  <span className="stat-label">經過路線</span>
                  <span className="stat-value">{coverageStats.route_count}</span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">可達站點</span>
                  <span className="stat-value">{coverageStats.reachable_stations}</span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">服務面積</span>
                  <span className="stat-value">{coverageStats.coverage_area_sqkm.toFixed(2)} km²</span>
                </div>
              </div>
            ) : null}

            {/* Status Messages */}
            {statusMessages.length > 0 && (
              <div className="status-messages">
                {statusMessages.slice(-5).map((msg, idx) => (
                  <div key={idx} className="status-message">
                    {msg}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
