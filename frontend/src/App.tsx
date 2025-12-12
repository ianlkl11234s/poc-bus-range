/**
 * Bus Range Analysis - Main Application
 */

import { AnalysisPage } from './pages/AnalysisPage';
import './App.css';

function App() {
  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="app-title">公車可達性分析</div>
        <div className="app-subtitle">Bus Transit Accessibility Analysis</div>
      </header>

      {/* Main content */}
      <main className="app-main">
        <AnalysisPage />
      </main>
    </div>
  );
}

export default App;
