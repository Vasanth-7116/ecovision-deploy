import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '@/api/client';
import type {
  ApiResponse,
  CarbonCalculationInput,
  CarbonReport,
  PaginatedResponse,
  PaginationParams,
} from '@/types';

// ─── Query Keys ──────────────────────────────────────────────────────────────
export const carbonKeys = {
  all: ['carbon'] as const,
  reports: (params?: PaginationParams) => [...carbonKeys.all, 'reports', params] as const,
  report: (id: string) => [...carbonKeys.all, 'report', id] as const,
};

// ─── useCarbonReports ────────────────────────────────────────────────────────
export function useCarbonReports(params: PaginationParams = { page: 1, size: 10 }) {
  return useQuery({
    queryKey: carbonKeys.reports(params),
    queryFn: () =>
      api
        .get<ApiResponse<PaginatedResponse<CarbonReport>>>('/carbon/reports', { params: params as Record<string, unknown> })
        .then((r) => r.data),
    staleTime: 1000 * 60 * 5,
  });
}

// ─── useCarbonReport ─────────────────────────────────────────────────────────
export function useCarbonReport(id: string) {
  return useQuery({
    queryKey: carbonKeys.report(id),
    queryFn: () =>
      api.get<ApiResponse<CarbonReport>>(`/carbon/reports/${id}`).then((r) => r.data),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 10,
  });
}

// ─── useCalculateCarbon ──────────────────────────────────────────────────────
export function useCalculateCarbon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CarbonCalculationInput) =>
      api.post<ApiResponse<CarbonReport>>('/carbon/calculate', input).then((r) => r.data),
    onSuccess: (report) => {
      // Invalidate list so the new report appears
      queryClient.invalidateQueries({ queryKey: carbonKeys.reports() });
      // Pre-populate the individual report cache
      queryClient.setQueryData(carbonKeys.report(report.id), report);
      toast.success('Carbon footprint calculated successfully!');
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Failed to calculate carbon footprint.');
    },
  });
}

// ─── useDeleteCarbonReport ───────────────────────────────────────────────────
export function useDeleteCarbonReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/carbon/reports/${id}`),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: carbonKeys.report(id) });
      queryClient.invalidateQueries({ queryKey: carbonKeys.reports() });
      toast.success('Report deleted.');
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Failed to delete report.');
    },
  });
}
