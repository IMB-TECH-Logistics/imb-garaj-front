import { useTranslation } from 'react-i18next';
import './candlestick-chart.css';
import { CandlestickOverlay } from './candlestick-overlay';
import { useCandlestickChart } from './use-candlestick-chart';

export default function CandlestickChart() {
  const { t } = useTranslation();
  const { containerRef, chartWrapRef, ohlc, lastData, isPositive, displayPrice, displayChange, displayChangePct } = useCandlestickChart();

  return (
    <div className="tv-layout">
      {/* Title */}
      <div style={{ padding: '10px 48px 0 14px', fontSize: 12, fontWeight: 600, color: 'var(--tv-text-strong)', fontFamily: 'var(--sans)' }}>
        {t("form.balance")}
      </div>
      {/* OHLC overlay */}
      <CandlestickOverlay
        ohlc={ohlc}
        lastData={lastData}
        isPositive={isPositive}
        displayPrice={displayPrice}
        displayChange={displayChange}
        displayChangePct={displayChangePct}
      />

      {/* Chart area - full */}
      <div className="tv-main">
        <div className="tv-chart-wrap" ref={chartWrapRef}>
          <div ref={containerRef} className="tv-chart-area" />
        </div>
      </div>
    </div>
  );
}
