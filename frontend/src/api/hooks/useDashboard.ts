/* eslint-disable react-hooks/purity */
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import type { ApiResponse, DashboardKPIs, HeatmapData, MetricsTrend } from '@/types';

// ─── Query Keys ──────────────────────────────────────────────────────────────
export const dashboardKeys = {
  all: ['dashboard'] as const,
  kpis: (period?: string) => [...dashboardKeys.all, 'kpis', period] as const,
  trends: (months?: number) => [...dashboardKeys.all, 'trends', months] as const,
  heatmap: (year?: number) => [...dashboardKeys.all, 'heatmap', year] as const,
};

// ─── useDashboardKPIs ────────────────────────────────────────────────────────
export function useDashboardKPIs(period: 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR' = 'THIS_MONTH') {
  return useQuery({
    queryKey: dashboardKeys.kpis(period),
    queryFn: () =>
      api
        .get<ApiResponse<DashboardKPIs>>('/metrics/dashboard', { params: { period } })
        .then((r) => r.data),
    staleTime: 1000 * 60 * 5,
    placeholderData: {
      energyKwh: 0,
      energyTrend: 0,
      waterLiters: 0,
      waterTrend: 0,
      wasteKg: 0,
      wasteTrend: 0,
      carbonKgCo2e: 0,
      carbonTrend: 0,
      sustainabilityScore: 0,
      period: 'THIS_MONTH',
    } satisfies DashboardKPIs,
  });
}

// ─── useMetricsTrends ────────────────────────────────────────────────────────
export function useMetricsTrends(months = 12) {
  return useQuery({
    queryKey: dashboardKeys.trends(months),
    queryFn: () =>
      api
        .get<ApiResponse<MetricsTrend[]>>('/metrics/trends', { params: { months } })
        .then((r) => r.data),
    staleTime: 1000 * 60 * 10,
    placeholderData: [],
  });
}

// ─── useHeatmapData ──────────────────────────────────────────────────────────
export function useHeatmapData(year = new Date().getFullYear()) {
  return useQuery({
    queryKey: dashboardKeys.heatmap(year),
    queryFn: () =>
      api
        .get<ApiResponse<HeatmapData[]>>('/metrics/heatmap', { params: { year } })
        .then((r) => r.data),
    staleTime: 1000 * 60 * 30,
    placeholderData: [],
  });
}
