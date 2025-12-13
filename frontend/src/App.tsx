/**
 * Bus Range Analysis - Main Application
 */

import { useState } from 'react';
import { AnalysisPage } from './pages/AnalysisPage';
import { StationBrowserPage } from './pages/StationBrowserPage';
import './App.css';

type PageType = 'analysis' | 'stations';

function App() {
  const [currentPage, setCurrentPage] = useState<PageType>('analysis');

  return (
    <div className="app">
      {/* Header with Navigation */}
      <header className="app-header">
        {/* Left side: Navigation + Title */}
        <div className="app-header-left">
          <nav className="app-nav">
            <button
              className={`nav-tab ${currentPage === 'analysis' ? 'active' : ''}`}
              onClick={() => setCurrentPage('analysis')}
            >
              座標分析
            </button>
            <button
              className={`nav-tab ${currentPage === 'stations' ? 'active' : ''}`}
              onClick={() => setCurrentPage('stations')}
            >
              站點瀏覽
            </button>
          </nav>
        </div>

        {/* Right side: Brand */}
        <div className="app-brand">
          <div className="app-title">公車可達性分析</div>
          <div className="app-subtitle">Bus Transit Accessibility Analysis</div>
        </div>
      </header>

      {/* Main content */}
      <main className="app-main">
        {currentPage === 'analysis' && <AnalysisPage />}
        {currentPage === 'stations' && <StationBrowserPage />}
      </main>
    </div>
  );
}

export default App;
