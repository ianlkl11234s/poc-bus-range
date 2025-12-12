/**
 * Server-Sent Events hook for real-time analysis updates
 */

import { useEffect, useRef } from 'react';
import { useMapStore } from '../store/useMapStore';
import type { SSEEventType } from '../types';

interface UseSSEOptions {
  lat: number;
  lng: number;
  walkTime: number;
  enabled: boolean;
}

export function useSSE({ lat, lng, walkTime, enabled }: UseSSEOptions) {
  const eventSourceRef = useRef<EventSource | null>(null);

  const {
    addLayer,
    clearLayers,
    setStats,
    clearStats,
    addStatusMessage,
    clearStatusMessages,
    setLoading,
    setViewState,
  } = useMapStore();

  useEffect(() => {
    if (!enabled) return;

    // Clear previous data
    clearLayers();
    clearStats();
    clearStatusMessages();
    setLoading(true);

    // Fly to the input location
    setViewState({
      latitude: lat,
      longitude: lng,
      zoom: 14,
      transitionDuration: 1000,
    });

    // Create SSE connection
    const url = `/api/analyze?lat=${lat}&lng=${lng}&walk_time=${walkTime}`;
    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    // Handle different event types
    const handleEvent = (eventType: SSEEventType, data: unknown) => {
      switch (eventType) {
        case 'status':
          addStatusMessage((data as { text: string }).text);
          break;

        case 'layer_update': {
          const layerData = data as {
            layer_id: string;
            layer_type: string;
            layer_name: string;
            data: unknown[];
            config?: Record<string, unknown>;
          };
          addLayer(layerData);
          break;
        }

        case 'stats_update':
          setStats(data as {
            nearby_stations_count: number;
            reachable_routes_count: number;
            total_reachable_stations: number;
            coverage_area_sqkm: number;
          });
          break;

        case 'done':
          addStatusMessage((data as { text: string }).text);
          setLoading(false);
          eventSource.close();
          break;

        case 'error':
          addStatusMessage(`錯誤: ${(data as { message: string }).message}`);
          setLoading(false);
          eventSource.close();
          break;
      }
    };

    // Register event listeners
    eventSource.addEventListener('status', (e) => {
      handleEvent('status', JSON.parse(e.data));
    });

    eventSource.addEventListener('layer_update', (e) => {
      handleEvent('layer_update', JSON.parse(e.data));
    });

    eventSource.addEventListener('stats_update', (e) => {
      handleEvent('stats_update', JSON.parse(e.data));
    });

    eventSource.addEventListener('done', (e) => {
      handleEvent('done', JSON.parse(e.data));
    });

    eventSource.addEventListener('error', (e) => {
      if (eventSource.readyState === EventSource.CLOSED) {
        return;
      }
      // Try to parse error data if available
      try {
        const errorEvent = e as MessageEvent;
        if (errorEvent.data) {
          handleEvent('error', JSON.parse(errorEvent.data));
        } else {
          handleEvent('error', { message: '連線錯誤' });
        }
      } catch {
        handleEvent('error', { message: '連線錯誤' });
      }
    });

    // Cleanup
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [
    lat,
    lng,
    walkTime,
    enabled,
    addLayer,
    clearLayers,
    setStats,
    clearStats,
    addStatusMessage,
    clearStatusMessages,
    setLoading,
    setViewState,
  ]);
}
