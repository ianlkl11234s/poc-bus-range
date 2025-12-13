/**
 * Map Component - Deck.gl + MapLibre GL
 */

import { useMemo, useCallback } from 'react';
import DeckGL from '@deck.gl/react';
import { Map as MapGL } from 'react-map-gl/maplibre';
import { useMapStore } from '../store/useMapStore';
import { createVisibleLayers } from '../utils/layerFactory';
import { LAYER_ORDER } from '../types';
import 'maplibre-gl/dist/maplibre-gl.css';

// CARTO Dark Matter basemap
const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

// Control panel width in pixels
const CONTROL_PANEL_WIDTH = 360;

export function MapComponent() {
  const { viewState, setViewState, layers, selectedLayers, inputMode, setCoordinatesFromClick } = useMapStore();

  // Create Deck.gl layers from store data
  const deckLayers = useMemo(() => {
    return createVisibleLayers(layers, selectedLayers, LAYER_ORDER);
  }, [layers, selectedLayers]);

  // Handle view state changes
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onViewStateChange = useCallback((params: any) => {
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
  }, [setViewState]);

  // Handle map click for coordinate selection
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleClick = useCallback((info: any) => {
    if (inputMode === 'click' && info.coordinate) {
      const [lng, lat] = info.coordinate;
      setCoordinatesFromClick(lat, lng);
    }
  }, [inputMode, setCoordinatesFromClick]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: -CONTROL_PANEL_WIDTH / 2,
        right: CONTROL_PANEL_WIDTH / 2,
        bottom: 0,
        cursor: inputMode === 'click' ? 'crosshair' : 'grab',
      }}
    >
      <DeckGL
        viewState={viewState}
        onViewStateChange={onViewStateChange}
        controller={true}
        layers={deckLayers}
        onClick={handleClick}
        getTooltip={({ object }) => {
          if (!object) return null;
          const name = object.name || '';
          const info = object.info || '';
          return name || info ? `${name}\n${info}`.trim() : null;
        }}
      >
        <MapGL mapStyle={MAP_STYLE} />
      </DeckGL>
    </div>
  );
}
