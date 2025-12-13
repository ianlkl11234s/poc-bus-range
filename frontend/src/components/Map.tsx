/**
 * Map Component - Deck.gl + MapLibre GL
 */

import { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import DeckGL from '@deck.gl/react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { Map as MapGL } from 'react-map-gl/maplibre';
import { useMapStore } from '../store/useMapStore';
import { createVisibleLayers } from '../utils/layerFactory';
import { LAYER_ORDER } from '../types';
import 'maplibre-gl/dist/maplibre-gl.css';

// CARTO Dark Matter basemap
const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

// Control panel width in pixels
const CONTROL_PANEL_WIDTH = 360;

// Orange color for clicked point marker
const CLICKED_POINT_COLOR: [number, number, number, number] = [255, 152, 0, 255];

export function MapComponent() {
  const {
    viewState: storeViewState,
    setViewState,
    layers,
    selectedLayers,
    inputMode,
    setCoordinatesFromClick,
    inputLat,
    inputLng,
  } = useMapStore();

  // Use local viewState for smooth interactions (avoid store updates during pan/zoom)
  const [localViewState, setLocalViewState] = useState(storeViewState);
  const isInteractingRef = useRef(false);

  // Sync store viewState to local when it changes externally (e.g., flyTo)
  useEffect(() => {
    if (!isInteractingRef.current && storeViewState.transitionDuration) {
      setLocalViewState(storeViewState);
    }
  }, [storeViewState]);

  // Create Deck.gl layers from store data
  const deckLayers = useMemo(() => {
    const baseLayers = createVisibleLayers(layers, selectedLayers, LAYER_ORDER);

    // Add clicked point marker if coordinates are valid
    const lat = parseFloat(inputLat);
    const lng = parseFloat(inputLng);

    if (!isNaN(lat) && !isNaN(lng) && inputMode === 'click') {
      const clickedPointLayer = new ScatterplotLayer({
        id: 'clicked-point-marker',
        data: [{ position: [lng, lat] }],
        getPosition: (d: { position: [number, number] }) => d.position,
        getFillColor: CLICKED_POINT_COLOR,
        getRadius: 80,
        radiusMinPixels: 8,
        radiusMaxPixels: 12,
        pickable: false,
        stroked: true,
        lineWidthMinPixels: 2,
        getLineColor: [255, 255, 255, 200],
      });

      // Add clicked point layer on top
      return [...baseLayers, clickedPointLayer];
    }

    return baseLayers;
  }, [layers, selectedLayers, inputLat, inputLng, inputMode]);

  // Handle view state changes - use local state for smooth interactions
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
        viewState={localViewState}
        onViewStateChange={onViewStateChange}
        controller={true}
        layers={deckLayers}
        onClick={handleClick}
        useDevicePixels={window.devicePixelRatio > 1 ? 1 : true}
        _animate={false}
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
