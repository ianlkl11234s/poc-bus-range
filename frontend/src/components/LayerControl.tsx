/**
 * Layer Control Component
 *
 * Checkbox list for controlling layer visibility
 */

import { useMapStore } from '../store/useMapStore';
import { LAYER_ORDER } from '../types';
import './LayerControl.css';

export function LayerControl() {
  const { layers, selectedLayers, setSelectedLayers } = useMapStore();

  // Get available layers (only those that have been loaded)
  const availableLayers = LAYER_ORDER.filter(({ key }) => key in layers);

  if (availableLayers.length === 0) {
    return null;
  }

  const handleCheckboxChange = (layerKey: string) => {
    if (selectedLayers.includes(layerKey)) {
      setSelectedLayers(selectedLayers.filter((key) => key !== layerKey));
    } else {
      setSelectedLayers([...selectedLayers, layerKey]);
    }
  };

  const handleSelectAll = () => {
    setSelectedLayers(availableLayers.map(({ key }) => key));
  };

  const handleDeselectAll = () => {
    setSelectedLayers([]);
  };

  const selectedCount = selectedLayers.length;
  const totalCount = availableLayers.length;

  return (
    <div className="layer-control">
      <div className="layer-control-header">
        <h3>
          圖層控制
          <span className="layer-count">
            ({selectedCount}/{totalCount})
          </span>
        </h3>
        <div className="layer-control-actions">
          <button onClick={handleSelectAll} className="layer-control-btn">
            全選
          </button>
          <button onClick={handleDeselectAll} className="layer-control-btn">
            清除
          </button>
        </div>
      </div>
      <div className="layer-control-list">
        {availableLayers.map(({ key, name }) => (
          <label key={key} className="layer-control-item">
            <input
              type="checkbox"
              checked={selectedLayers.includes(key)}
              onChange={() => handleCheckboxChange(key)}
            />
            <span className="layer-control-label">{name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
