/**
 * Zustand store for map state management
 */

import { create } from 'zustand';
import type { ViewState, LayerData, LayerRegistry, AnalysisStats } from '../types';

interface MapState {
  // Map view state
  viewState: ViewState;
  setViewState: (viewState: Partial<ViewState>) => void;

  // Layers
  layers: LayerRegistry;
  selectedLayers: string[];
  addLayer: (layerData: LayerData) => void;
  removeLayer: (layerId: string) => void;
  clearLayers: () => void;
  setSelectedLayers: (layerIds: string[]) => void;
  toggleLayer: (layerId: string) => void;

  // Statistics
  stats: AnalysisStats | null;
  setStats: (stats: AnalysisStats) => void;
  clearStats: () => void;

  // Status messages
  statusMessages: string[];
  addStatusMessage: (message: string) => void;
  clearStatusMessages: () => void;

  // Loading state
  isLoading: boolean;
  setLoading: (loading: boolean) => void;

  // Input coordinates
  inputLat: string;
  inputLng: string;
  setInputLat: (lat: string) => void;
  setInputLng: (lng: string) => void;

  // Walk time setting
  walkTimeMinutes: number;
  setWalkTimeMinutes: (minutes: number) => void;

  // Input mode: 'click' or 'manual'
  inputMode: 'click' | 'manual';
  setInputMode: (mode: 'click' | 'manual') => void;

  // Set coordinates from map click
  setCoordinatesFromClick: (lat: number, lng: number) => void;
}

// Initial view state - centered on Taipei
const INITIAL_VIEW_STATE: ViewState = {
  latitude: 25.033,
  longitude: 121.5654,
  zoom: 13,
  pitch: 0,
  bearing: 0,
};

export const useMapStore = create<MapState>((set) => ({
  // View state
  viewState: INITIAL_VIEW_STATE,
  setViewState: (newViewState) =>
    set((state) => ({
      viewState: { ...state.viewState, ...newViewState },
    })),

  // Layers
  layers: {},
  selectedLayers: [],

  addLayer: (layerData) =>
    set((state) => {
      const newLayers = { ...state.layers, [layerData.layer_id]: layerData };
      const newSelected = state.selectedLayers.includes(layerData.layer_id)
        ? state.selectedLayers
        : [...state.selectedLayers, layerData.layer_id];
      return {
        layers: newLayers,
        selectedLayers: newSelected,
      };
    }),

  removeLayer: (layerId) =>
    set((state) => {
      const newLayers = { ...state.layers };
      delete newLayers[layerId];
      return {
        layers: newLayers,
        selectedLayers: state.selectedLayers.filter((id) => id !== layerId),
      };
    }),

  clearLayers: () =>
    set({
      layers: {},
      selectedLayers: [],
    }),

  setSelectedLayers: (layerIds) =>
    set({
      selectedLayers: layerIds,
    }),

  toggleLayer: (layerId) =>
    set((state) => ({
      selectedLayers: state.selectedLayers.includes(layerId)
        ? state.selectedLayers.filter((id) => id !== layerId)
        : [...state.selectedLayers, layerId],
    })),

  // Statistics
  stats: null,
  setStats: (stats) => set({ stats }),
  clearStats: () => set({ stats: null }),

  // Status messages
  statusMessages: [],
  addStatusMessage: (message) =>
    set((state) => ({
      statusMessages: [...state.statusMessages, message],
    })),
  clearStatusMessages: () => set({ statusMessages: [] }),

  // Loading
  isLoading: false,
  setLoading: (loading) => set({ isLoading: loading }),

  // Input coordinates (default: Taipei 101 area)
  inputLat: '25.0330',
  inputLng: '121.5654',
  setInputLat: (lat) => set({ inputLat: lat }),
  setInputLng: (lng) => set({ inputLng: lng }),

  // Walk time
  walkTimeMinutes: 5,
  setWalkTimeMinutes: (minutes) => set({ walkTimeMinutes: minutes }),

  // Input mode
  inputMode: 'click',
  setInputMode: (mode) => set({ inputMode: mode }),

  // Set coordinates from click
  setCoordinatesFromClick: (lat, lng) =>
    set({
      inputLat: lat.toFixed(6),
      inputLng: lng.toFixed(6),
    }),
}));
