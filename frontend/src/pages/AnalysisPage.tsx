/**
 * Analysis Page - Main page with map and control panel
 */

import { MapComponent } from '../components/Map';
import { ControlPanel } from '../components/ControlPanel';
import './AnalysisPage.css';

export function AnalysisPage() {
  return (
    <div className="analysis-page">
      {/* Map container - full screen background */}
      <div className="map-container">
        <MapComponent />
      </div>

      {/* Control panel - right side overlay */}
      <ControlPanel />
    </div>
  );
}
