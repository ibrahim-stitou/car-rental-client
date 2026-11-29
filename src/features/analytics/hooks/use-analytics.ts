import { useQuery } from '@tanstack/react-query';
import { analyticsService } from '@/services/analytics.service';
import type { AnalyticsFilters } from '@/types/analytics.types';

export const analyticsKeys = {
  all: ['analytics'] as const,
  overview: (filters?: AnalyticsFilters) => [...analyticsKeys.all, 'overview', filters] as const,
  fleet: (filters?: AnalyticsFilters) => [...analyticsKeys.all, 'fleet', filters] as const,
  vehicle: (id: string) => [...analyticsKeys.all, 'vehicle', id] as const,
};

export function useAnalyticsOverview(filters: AnalyticsFilters) {
  return useQuery({ queryKey: analyticsKeys.overview(filters), queryFn: () => analyticsService.overview(filters) });
}

export function useFleetAnalytics(filters: AnalyticsFilters) {
  return useQuery({ queryKey: analyticsKeys.fleet(filters), queryFn: () => analyticsService.fleet(filters) });
}

export function useVehicleFinance(id: string, options?: { enabled?: boolean }) {
  return useQuery({ queryKey: analyticsKeys.vehicle(id), queryFn: () => analyticsService.vehicle(id), enabled: options?.enabled ?? true });
}
