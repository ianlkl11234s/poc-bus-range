/**
 * Station Browser Page - Browse all stations and view their coverage
 */

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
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
  const { viewState: storeViewState, setViewState, layers, isLoading, statusMessages } = useMapStore();

  // Use local viewState for smooth interactions (avoid store updates during pan/zoom)
  const [localViewState, setLocalViewState] = useState(storeViewState);
  const isInteractingRef = useRef(false);

  // Sync store viewState to local when it changes externally (e.g., flyTo)
  useEffect(() => {
    if (!isInteractingRef.current && storeViewState.transitionDuration) {
      setLocalViewState(storeViewState);
    }
  }, [storeViewState]);

  // Local state
  const [stations, setStations] = useState<StationWithServiceArea[]>([]);
  const [loadingStations, setLoadingStations] = useState(true);
  const [pointSizeScale, setPointSizeScale] = useState(1); // 點位大小縮放比例 (0.5 ~ 2)
  const [mergeDirections, setMergeDirections] = useState(true); // 合併去回站點 (預設開啟以提升效能)

  // Service area filter (multi-select)
  const [areaFilters, setAreaFilters] = useState({
    small: true,    // <25%
    medium: true,   // 25-50%
    large: true,    // 50-75%
    max: true,      // >75%
  });

  // Primary station (green coverage)
  const [primaryStation, setPrimaryStation] = useState<StationWithServiceArea | null>(null);
  const [primaryKey, setPrimaryKey] = useState(0);
  const [primaryStats, setPrimaryStats] = useState<StationCoverageStats | null>(null);

  // Compare station (orange coverage)
  const [compareStation, setCompareStation] = useState<StationWithServiceArea | null>(null);
  const [compareKey, setCompareKey] = useState(0);
  const [compareStats, setCompareStats] = useState<StationCoverageStats | null>(null);

  // Calculate max service area for color scaling (based on all stations before filtering)
  const maxServiceArea = useMemo(() => {
    return Math.max(...stations.map((s) => s.service_area_sqkm), 1);
  }, [stations]);

  // Helper to get station category
  const getStationCategory = useCallback((serviceArea: number): 'small' | 'medium' | 'large' | 'max' => {
    const ratio = serviceArea / maxServiceArea;
    if (ratio < 0.25) return 'small';
    if (ratio < 0.5) return 'medium';
    if (ratio < 0.75) return 'large';
    return 'max';
  }, [maxServiceArea]);

  // Merge stations with same name (去/回) and apply filters
  const displayStations = useMemo(() => {
    let result = stations;

    // Merge by direction if enabled
    if (mergeDirections) {
      const grouped = new Map<string, StationWithServiceArea>();
      for (const station of stations) {
        if (!grouped.has(station.station_name)) {
          grouped.set(station.station_name, station);
        } else {
          const existing = grouped.get(station.station_name)!;
          if (station.route_count > existing.route_count ||
              (station.route_count === existing.route_count && station.service_area_sqkm > existing.service_area_sqkm)) {
            grouped.set(station.station_name, station);
          }
        }
      }
      result = Array.from(grouped.values());
    }

    // Apply service area filter
    result = result.filter((station) => {
      const category = getStationCategory(station.service_area_sqkm);
      return areaFilters[category];
    });

    return result;
  }, [stations, mergeDirections, areaFilters, getStationCategory]);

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

  // Use ref to store current selection state for stable callback
  const selectionRef = useRef({ primaryStation, compareStation });
  selectionRef.current = { primaryStation, compareStation };

  // Handle station click - alternates between primary and compare
  // Using ref to avoid recreating callback on every state change
  const handleStationClick = useCallback((station: StationWithServiceArea) => {
    const { primaryStation: primary, compareStation: compare } = selectionRef.current;

    // If no primary station, set as primary
    if (!primary) {
      setPrimaryStation(station);
      setPrimaryStats(null);
      setPrimaryKey((k) => k + 1);
    }
    // If clicking the same station, ignore
    else if (station.station_uid === primary.station_uid) {
      return;
    }
    // If clicking a different station and it's already compare, ignore
    else if (compare && station.station_uid === compare.station_uid) {
      return;
    }
    // Otherwise set as compare station
    else {
      setCompareStation(station);
      setCompareStats(null);
      setCompareKey((k) => k + 1);
    }
  }, []); // Empty deps - uses ref for current state

  // Clear all selections
  const handleClearSelection = useCallback(() => {
    // Clear local state first
    setPrimaryStation(null);
    setPrimaryStats(null);
    setCompareStation(null);
    setCompareStats(null);

    // Clear layers from store (batch all removals)
    const store = useMapStore.getState();
    store.removeLayer('selected_station');
    store.removeLayer('total_coverage');
    store.removeLayer('selected_station_2');
    store.removeLayer('total_coverage_2');
    store.clearStatusMessages();
  }, []);

  // Handle stats update from SSE
  const handlePrimaryStatsUpdate = useCallback((stats: StationCoverageStats) => {
    setPrimaryStats(stats);
  }, []);

  const handleCompareStatsUpdate = useCallback((stats: StationCoverageStats) => {
    setCompareStats(stats);
  }, []);

  // Primary station SSE hook
  useStationSSE({
    stationUid: primaryStation?.station_uid ?? '',
    walkTime: 5,
    enabled: primaryStation !== null && primaryKey > 0,
    onStatsUpdate: handlePrimaryStatsUpdate,
  });

  // Compare station SSE hook (with _2 prefix for layers)
  useStationSSE({
    stationUid: compareStation?.station_uid ?? '',
    walkTime: 5,
    enabled: compareStation !== null && compareKey > 0,
    layerPrefix: '_2',
    skipFlyTo: true,
    onStatsUpdate: handleCompareStatsUpdate,
  });

  // Create layers
  const deckLayers = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const layerList: any[] = [];

    // Compare coverage layer (orange, render first so primary is on top)
    if (layers.total_coverage_2) {
      const layer = createDeckLayer(layers.total_coverage_2, 'total_coverage_2');
      if (layer) layerList.push(layer);
    }

    // Primary total coverage layer (green)
    if (layers.total_coverage) {
      const layer = createDeckLayer(layers.total_coverage, 'total_coverage');
      if (layer) layerList.push(layer);
    }

    // All stations layer (use displayStations which may be merged)
    if (displayStations.length > 0) {
      const hasSelection = primaryStation || compareStation;
      layerList.push(
        new ScatterplotLayer<StationWithServiceArea>({
          id: 'all_stations',
          data: displayStations,
          getPosition: (d) => [d.lng, d.lat] as [number, number],
          getFillColor: (d) => getStationColor(d.service_area_sqkm, maxServiceArea),
          getRadius: (d) => {
            // Larger radius for stations with larger service areas
            return (30 + (d.service_area_sqkm / maxServiceArea) * 70) * pointSizeScale;
          },
          radiusMinPixels: Math.max(2, 3 * pointSizeScale),
          radiusMaxPixels: Math.max(4, 12 * pointSizeScale),
          pickable: true,
          autoHighlight: false, // Disable hover highlight for better performance
          opacity: hasSelection ? 0.4 : 0.8,
          onClick: ({ object }) => {
            if (object) {
              handleStationClick(object);
            }
          },
          updateTriggers: {
            getRadius: [pointSizeScale, maxServiceArea],
            getFillColor: [maxServiceArea],
            opacity: [!!primaryStation, !!compareStation], // Use boolean for stable triggers
          },
        })
      );
    }

    // Primary selected station layer (cyan)
    if (layers.selected_station) {
      const layer = createDeckLayer(layers.selected_station, 'selected_station');
      if (layer) layerList.push(layer);
    }

    // Compare selected station layer (orange)
    if (layers.selected_station_2) {
      const layer = createDeckLayer(layers.selected_station_2, 'selected_station_2');
      if (layer) layerList.push(layer);
    }

    return layerList;
  }, [displayStations, maxServiceArea, primaryStation, compareStation, layers, handleStationClick, pointSizeScale]);

  // Handle view state change - use local state for smooth interactions
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onViewStateChange = useCallback((params: any) => {
    const { viewState: newViewState, interactionState } = params;
    if (newViewState) {
      // Update local state immediately for smooth rendering
      setLocalViewState({
        latitude: newViewState.latitude,
        longitude: newViewState.longitude,
        zoom: newViewState.zoom,
        pitch: newViewState.pitch ?? 0,
        bearing: newViewState.bearing ?? 0,
      });

      // Track interaction state
      isInteractingRef.current = interactionState?.isDragging || interactionState?.isZooming || false;

      // Only sync to store when interaction ends (reduces re-renders)
      if (!isInteractingRef.current) {
        setViewState({
          latitude: newViewState.latitude,
          longitude: newViewState.longitude,
          zoom: newViewState.zoom,
          pitch: newViewState.pitch ?? 0,
          bearing: newViewState.bearing ?? 0,
        });
      }
    }
  }, [setViewState]);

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

  // Toggle area filter
  const toggleAreaFilter = (key: keyof typeof areaFilters) => {
    setAreaFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="station-browser-page">
      {/* Map */}
      <div className="map-container">
        <DeckGL
          viewState={localViewState}
          onViewStateChange={onViewStateChange}
          controller={true}
          layers={deckLayers}
          getTooltip={getTooltip}
          useDevicePixels={window.devicePixelRatio > 1 ? 1 : true} // Limit resolution on high-DPI screens
          _animate={false} // Disable animation for better performance
          onError={(error) => {
            console.warn('DeckGL error:', error);
          }}
        >
          <MapGL mapStyle={MAP_STYLE} />
        </DeckGL>

        {/* Floating Legend on Map (bottom-left) */}
        <div className="map-legend">
          <div className="map-legend-title">服務面積圖例</div>
          <div className="map-legend-items">
            <div className="map-legend-item">
              <span className="map-legend-color" style={{ backgroundColor: 'rgb(66, 133, 244)' }} />
              <span>小 (&lt;25%)</span>
            </div>
            <div className="map-legend-item">
              <span className="map-legend-color" style={{ backgroundColor: 'rgb(52, 168, 83)' }} />
              <span>中 (25-50%)</span>
            </div>
            <div className="map-legend-item">
              <span className="map-legend-color" style={{ backgroundColor: 'rgb(251, 188, 4)' }} />
              <span>大 (50-75%)</span>
            </div>
            <div className="map-legend-item">
              <span className="map-legend-color" style={{ backgroundColor: 'rgb(234, 67, 53)' }} />
              <span>最大 (&gt;75%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="station-panel">
        <div className="station-panel-header">
          <h2>站點瀏覽器</h2>
          <p className="station-panel-description">
            點擊站點查看其下車步行 5 分鐘可達範圍
          </p>
        </div>

        {/* Service Area Filter */}
        <div className="area-filter-section">
          <h3>服務面積篩選</h3>
          <div className="area-filter-items">
            <label className="area-filter-item">
              <input
                type="checkbox"
                checked={areaFilters.small}
                onChange={() => toggleAreaFilter('small')}
              />
              <span className="area-filter-color" style={{ backgroundColor: 'rgb(66, 133, 244)' }} />
              <span>小 (&lt;25%)</span>
            </label>
            <label className="area-filter-item">
              <input
                type="checkbox"
                checked={areaFilters.medium}
                onChange={() => toggleAreaFilter('medium')}
              />
              <span className="area-filter-color" style={{ backgroundColor: 'rgb(52, 168, 83)' }} />
              <span>中 (25-50%)</span>
            </label>
            <label className="area-filter-item">
              <input
                type="checkbox"
                checked={areaFilters.large}
                onChange={() => toggleAreaFilter('large')}
              />
              <span className="area-filter-color" style={{ backgroundColor: 'rgb(251, 188, 4)' }} />
              <span>大 (50-75%)</span>
            </label>
            <label className="area-filter-item">
              <input
                type="checkbox"
                checked={areaFilters.max}
                onChange={() => toggleAreaFilter('max')}
              />
              <span className="area-filter-color" style={{ backgroundColor: 'rgb(234, 67, 53)' }} />
              <span>最大 (&gt;75%)</span>
            </label>
          </div>
        </div>

        {/* Point Size Control */}
        <div className="point-size-section">
          <div className="point-size-header">
            <h3>點位大小</h3>
            <span className="point-size-value">{pointSizeScale.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.3"
            max="2.5"
            step="0.1"
            value={pointSizeScale}
            onChange={(e) => setPointSizeScale(parseFloat(e.target.value))}
            className="point-size-slider"
          />
          <div className="point-size-labels">
            <span>小</span>
            <span>大</span>
          </div>
        </div>

        {/* Merge Directions Toggle */}
        <div className="merge-toggle-section">
          <label className="merge-toggle-label">
            <input
              type="checkbox"
              checked={mergeDirections}
              onChange={(e) => setMergeDirections(e.target.checked)}
              className="merge-toggle-checkbox"
            />
            <span className="merge-toggle-text">合併去回站點</span>
            <span className="merge-toggle-hint">(效能優化)</span>
          </label>
        </div>

        {/* Station Count */}
        <div className="station-count-section">
          {loadingStations ? (
            <span>載入站點中...</span>
          ) : (
            <span>
              共 {displayStations.length.toLocaleString()} 個站點
              {mergeDirections && stations.length !== displayStations.length && (
                <span className="station-count-detail"> (原 {stations.length.toLocaleString()})</span>
              )}
            </span>
          )}
        </div>

        {/* Selected Stations Info */}
        {(primaryStation || compareStation) && (
          <div className="selected-station-section">
            <div className="selected-header">
              <h3>選取站點</h3>
              <button className="clear-btn" onClick={handleClearSelection}>
                清除選擇
              </button>
            </div>

            {/* Primary Station */}
            {primaryStation && (
              <div className="station-card primary">
                <div className="station-card-header">
                  <span className="station-indicator primary" />
                  <span className="station-label">主要站點</span>
                </div>
                <div className="station-name-large">{primaryStation.station_name}</div>
                {primaryStats ? (
                  <div className="coverage-stats-compact">
                    <span>路線: {primaryStats.route_count}</span>
                    <span>站點: {primaryStats.reachable_stations}</span>
                    <span>面積: {primaryStats.coverage_area_sqkm.toFixed(2)} km²</span>
                  </div>
                ) : isLoading ? (
                  <div className="loading-coverage-compact">
                    <div className="loading-spinner-small" />
                    <span>計算中...</span>
                  </div>
                ) : null}
              </div>
            )}

            {/* Compare Station */}
            {compareStation && (
              <div className="station-card compare">
                <div className="station-card-header">
                  <span className="station-indicator compare" />
                  <span className="station-label">對比站點</span>
                </div>
                <div className="station-name-large">{compareStation.station_name}</div>
                {compareStats ? (
                  <div className="coverage-stats-compact">
                    <span>路線: {compareStats.route_count}</span>
                    <span>站點: {compareStats.reachable_stations}</span>
                    <span>面積: {compareStats.coverage_area_sqkm.toFixed(2)} km²</span>
                  </div>
                ) : isLoading ? (
                  <div className="loading-coverage-compact">
                    <div className="loading-spinner-small" />
                    <span>計算中...</span>
                  </div>
                ) : null}
              </div>
            )}

            {/* Comparison Summary */}
            {primaryStats && compareStats && (
              <div className="comparison-summary">
                <h4>對比結果</h4>
                <div className="comparison-row">
                  <span className="comparison-label">面積差異</span>
                  <span className={`comparison-value ${primaryStats.coverage_area_sqkm > compareStats.coverage_area_sqkm ? 'positive' : 'negative'}`}>
                    {primaryStats.coverage_area_sqkm > compareStats.coverage_area_sqkm ? '+' : ''}
                    {(primaryStats.coverage_area_sqkm - compareStats.coverage_area_sqkm).toFixed(2)} km²
                  </span>
                </div>
              </div>
            )}

            {/* Hint for second station */}
            {primaryStation && !compareStation && (
              <div className="hint-text">
                點擊另一個站點進行對比
              </div>
            )}

            {/* Status Messages */}
            {statusMessages.length > 0 && (
              <div className="status-messages">
                {statusMessages.slice(-3).map((msg, idx) => (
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
