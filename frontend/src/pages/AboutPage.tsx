/**
 * About Page - System description and disclaimer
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
            本系統分析大台北地區公車路網的可達性，協助使用者了解從特定地點出發，
            透過步行與搭乘公車可以到達的範圍。
          </p>
        </section>

        {/* Data Sources */}
        <section className="about-section">
          <h2>資料來源</h2>
          <ul>
            <li><strong>公車站點與路線</strong>：交通部 TDX 公共運輸資料平台</li>
            <li><strong>步行路網</strong>：OpenStreetMap 道路網路資料</li>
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
          <h2>運作方式</h2>

          <h3>站點瀏覽</h3>
          <p>
            顯示所有公車站點的服務範圍。每個站點的「服務面積」是根據該站所有經過路線，
            計算出可達站點周邊步行範圍的聯集面積。顏色由綠到紅代表服務面積由小到大。
          </p>

          <h3>步行坐公車可達範圍分析</h3>
          <ol>
            <li>選擇地圖上的一個點作為起點</li>
            <li>系統計算步行 N 分鐘可達的公車站點（等時圈）</li>
            <li>收集這些站點所有經過的公車路線</li>
            <li>找出這些路線上的所有站點</li>
            <li>計算所有可達站點周邊的步行範圍聯集</li>
          </ol>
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
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: '#27c8f5', opacity: 0.5 }}></span>
              <span>起點步行範圍</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: '#4caf50', opacity: 0.5 }}></span>
              <span>總可達範圍</span>
            </div>
          </div>
        </section>

        {/* Technical Notes */}
        <section className="about-section">
          <h2>技術說明</h2>
          <ul>
            <li>步行速度預設為 4.5 km/h</li>
            <li>等時圈使用 OSM 道路網路計算，非直線距離</li>
            <li>服務範圍計算使用 TWD97 投影以確保面積精確</li>
            <li>為提升效能，範圍圖形經過簡化處理</li>
          </ul>
        </section>

        {/* Version */}
        <section className="about-section version">
          <p>版本 1.0.0 | 2024</p>
        </section>
      </div>
    </div>
  );
}
