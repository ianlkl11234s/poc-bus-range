/**
 * Server-Sent Events hook for station coverage analysis
 */

import { useEffect, useRef } from 'react';
import { useMapStore } from '../store/useMapStore';
import type { SSEEventType, StationCoverageStats } from '../types';

interface UseStationSSEOptions {
  stationUid: string;
  walkTime: number;
  enabled: boolean;
  layerPrefix?: string; // 用於區分不同站點的圖層 (e.g., '', '_2')
  skipFlyTo?: boolean; // 是否跳過飛行動畫
  onStatsUpdate?: (stats: StationCoverageStats) => void;
}

export function useStationSSE({
  stationUid,
  walkTime,
  enabled,
  layerPrefix = '',
  skipFlyTo = false,
  onStatsUpdate,
}: UseStationSSEOptions) {
  const eventSourceRef = useRef<EventSource | null>(null);

  const {
    addLayer,
    removeLayer,
    setLoading,
    addStatusMessage,
    clearStatusMessages,
    setViewState,
  } = useMapStore();

  useEffect(() => {
    if (!enabled || !stationUid) return;

    // Clear previous analysis layers for this prefix
    removeLayer(`selected_station${layerPrefix}`);
    removeLayer(`reachable_stations${layerPrefix}`);
    removeLayer(`total_coverage${layerPrefix}`);
    if (!layerPrefix) {
      clearStatusMessages();
    }
    setLoading(true);

    // Create SSE connection
    const url = `/api/station/${stationUid}/coverage?walk_time=${walkTime}`;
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
          // Add prefix to layer_id for differentiation
          const prefixedLayerData = {
            ...layerData,
            layer_id: `${layerData.layer_id}${layerPrefix}`,
            layer_name: layerPrefix ? `${layerData.layer_name} (對比)` : layerData.layer_name,
          };
          addLayer(prefixedLayerData);

          // Fly to station when selected_station layer is added (unless skipFlyTo)
          if (layerData.layer_id === 'selected_station' && layerData.data.length > 0 && !skipFlyTo) {
            const stationData = layerData.data[0] as { position: [number, number] };
            setViewState({
              latitude: stationData.position[1],
              longitude: stationData.position[0],
              zoom: 13,
              transitionDuration: 1000,
            });
          }
          break;
        }

        case 'stats_update':
          if (onStatsUpdate) {
            onStatsUpdate(data as StationCoverageStats);
          }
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
    stationUid,
    walkTime,
    enabled,
    layerPrefix,
    skipFlyTo,
    addLayer,
    removeLayer,
    setLoading,
    addStatusMessage,
    clearStatusMessages,
    setViewState,
    onStatsUpdate,
  ]);
}
