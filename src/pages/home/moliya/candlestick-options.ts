import { createChart, ColorType, CrosshairMode } from 'lightweight-charts'

import type { CandlestickSeriesPartialOptions, AreaSeriesPartialOptions } from 'lightweight-charts';
import { formatSum } from './candlestick-helpers';

export type ThemeColors = { bg: string; border: string; text: string; grid: string };

export const buildChartOptions = (container: HTMLElement, tc: ThemeColors): Parameters<typeof createChart>[1] => ({
    width: container.clientWidth,
    height: container.clientHeight,
    layout: {
      background: { type: ColorType.Solid, color: tc.bg },
      textColor: tc.text,
      fontFamily: "Trebuchet MS, ui-monospace, Consolas, monospace",
      fontSize: 11,
    },
    grid: {
      vertLines: { color: tc.grid },
      horzLines: { color: tc.grid },
    },
    crosshair: {
      mode: CrosshairMode.Normal,
      vertLine: { width: 1, color: 'rgba(120, 123, 134, 0.4)', style: 0, labelBackgroundColor: tc.border },
      horzLine: { width: 1, color: 'rgba(120, 123, 134, 0.4)', style: 0, labelBackgroundColor: tc.border },
    },
    rightPriceScale: {
      borderColor: tc.border,
      scaleMargins: { top: 0.15, bottom: 0.12 },
      autoScale: true,
    },
    timeScale: {
      borderColor: tc.border,
      timeVisible: false,
      rightOffset: 20,
      barSpacing: 8,
      minBarSpacing: 2,
    },
    handleScale: { axisPressedMouseMove: { time: true, price: true }, mouseWheel: true, pinch: true },
    handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
    localization: { priceFormatter: (price: number) => formatSum(price) },
});

export const candleSeriesOptions: CandlestickSeriesPartialOptions = {
    upColor: '#26a69a',
    downColor: '#ef5350',
    borderDownColor: '#ef5350',
    borderUpColor: '#26a69a',
    wickDownColor: '#ef5350',
    wickUpColor: '#26a69a',
};

export const highlightSeriesOptions: AreaSeriesPartialOptions = {
    topColor: 'rgba(41, 98, 255, 0.15)',
    bottomColor: 'rgba(41, 98, 255, 0.02)',
    lineColor: 'rgba(41, 98, 255, 0.4)',
    lineWidth: 1,
    priceScaleId: 'right',
    crosshairMarkerVisible: false,
    lastValueVisible: false,
    priceLineVisible: false,
};
