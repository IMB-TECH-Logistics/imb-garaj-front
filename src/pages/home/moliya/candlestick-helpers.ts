import { type Time } from 'lightweight-charts'
import i18n from '@/i18n/i18n';
import { formatCompact, formatIntUz } from '@/lib/number-format';

export interface ApiCandle {
  time: string;
  open: string | number;
  high: string | number;
  low: string | number;
  close: string | number;
}

export interface OHLCInfo {
  open: number;
  high: number;
  low: number;
  close: number;
  time: string;
  change: number;
  changePercent: number;
}

export function timeToString(t: Time): string {
  if (typeof t === 'string') return t;
  if (typeof t === 'number') {
    const d = new Date(t * 1000);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }
  const bd = t as { year: number; month: number; day: number };
  return `${bd.year}-${String(bd.month).padStart(2, '0')}-${String(bd.day).padStart(2, '0')}`;
}

export function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const formatSum = (v: number) =>
  formatCompact(v, {
    abs: true,
    fallback: 'fixed0',
    tiers: [
      { min: 1_000_000_000, div: 1_000_000_000, decimals: 2, suffix: ' ' + i18n.t('fin.units.billion_short') },
      { min: 1_000_000, div: 1_000_000, decimals: 1, suffix: ' ' + i18n.t('fin.units.million_short') },
      { min: 1_000, div: 1_000, decimals: 0, suffix: ' ' + i18n.t('fin.units.thousand_short') },
    ],
  });

export const formatSumFull = (v: number) =>
  formatIntUz(v) + ' ' + i18n.t('page.som');

export const readThemeColors = () => {
    const s = getComputedStyle(document.documentElement);
    const hsl = (v: string) => `hsl(${s.getPropertyValue(v).trim()})`;
    return {
      bg: hsl('--card'),
      border: hsl('--border'),
      text: hsl('--muted-foreground'),
      grid: hsl('--border'),
    };
}
