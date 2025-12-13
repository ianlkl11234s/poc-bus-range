/**
 * Deck.gl Layer Factory
 *
 * Creates Deck.gl layer instances from backend layer data
 */

import { ScatterplotLayer, PolygonLayer } from '@deck.gl/layers';
import type { LayerData } from '../types';

// Type for layer data point
interface DataPoint {
  position: [number, number];
  color?: [number, number, number, number];
  radius?: number;
  name?: string;
  info?: string;
  polygon?: number[][];
}

// Color definitions
const COLORS = {
  // Input point - bright red
  inputPoint: [252, 87, 87, 255] as [number, number, number, number],
  // Origin isochrone - light blue with transparency
  originIsochrone: {
    fill: [39, 200, 245, 40] as [number, number, number, number],
    line: [39, 200, 245, 200] as [number, number, number, number],
  },
  // Nearby stations - cyan
  nearbyStations: [0, 216, 223, 255] as [number, number, number, number],
  // Reachable stations - orange
  reachableStations: [255, 152, 0, 200] as [number, number, number, number],
  // Total coverage - green with transparency
  totalCoverage: {
    fill: [76, 175, 80, 30] as [number, number, number, number],
    line: [76, 175, 80, 150] as [number, number, number, number],
  },
  // Comparison coverage - orange with transparency (more visible)
  compareCoverage: {
    fill: [255, 152, 0, 50] as [number, number, number, number],
    line: [255, 152, 0, 220] as [number, number, number, number],
  },
  // Compare selected station - orange
  compareStation: [255, 152, 0, 255] as [number, number, number, number],
};

/**
 * Create a Deck.gl layer from backend layer data
 */
export function createDeckLayer(layerData: LayerData, id: string) {
  const { layer_type, data, config = {} } = layerData;

  switch (layer_type) {
    case 'ScatterplotLayer':
      return new ScatterplotLayer({
        id,
        data: data as DataPoint[],
        getPosition: (d: DataPoint) => d.position,
        getColor: (d: DataPoint) => d.color || getDefaultColor(id),
        getRadius: (d: DataPoint) => d.radius || getDefaultRadius(id),
        radiusMinPixels: (config.radiusMinPixels as number) || 3,
        radiusMaxPixels: (config.radiusMaxPixels as number) || 20,
        pickable: true,
        opacity: (config.opacity as number) || 0.8,
        stroked: (config.stroked as boolean) ?? false,
        filled: (config.filled as boolean) ?? true,
        lineWidthMinPixels: (config.lineWidthMinPixels as number) || 1,
      });

    case 'PolygonLayer':
      return new PolygonLayer({
        id,
        data: data as DataPoint[],
        getPolygon: (d: DataPoint) => d.polygon || [],
        getFillColor: getPolygonFillColor(id, config),
        getLineColor: getPolygonLineColor(id, config),
        lineWidthMinPixels: (config.lineWidthMinPixels as number) || 2,
        pickable: false,  // Disable picking for better performance
        autoHighlight: false, // Disable hover highlight for better performance
        stroked: (config.stroked as boolean) ?? true,
        filled: (config.filled as boolean) ?? true,
        opacity: (config.opacity as number) || 1,
        _normalize: false, // Skip polygon normalization for better performance
      });

    default:
      console.warn(`Unknown layer type: ${layer_type}`);
      return null;
  }
}

/**
 * Get default color based on layer ID
 */
function getDefaultColor(layerId: string): [number, number, number, number] {
  // Handle comparison layers (with _2 suffix)
  if (layerId.endsWith('_2')) {
    const baseId = layerId.slice(0, -2);
    if (baseId === 'selected_station') {
      return COLORS.compareStation;
    }
    return COLORS.reachableStations; // Orange for comparison
  }
  switch (layerId) {
    case 'input_point':
      return COLORS.inputPoint;
    case 'nearby_stations':
      return COLORS.nearbyStations;
    case 'reachable_stations':
      return COLORS.reachableStations;
    case 'selected_station':
      return COLORS.nearbyStations; // Cyan for primary
    default:
      return [255, 255, 255, 200];
  }
}

/**
 * Get default radius based on layer ID
 */
function getDefaultRadius(layerId: string): number {
  switch (layerId) {
    case 'input_point':
      return 100;
    case 'nearby_stations':
      return 60;
    case 'reachable_stations':
      return 40;
    default:
      return 50;
  }
}

/**
 * Get polygon fill color based on layer ID
 */
function getPolygonFillColor(
  layerId: string,
  config: Record<string, unknown>
): [number, number, number, number] {
  // Handle comparison layers (with _2 suffix) - PRIORITY over config
  if (layerId.endsWith('_2')) {
    return COLORS.compareCoverage.fill;
  }
  if (config.getFillColor) {
    return config.getFillColor as [number, number, number, number];
  }
  switch (layerId) {
    case 'origin_isochrone':
      return COLORS.originIsochrone.fill;
    case 'total_coverage':
      return COLORS.totalCoverage.fill;
    default:
      return [255, 255, 255, 50];
  }
}

/**
 * Get polygon line color based on layer ID
 */
function getPolygonLineColor(
  layerId: string,
  config: Record<string, unknown>
): [number, number, number, number] {
  // Handle comparison layers (with _2 suffix) - PRIORITY over config
  if (layerId.endsWith('_2')) {
    return COLORS.compareCoverage.line;
  }
  if (config.getLineColor) {
    return config.getLineColor as [number, number, number, number];
  }
  switch (layerId) {
    case 'origin_isochrone':
      return COLORS.originIsochrone.line;
    case 'total_coverage':
      return COLORS.totalCoverage.line;
    default:
      return [255, 255, 255, 150];
  }
}

/**
 * Create all visible Deck.gl layers from layer registry
 */
export function createVisibleLayers(
  layers: Record<string, LayerData>,
  selectedLayers: string[],
  layerOrder: Array<{ key: string; name: string }>
) {
  const visibleLayers: ReturnType<typeof createDeckLayer>[] = [];

  // Add layers in defined order (reversed so first items render on top)
  const reversedOrder = [...layerOrder].reverse();
  for (const { key } of reversedOrder) {
    if (selectedLayers.includes(key) && layers[key]) {
      const layer = createDeckLayer(layers[key], key);
      if (layer) {
        visibleLayers.push(layer);
      }
    }
  }

  return visibleLayers;
}
