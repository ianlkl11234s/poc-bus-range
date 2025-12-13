/**
 * Bus Range Analysis - Main Application
 */

import { useState, useCallback } from 'react';
import { AnalysisPage } from './pages/AnalysisPage';
import { StationBrowserPage } from './pages/StationBrowserPage';
import { AboutPage } from './pages/AboutPage';
import { useMapStore } from './store/useMapStore';
import './App.css';

type PageType = 'stations' | 'analysis' | 'about';

function App() {
  const [currentPage, setCurrentPage] = useState<PageType>('stations');
  const { clearLayers, clearStats, clearStatusMessages } = useMapStore();

  // Handle page change with cleanup
  const handlePageChange = useCallback((page: PageType) => {
    if (page !== currentPage) {
      // Clear previous page's data
      clearLayers();
      clearStats();
      clearStatusMessages();
      setCurrentPage(page);
    }
  }, [currentPage, clearLayers, clearStats, clearStatusMessages]);

  return (
    <div className="app">
      {/* Header with Navigation */}
      <header className="app-header">
        {/* Top row: Title and Data Source */}
        <div className="app-header-top">
          <div className="app-brand">
            <div className="app-title">公車可達性分析</div>
            <div className="app-subtitle">看看你家附近的站牌可以到哪裡～</div>
          </div>
          <div className="app-data-source">
            <span className="data-source-text">資料來源聲明：本專案使用之交通資料來源為「交通部運輸資料流通服務平臺 (TDX)」。</span>
            <span className="data-source-text">本研究提供大家做為參考，勿用此作為任何決策參考。</span>
          </div>
        </div>

        {/* Navigation tabs */}
        <nav className="app-nav">
          <button
            className={`nav-tab ${currentPage === 'stations' ? 'active' : ''}`}
            onClick={() => handlePageChange('stations')}
          >
            站點瀏覽
          </button>
          <button
            className={`nav-tab ${currentPage === 'analysis' ? 'active' : ''}`}
            onClick={() => handlePageChange('analysis')}
          >
            步行坐公車可達範圍分析
          </button>
          <button
            className={`nav-tab ${currentPage === 'about' ? 'active' : ''}`}
            onClick={() => handlePageChange('about')}
          >
            系統說明
          </button>
        </nav>
      </header>

      {/* Main content */}
      <main className="app-main">
        {currentPage === 'stations' && <StationBrowserPage />}
        {currentPage === 'analysis' && <AnalysisPage />}
        {currentPage === 'about' && <AboutPage />}
      </main>
    </div>
  );
}

export default App;
