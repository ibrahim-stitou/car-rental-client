import apiClient from '@/lib/api';
import { apiRoutes } from '@/config/apiRoutes';
import type { ApiResponse } from '@/types/api.types';
import type { AnalyticsFilters, AnalyticsOverview, FleetAnalytics, VehicleFinance } from '@/types/analytics.types';

const clean = (filters?: AnalyticsFilters) => Object.fromEntries(Object.entries(filters ?? {}).filter(([, v]) => v));

export const analyticsService = {
  overview: (filters?: AnalyticsFilters) =>
    apiClient.get<ApiResponse<AnalyticsOverview>>(apiRoutes.analytics.overview, { params: clean(filters) }).then((r) => r.data),

  fleet: (filters?: AnalyticsFilters) =>
    apiClient.get<ApiResponse<FleetAnalytics>>(apiRoutes.analytics.fleet, { params: clean(filters) }).then((r) => r.data),

  vehicle: (id: string) =>
    apiClient.get<ApiResponse<VehicleFinance>>(apiRoutes.analytics.vehicle(id)).then((r) => r.data),
};
