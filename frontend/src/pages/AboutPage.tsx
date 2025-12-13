/**
 * About Page - System description and disclaimer (Lite Version)
 */

import './AboutPage.css';

export function AboutPage() {
  return (
    <div className="about-page">
      <div className="about-content">
        {/* Disclaimer */}
        <section className="about-section disclaimer">
          <div className="disclaimer-icon">⚠️</div>
          <p>此圖表分析僅供研究參考，勿用來作為重大決策依據。</p>
        </section>

        {/* System Description */}
        <section className="about-section">
          <h2>系統說明</h2>
          <p>
            本系統提供大台北地區公車站點瀏覽功能，
            顯示各站點的服務範圍統計資料。
          </p>
          <p className="lite-notice">
            這是精簡版，僅包含站點瀏覽功能。
            完整版請參考 main 分支。
          </p>
        </section>

        {/* Data Sources */}
        <section className="about-section">
          <h2>資料來源</h2>
          <ul>
            <li><strong>公車站點與路線</strong>：交通部 TDX 公共運輸資料平台</li>
            <li><strong>底圖</strong>：CARTO Dark Matter</li>
          </ul>
        </section>

        {/* Built with Claude Code */}
        <section className="about-section">
          <h2>開發工具</h2>
          <p>
            本網站透過{' '}
            <a
              href="https://claude.ai/claude-code"
              target="_blank"
              rel="noopener noreferrer"
              className="about-link"
            >
              Claude Code
            </a>
            {' '}完成開發。
          </p>
        </section>

        {/* How it works */}
        <section className="about-section">
          <h2>站點瀏覽</h2>
          <p>
            顯示所有公車站點的服務範圍。每個站點的「服務面積」是根據該站所有經過路線，
            計算出可達站點周邊步行範圍的聯集面積。顏色由綠到紅代表服務面積由小到大。
          </p>
        </section>

        {/* Legend */}
        <section className="about-section">
          <h2>圖例說明</h2>
          <div className="legend-grid">
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: '#34a853' }}></span>
              <span>小服務面積 (&lt;25%)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: '#fbbc04' }}></span>
              <span>中服務面積 (25-75%)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: '#ea4335' }}></span>
              <span>大服務面積 (&gt;75%)</span>
            </div>
          </div>
        </section>

        {/* Version */}
        <section className="about-section version">
          <p>版本 0.2.0-lite | 2024</p>
        </section>
      </div>
    </div>
  );
}
