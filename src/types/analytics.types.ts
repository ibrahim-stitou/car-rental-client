// Financial analytics (GET /analytics/*): cash in = payments, cash out = expenses,
// investment = vehicle purchases, payback = (cash in − cash out) ÷ purchase price.

export interface AnalyticsFilters {
  from?: string;
  to?: string;
  agency_id?: string;
}

export interface CashSummary {
  cash_in: number;
  cash_out: number;
  investments: number;
  operating: number;
  net: number;
}

export interface MonthlyCash {
  month: string;
  cash_in: number;
  cash_out: number;
  investments?: number;
  net: number;
  cumulative: number;
}

export interface FleetVehicle {
  id: string;
  name: string;
  registration_number: string;
  category: string;
  status: string;
  agency: { id: string; name: string | null };
  purchase_date: string | null;
  purchase_price: number | null;
  revenue: number;
  expenses: number;
  net: number;
  result_after_purchase: number | null;
  payback_percent: number | null;
  remaining_to_payback: number | null;
  months_to_payback: number | null;
  period: {
    revenue: number;
    expenses: number;
    rented_days: number;
    available_days: number;
    occupancy: number | null;
    revenue_per_day: number | null;
  };
}

export interface FleetSummary {
  vehicles: number;
  with_purchase_price: number;
  invested: number;
  revenue: number;
  expenses: number;
  net: number;
  paid_back: number;
  loss_making: number;
  payback_percent: number | null;
  occupancy: number | null;
}

export interface FleetAnalytics {
  period: { from: string; to: string; days: number };
  summary: FleetSummary;
  vehicles: FleetVehicle[];
}

export interface ActivityStats {
  reservations: number;
  cancelled: number;
  cancellation_rate: number;
  booked_revenue: number;
  rented_days: number;
  occupancy: number;
  average_daily_price: number | null;
  average_duration: number | null;
  new_clients: number;
}

export interface UpcomingOutflow {
  type: 'insurance' | 'vignette' | 'inspection' | 'maintenance';
  date: string;
  amount: number;
  vehicle: string;
}

export interface AnalyticsOverview {
  period: { from: string; to: string; previous_from: string; previous_to: string };
  cash: CashSummary & { previous: CashSummary };
  monthly: MonthlyCash[];
  receivables: { total: number; count: number; buckets: Record<'current' | 'd30' | 'd60' | 'd90' | 'over90', number> };
  upcoming: { total: number; items: UpcomingOutflow[] };
  activity: ActivityStats & { previous: ActivityStats };
  expenses: {
    by_category: { category: string; total: number }[];
    by_agency: { agency_id: string | null; name: string; total: number }[];
    unassigned: number;
  };
  revenue: {
    by_agency: { agency_id: string; name: string | null; total: number }[];
    by_category: { category: string; total: number }[];
    by_method: { method: string; total: number }[];
    top_clients: { client_id: string; name: string; total: number; reservations: number }[];
  };
  fleet: { summary: FleetSummary; top_profitable: FleetVehicle[]; top_costly: FleetVehicle[] };
  alerts: {
    low_occupancy: FleetVehicle[];
    loss_making: FleetVehicle[];
    missing_purchase_price: number;
    old_receivables: number;
  };
}

export interface VehicleFinance {
  vehicle: { id: string; name: string; purchase_date: string | null; purchase_price: number | null };
  balance: Partial<FleetVehicle> & {
    revenue: number;
    expenses: number;
    net: number;
    outstanding: number;
    expenses_by_category: { category: string; total: number; count: number }[];
  };
  months: MonthlyCash[];
  movements: { direction: 'in' | 'out'; date: string; amount: number; label: string; detail: string | null; reservation_id: string | null }[];
}
