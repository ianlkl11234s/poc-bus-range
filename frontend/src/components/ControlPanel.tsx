/**
 * Control Panel Component
 *
 * Input controls and analysis results display
 */

import { useState } from 'react';
import { useMapStore } from '../store/useMapStore';
import { useSSE } from '../hooks/useSSE';
import { LayerControl } from './LayerControl';
import './ControlPanel.css';

export function ControlPanel() {
  const {
    inputLat,
    inputLng,
    setInputLat,
    setInputLng,
    walkTimeMinutes,
    setWalkTimeMinutes,
    isLoading,
    stats,
    statusMessages,
  } = useMapStore();

  // Trigger for SSE analysis
  const [analyzeKey, setAnalyzeKey] = useState(0);
  const [lastAnalysis, setLastAnalysis] = useState<{
    lat: number;
    lng: number;
    walkTime: number;
  } | null>(null);

  // Use SSE hook
  useSSE({
    lat: lastAnalysis?.lat ?? 0,
    lng: lastAnalysis?.lng ?? 0,
    walkTime: lastAnalysis?.walkTime ?? 8,
    enabled: lastAnalysis !== null && analyzeKey > 0,
  });

  const handleAnalyze = () => {
    const lat = parseFloat(inputLat);
    const lng = parseFloat(inputLng);

    if (isNaN(lat) || isNaN(lng)) {
      alert('請輸入有效的座標');
      return;
    }

    if (lat < 20 || lat > 30 || lng < 118 || lng > 125) {
      alert('座標超出台灣範圍');
      return;
    }

    setLastAnalysis({ lat, lng, walkTime: walkTimeMinutes });
    setAnalyzeKey((k) => k + 1);
  };

  return (
    <div className="control-panel">
      <div className="control-panel-header">
        <h2>公車可達性分析</h2>
        <p className="control-panel-description">
          輸入座標，計算步行可達的公車站點及其路線覆蓋範圍
        </p>
      </div>

      {/* Input Section */}
      <div className="control-section">
        <h3>輸入座標</h3>
        <div className="input-group">
          <label>
            <span>緯度 (Lat)</span>
            <input
              type="text"
              value={inputLat}
              onChange={(e) => setInputLat(e.target.value)}
              placeholder="25.0330"
              disabled={isLoading}
            />
          </label>
          <label>
            <span>經度 (Lng)</span>
            <input
              type="text"
              value={inputLng}
              onChange={(e) => setInputLng(e.target.value)}
              placeholder="121.5654"
              disabled={isLoading}
            />
          </label>
        </div>

        <div className="walk-time-group">
          <label>
            <span>步行時間 (分鐘)</span>
            <input
              type="number"
              min="1"
              max="20"
              value={walkTimeMinutes}
              onChange={(e) => setWalkTimeMinutes(parseInt(e.target.value) || 8)}
              disabled={isLoading}
            />
          </label>
        </div>

        <button
          className="analyze-button"
          onClick={handleAnalyze}
          disabled={isLoading}
        >
          {isLoading ? '分析中...' : '開始分析'}
        </button>
      </div>

      {/* Layer Control */}
      <LayerControl />

      {/* Status Messages */}
      {statusMessages.length > 0 && (
        <div className="control-section">
          <h3>執行狀態</h3>
          <div className="status-messages">
            {statusMessages.map((msg, idx) => (
              <div key={idx} className="status-message">
                {msg}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Statistics */}
      {stats && (
        <div className="control-section">
          <h3>分析結果</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">{stats.nearby_stations_count}</span>
              <span className="stat-label">步行可達站點</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.reachable_routes_count}</span>
              <span className="stat-label">可搭乘路線</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.total_reachable_stations}</span>
              <span className="stat-label">公車可達站點</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">
                {stats.coverage_area_sqkm.toFixed(2)}
              </span>
              <span className="stat-label">覆蓋面積 (km²)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
