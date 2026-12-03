import { type CandlestickData } from 'lightweight-charts'

import { formatSum, formatSumFull, type OHLCInfo } from "./candlestick-helpers";
export function CandlestickOverlay({
  ohlc,
  lastData,
  isPositive,
  displayPrice,
  displayChange,
  displayChangePct,
}: {
  ohlc: OHLCInfo | null;
  lastData: CandlestickData | undefined;
  isPositive: boolean;
  displayPrice: number;
  displayChange: number;
  displayChangePct: number;
}) {
  return (
        <div className="tv-ohlc-overlay">
      <span className="tv-ohlc-label">O</span>
      <span className={`tv-ohlc-val ${ohlc ? (ohlc.close >= ohlc.open ? 'up' : 'down') : (isPositive ? 'up' : 'down')}`}>
        {formatSum(ohlc?.open ?? lastData?.open ?? 0)}
      </span>
      <span className="tv-ohlc-label">H</span>
      <span className={`tv-ohlc-val ${ohlc ? (ohlc.close >= ohlc.open ? 'up' : 'down') : (isPositive ? 'up' : 'down')}`}>
        {formatSum(ohlc?.high ?? lastData?.high ?? 0)}
      </span>
      <span className="tv-ohlc-label">L</span>
      <span className={`tv-ohlc-val ${ohlc ? (ohlc.close >= ohlc.open ? 'up' : 'down') : (isPositive ? 'up' : 'down')}`}>
        {formatSum(ohlc?.low ?? lastData?.low ?? 0)}
      </span>
      <span className="tv-ohlc-label">C</span>
      <span className={`tv-ohlc-val ${ohlc ? (ohlc.close >= ohlc.open ? 'up' : 'down') : (isPositive ? 'up' : 'down')}`}>
        {formatSum(ohlc?.close ?? lastData?.close ?? 0)}
      </span>
      <span className="tv-ohlc-price">
        {formatSumFull(displayPrice)}
      </span>
      <span className={`tv-ohlc-change ${isPositive ? 'up' : 'down'}`}>
        {isPositive ? '+' : ''}{formatSum(displayChange)} ({isPositive ? '+' : ''}{displayChangePct.toFixed(2)}%)
      </span>
    </div>
  );
}
