import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { createChart, CandlestickSeries, AreaSeries, type IChartApi, type ISeriesApi, type CandlestickData, type Time, ColorType } from 'lightweight-charts'
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useGet } from '@/hooks/useGet';
import { FINANCE_BALANCE } from '@/constants/api-endpoints';
import './candlestick-chart.css';
import { getTodayStr, timeToString, readThemeColors, type ApiCandle, type OHLCInfo } from './candlestick-helpers';
import { buildChartOptions, candleSeriesOptions, highlightSeriesOptions } from './candlestick-options';
import { CandlestickOverlay } from './candlestick-overlay';
import { type UrlSearch } from "@/lib/router-search"


export default function CandlestickChart() {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const highlightSeriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const dataRef = useRef<CandlestickData[]>([]);
  const allDatesRef = useRef<string[]>([]);

  const [lastPrice, setLastPrice] = useState(0);
  const [priceChange, setPriceChange] = useState(0);
  const [priceChangePercent, setPriceChangePercent] = useState(0);
  const [crosshairData, setCrosshairData] = useState<OHLCInfo | null>(null);
  const [, setAllDates] = useState<string[]>([]);
  const [, setCandleData] = useState<CandlestickData[]>([]);
  const [selectMode] = useState(false);
  const [, setSelecting] = useState(false);
  const [, setSelBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const chartWrapRef = useRef<HTMLDivElement>(null);

  const today = getTodayStr();
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);

  const search = useSearch({ strict: false }) as UrlSearch;
  const { data: apiBalance } = useGet<ApiCandle[]>(FINANCE_BALANCE, {
    params: { from_date: search?.from_date, to_date: search?.to_date },
  });
  const apiCandles = useMemo<CandlestickData[]>(
    () =>
      (apiBalance ?? []).map((c) => ({
        time: c.time as Time,
        open: Number(c.open),
        high: Number(c.high),
        low: Number(c.low),
        close: Number(c.close),
      })),
    [apiBalance],
  );

  const updateHighlight = useCallback(() => {
    if (!highlightSeriesRef.current || allDatesRef.current.length === 0) return;
    const fromIdx = allDatesRef.current.findIndex((d) => d >= dateFrom);
    if (fromIdx === -1) { highlightSeriesRef.current.setData([]); return; }
    let toIdx = allDatesRef.current.length - 1;
    while (toIdx > 0 && allDatesRef.current[toIdx]! > dateTo) toIdx--;
    if (toIdx < fromIdx) { highlightSeriesRef.current.setData([]); return; }

    const rangeOnly = dataRef.current.slice(fromIdx, toIdx + 1).map((d) => ({ time: d.time, value: d.close }));
    highlightSeriesRef.current.setData(rangeOnly);
  }, [dateFrom, dateTo]);

  const updatePriceState = useCallback((data: CandlestickData[]) => {
    if (data.length < 2) return;
    const last = data[data.length - 1]!;
    const prev = data[data.length - 2]!;
    const change = last.close - prev.close;
    const changePct = (change / prev.close) * 100;
    setLastPrice(last.close);
    setPriceChange(change);
    setPriceChangePercent(changePct);
  }, []);

  const getThemeColors = useCallback(() => readThemeColors(), []);

  const initChart = useCallback(() => {
    if (!containerRef.current) return;

    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const tc = getThemeColors();

    const chart = createChart(containerRef.current, buildChartOptions(containerRef.current, tc));

    const candleSeries = chart.addSeries(CandlestickSeries, candleSeriesOptions);

    // Highlight area series on the same price scale as candles so it aligns
    const highlightSeries = chart.addSeries(AreaSeries, highlightSeriesOptions);

    const data = apiCandles;
    candleSeries.setData(data);
    dataRef.current = data;
    const dates = data.map((d) => timeToString(d.time));
    allDatesRef.current = dates;
    setAllDates(dates);
    setCandleData([...data]);

    updatePriceState(data);
    chart.timeScale().fitContent();

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;

    highlightSeriesRef.current = highlightSeries;

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.seriesData) { setCrosshairData(null); return; }
      const candle = param.seriesData.get(candleSeries) as CandlestickData | undefined;
      if (!candle) { setCrosshairData(null); return; }
      const candleTimeStr = timeToString(candle.time);
      const idx = dataRef.current.findIndex((d) => timeToString(d.time) === candleTimeStr);
      const prev = idx > 0 ? dataRef.current[idx - 1] : null;
      const change = prev ? candle.close - prev.close : 0;
      const changePct = prev ? (change / prev.close) * 100 : 0;
      setCrosshairData({ open: candle.open, high: candle.high, low: candle.low, close: candle.close, time: candleTimeStr, change, changePercent: changePct });
    });

    chart.subscribeClick((param) => {
      if (!param.time || !param.seriesData) return;
      const candle = param.seriesData.get(candleSeries) as CandlestickData | undefined;
      if (!candle) return;
      const dateStr = timeToString(param.time);
      setDateFrom(dateStr);
      setDateTo(dateStr);
    });
  }, [updatePriceState, apiCandles, getThemeColors]);

  // Update highlight when range changes
  useEffect(() => {
    updateHighlight();
  }, [updateHighlight]);

  useEffect(() => {
    initChart();
    return () => { if (chartRef.current) { chartRef.current.remove(); chartRef.current = null; } };
  }, [initChart]);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(() => {
      if (!chartRef.current || !containerRef.current) return;
      chartRef.current.applyOptions({ width: containerRef.current.clientWidth, height: containerRef.current.clientHeight });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Re-apply theme colors when light/dark mode changes
  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (!chartRef.current) return;
      const tc = getThemeColors();
      chartRef.current.applyOptions({
        layout: { background: { type: ColorType.Solid, color: tc.bg }, textColor: tc.text },
        grid: { vertLines: { color: tc.grid }, horzLines: { color: tc.grid } },
        rightPriceScale: { borderColor: tc.border },
        timeScale: { borderColor: tc.border },
      });
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => observer.disconnect();
  }, [getThemeColors]);

  // Toggle chart interactions based on select mode
  useEffect(() => {
    if (!chartRef.current) return;
    if (selectMode) {
      chartRef.current.applyOptions({
        handleScroll: { mouseWheel: false, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
        handleScale: { axisPressedMouseMove: { time: false, price: false }, mouseWheel: false, pinch: false },
      });
    } else {
      chartRef.current.applyOptions({
        handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
        handleScale: { axisPressedMouseMove: { time: true, price: true }, mouseWheel: true, pinch: true },
      });
      setSelBox(null);
      setSelecting(false);
    }
  }, [selectMode]);

  const ohlc = crosshairData;
  const displayPrice = ohlc ? ohlc.close : lastPrice;
  const displayChange = ohlc ? ohlc.change : priceChange;
  const displayChangePct = ohlc ? ohlc.changePercent : priceChangePercent;
  const isPositive = displayChange >= 0;
  const lastData = dataRef.current[dataRef.current.length - 1];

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
