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
          <div className="app-header-right">
            <div className="social-links">
              <a
                href="https://github.com/ianlkl11234s/poc-bus-range"
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                title="GitHub"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                </svg>
              </a>
              <a
                href="https://www.threads.com/@ianlkl1314"
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                title="Threads"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.96-.065-1.182.408-2.256 1.33-3.022.88-.73 2.103-1.147 3.476-1.18.855-.02 1.688.058 2.494.235-.061-.852-.48-1.526-1.192-1.918-.828-.454-1.964-.6-3.39-.434l-.238-2.02c1.815-.212 3.329.006 4.502.65 1.378.756 2.12 2.01 2.208 3.733.742.242 1.4.562 1.972.958 1.14.788 1.957 1.836 2.42 3.11.818 2.254.518 5.053-1.617 7.14-1.87 1.826-4.248 2.681-7.476 2.694zm1.043-8.065c-.97.02-1.78.264-2.303.69-.473.386-.674.85-.636 1.468.036.556.36 1.026.915 1.386.586.38 1.36.535 2.17.488 1.025-.055 1.837-.455 2.416-1.188.478-.607.784-1.407.916-2.398-.798-.216-1.63-.36-2.478-.414a10.14 10.14 0 00-1-.032z"/>
                </svg>
              </a>
            </div>
            <div className="app-data-source">
              <span className="data-source-text">資料來源聲明：本專案使用之交通資料來源為「交通部運輸資料流通服務平臺 (TDX)」。</span>
              <span className="data-source-text">本研究提供大家做為參考，勿用此作為任何決策參考。</span>
            </div>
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
