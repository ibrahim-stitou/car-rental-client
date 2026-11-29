'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { endOfMonth, endOfQuarter, format, startOfMonth, startOfQuarter, startOfYear, subMonths } from 'date-fns';
import {
  Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  IconAlertTriangle, IconArrowDownRight, IconArrowUpRight, IconBuildingBank, IconCalendarStats, IconCar,
  IconCash, IconClockDollar, IconReceipt, IconRefresh, IconTrendingDown, IconTrendingUp,
} from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { SelectField } from '@/components/shared/select-field';
import { useAgencies } from '@/features/agencies/hooks/use-agencies';
import type { AnalyticsFilters } from '@/types/analytics.types';
import { useAnalyticsOverview, useFleetAnalytics } from '../hooks/use-analytics';
import { EXPENSE_CATEGORY_LABELS, PAYMENT_METHOD_LABELS, UPCOMING_LABELS, VEHICLE_CATEGORY_LABELS, formatMad, formatMonth, variation } from '../labels';
import { FleetProfitabilityTable } from './fleet-profitability-table';
import { PaybackBar } from './payback-bar';

const iso = (d: Date) => format(d, 'yyyy-MM-dd');

const PRESETS = {
  month: { label: 'Ce mois', range: () => [startOfMonth(new Date()), new Date()] },
  last_month: { label: 'Mois dernier', range: () => [startOfMonth(subMonths(new Date(), 1)), endOfMonth(subMonths(new Date(), 1))] },
  quarter: { label: 'Ce trimestre', range: () => [startOfQuarter(new Date()), new Date()] },
  last_quarter: { label: 'Trimestre dernier', range: () => [startOfQuarter(subMonths(new Date(), 3)), endOfQuarter(subMonths(new Date(), 3))] },
  year: { label: 'Cette année', range: () => [startOfYear(new Date()), new Date()] },
  last_12: { label: '12 derniers mois', range: () => [startOfMonth(subMonths(new Date(), 11)), new Date()] },
} as const satisfies Record<string, { label: string; range: () => Date[] }>;

type Preset = keyof typeof PRESETS | 'custom';

function Kpi({ label, value, previous, current, icon: Icon, tone, hint, invert = false }: {
  label: string; value: string; icon: React.ElementType; tone: string; hint?: string;
  current?: number; previous?: number; invert?: boolean;
}) {
  const change = current !== undefined && previous !== undefined ? variation(current, previous) : null;
  // For costs a rise is bad news: the arrow colour is inverted
  const good = change === null ? null : invert ? change <= 0 : change >= 0;
  return (
    <Card>
      <CardContent className='p-4'>
        <div className='flex items-start justify-between gap-2'>
          <p className='text-muted-foreground text-xs font-medium'>{label}</p>
          <span className={`grid h-8 w-8 place-items-center rounded-lg text-white ${tone}`}><Icon className='h-4 w-4' /></span>
        </div>
        <p className='mt-1 text-xl font-bold tabular-nums'>{value}</p>
        <div className='mt-1 flex items-center gap-1 text-xs'>
          {change !== null && (
            <span className={`inline-flex items-center font-semibold ${good ? 'text-emerald-600' : 'text-red-600'}`}>
              {change >= 0 ? <IconTrendingUp className='h-3.5 w-3.5' /> : <IconTrendingDown className='h-3.5 w-3.5' />}
              {change > 0 ? '+' : ''}{change}%
            </span>
          )}
          <span className='text-muted-foreground'>{hint ?? (change !== null ? 'vs période précédente' : '')}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function BarList({ items, tone }: { items: { label: string; total: number; href?: string }[]; tone: string }) {
  const max = Math.max(1, ...items.map((i) => i.total));
  if (items.length === 0) return <p className='text-muted-foreground py-4 text-center text-sm'>Rien sur la période.</p>;
  return (
    <div className='space-y-3'>
      {items.map((item) => (
        <div key={item.label} className='space-y-1'>
          <div className='flex justify-between gap-2 text-sm'>
            {item.href ? <Link href={item.href} className='truncate hover:underline'>{item.label}</Link> : <span className='truncate'>{item.label}</span>}
            <span className='shrink-0 font-semibold tabular-nums'>{formatMad(item.total)}</span>
          </div>
          <div className='bg-muted h-1.5 overflow-hidden rounded-full'>
            <div className={`h-full rounded-full ${tone}`} style={{ width: `${(item.total / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Financial dashboard: cash, activity, expenses, receivables and profitability of each vehicle. */
export function AnalyticsView() {
  const [preset, setPreset] = useState<Preset>('year');
  const [custom, setCustom] = useState({ from: iso(startOfYear(new Date())), to: iso(new Date()) });
  const [agencyId, setAgencyId] = useState('');

  const filters: AnalyticsFilters = useMemo(() => {
    const [from, to] = preset === 'custom' ? [custom.from, custom.to] : PRESETS[preset].range().map(iso);
    return { from, to, agency_id: agencyId || undefined };
  }, [preset, custom, agencyId]);

  const { data: agenciesRes } = useAgencies({ per_page: 200 });
  const { data: overviewRes, isLoading, isFetching, refetch } = useAnalyticsOverview(filters);
  const { data: fleetRes, isLoading: loadingFleet, refetch: refetchFleet } = useFleetAnalytics(filters);
  const o = overviewRes?.data;
  const fleet = fleetRes?.data;

  const agencies = [{ value: '', label: 'Toutes les agences' }, ...(agenciesRes?.data ?? []).map((a) => ({ value: a.id, label: a.name }))];
  const periodLabel = `${new Date(filters.from!).toLocaleDateString('fr-FR')} → ${new Date(filters.to!).toLocaleDateString('fr-FR')}`;

  return (
    <PageContainer scrollable>
      <div className='w-full space-y-6 p-6'>
        {/* Header and filters */}
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Tableau de bord financier</h1>
            <p className='text-muted-foreground text-sm'>Trésorerie, activité, dépenses et rentabilité de chaque véhicule · {periodLabel}</p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex flex-wrap gap-1 rounded-lg border p-1'>
              {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((key) => (
                <Button key={key} size='sm' variant={preset === key ? 'default' : 'ghost'} onClick={() => setPreset(key)}>{PRESETS[key].label}</Button>
              ))}
              <Button size='sm' variant={preset === 'custom' ? 'default' : 'ghost'} onClick={() => setPreset('custom')}>Personnalisé</Button>
            </div>
            {preset === 'custom' && (
              <div className='flex items-center gap-1'>
                <Input type='date' value={custom.from} max={custom.to} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} className='w-40' />
                <span className='text-muted-foreground'>→</span>
                <Input type='date' value={custom.to} min={custom.from} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} className='w-40' />
              </div>
            )}
            <SelectField value={agencyId} onChange={setAgencyId} options={agencies} placeholder='Toutes les agences' className='w-52' />
            <Button size='icon' variant='outline' onClick={() => { refetch(); refetchFleet(); }} aria-label='Actualiser'>
              <IconRefresh className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {isLoading || !o ? (
          <div className='grid gap-4 md:grid-cols-5'>{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className='h-28' />)}</div>
        ) : (
          <>
            {/* Cash */}
            <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-5'>
              <Kpi label='Encaissé' value={formatMad(o.cash.cash_in)} current={o.cash.cash_in} previous={o.cash.previous.cash_in} icon={IconArrowDownRight} tone='bg-emerald-500' />
              <Kpi label='Dépensé' value={formatMad(o.cash.cash_out)} current={o.cash.cash_out} previous={o.cash.previous.cash_out} icon={IconArrowUpRight} tone='bg-red-500' invert />
              <Kpi label='Achats de véhicules' value={formatMad(o.cash.investments)} icon={IconCar} tone='bg-violet-500' hint='Investissements de la période' />
              <Kpi label='Trésorerie nette' value={formatMad(o.cash.net)} current={o.cash.net} previous={o.cash.previous.net} icon={IconBuildingBank} tone={o.cash.net >= 0 ? 'bg-blue-500' : 'bg-orange-500'} />
              <Kpi label='Créances clients' value={formatMad(o.receivables.total)} icon={IconClockDollar} tone='bg-amber-500' hint={`${o.receivables.count} réservation(s) non soldée(s)`} />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Trésorerie sur 12 mois</CardTitle>
                <CardDescription>Encaissements, dépenses, achats de véhicules et solde cumulé (jusqu&apos;au mois de fin de période).</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width='100%' height={300}>
                  <ComposedChart data={o.monthly.map((m) => ({ ...m, label: formatMonth(m.month) }))}>
                    <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
                    <XAxis dataKey='label' tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v: number) => formatMad(v)} />
                    <Legend />
                    <Bar dataKey='cash_in' name='Encaissé' fill='#10b981' radius={[4, 4, 0, 0]} />
                    <Bar dataKey='cash_out' name='Dépensé' fill='#ef4444' radius={[4, 4, 0, 0]} />
                    <Bar dataKey='investments' name='Achats véhicules' fill='#8b5cf6' radius={[4, 4, 0, 0]} />
                    <Line type='monotone' dataKey='cumulative' name='Solde cumulé' stroke='#3b82f6' strokeWidth={2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Activity */}
            <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
              <Kpi label='Réservations (départs)' value={String(o.activity.reservations)} current={o.activity.reservations} previous={o.activity.previous.reservations} icon={IconCalendarStats} tone='bg-indigo-500'
                hint={`${o.activity.cancelled} annulée(s) · ${o.activity.cancellation_rate}%`} />
              <Kpi label="Taux d'occupation de la flotte" value={`${o.activity.occupancy}%`} current={o.activity.occupancy} previous={o.activity.previous.occupancy} icon={IconCar} tone='bg-sky-500' />
              <Kpi label='Prix moyen par jour' value={formatMad(o.activity.average_daily_price)} icon={IconCash} tone='bg-teal-500'
                hint={o.activity.average_duration ? `Durée moyenne : ${o.activity.average_duration} j` : undefined} />
              <Kpi label='Chiffre d’affaires réservé' value={formatMad(o.activity.booked_revenue)} current={o.activity.booked_revenue} previous={o.activity.previous.booked_revenue} icon={IconReceipt} tone='bg-fuchsia-500'
                hint={`${o.activity.new_clients} nouveau(x) client(s)`} />
            </div>

            <div className='grid gap-4 lg:grid-cols-3'>
              <Card>
                <CardHeader><CardTitle className='text-base'>Dépenses par type</CardTitle><CardDescription>{formatMad(o.cash.cash_out)} sur la période</CardDescription></CardHeader>
                <CardContent>
                  <BarList tone='bg-red-500' items={o.expenses.by_category.map((c) => ({ label: EXPENSE_CATEGORY_LABELS[c.category] ?? c.category, total: c.total }))} />
                  {o.expenses.unassigned > 0 && <p className='text-muted-foreground mt-3 text-xs'>dont {formatMad(o.expenses.unassigned)} non rattachés à un véhicule (loyer, salaires…)</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className='text-base'>Encaissements par agence</CardTitle><CardDescription>Paiements reçus sur la période</CardDescription></CardHeader>
                <CardContent className='space-y-5'>
                  <BarList tone='bg-emerald-500' items={o.revenue.by_agency.map((a) => ({ label: a.name ?? '—', total: a.total }))} />
                  <div className='flex flex-wrap gap-2'>
                    {o.revenue.by_method.map((m) => (
                      <span key={m.method} className='rounded-full border px-2.5 py-1 text-xs'>{PAYMENT_METHOD_LABELS[m.method] ?? m.method} : <strong>{formatMad(m.total)}</strong></span>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className='text-base'>Dépenses par agence</CardTitle></CardHeader>
                <CardContent>
                  <BarList tone='bg-orange-500' items={o.expenses.by_agency.map((a) => ({ label: a.name, total: a.total }))} />
                </CardContent>
              </Card>
            </div>

            <div className='grid gap-4 lg:grid-cols-3'>
              <Card>
                <CardHeader><CardTitle className='text-base'>Créances par ancienneté</CardTitle><CardDescription>Ce que les clients doivent encore, selon la date de retour</CardDescription></CardHeader>
                <CardContent>
                  <ResponsiveContainer width='100%' height={200}>
                    <BarChart data={[
                      { label: 'En cours', total: o.receivables.buckets.current },
                      { label: '≤ 30 j', total: o.receivables.buckets.d30 },
                      { label: '31–60 j', total: o.receivables.buckets.d60 },
                      { label: '61–90 j', total: o.receivables.buckets.d90 },
                      { label: '> 90 j', total: o.receivables.buckets.over90 },
                    ]}>
                      <XAxis dataKey='label' tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                      <Tooltip formatter={(v: number) => formatMad(v)} />
                      <Bar dataKey='total' name='Montant dû' fill='#f59e0b' radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                  <Link href='/reservations' className='text-primary text-xs font-medium hover:underline'>Voir les réservations →</Link>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className='text-base'>Sorties prévues (30 jours)</CardTitle><CardDescription>Renouvellements et maintenances planifiées : {formatMad(o.upcoming.total)}</CardDescription></CardHeader>
                <CardContent>
                  {o.upcoming.items.length === 0 ? <p className='text-muted-foreground py-4 text-center text-sm'>Rien de prévu.</p> : (
                    <div className='max-h-60 divide-y overflow-y-auto'>
                      {o.upcoming.items.map((item, i) => (
                        <div key={i} className='flex items-center justify-between gap-2 py-2 text-sm'>
                          <div className='min-w-0'>
                            <p className='truncate font-medium'>{UPCOMING_LABELS[item.type]} · {item.vehicle}</p>
                            <p className='text-muted-foreground text-xs'>{new Date(item.date).toLocaleDateString('fr-FR')}</p>
                          </div>
                          <span className='shrink-0 font-semibold tabular-nums'>{item.amount > 0 ? formatMad(item.amount) : '—'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className='text-base'>Meilleurs clients</CardTitle><CardDescription>Par montant encaissé sur la période</CardDescription></CardHeader>
                <CardContent>
                  <BarList tone='bg-blue-500' items={o.revenue.top_clients.map((c) => ({ label: `${c.name} (${c.reservations})`, total: c.total, href: `/clients/${c.client_id}` }))} />
                </CardContent>
              </Card>
            </div>

            {/* Alerts */}
            {(o.alerts.missing_purchase_price > 0 || o.alerts.old_receivables > 0 || o.alerts.loss_making.length > 0 || o.alerts.low_occupancy.length > 0) && (
              <Card className='border-amber-300'>
                <CardHeader>
                  <CardTitle className='flex items-center gap-2 text-base'><IconAlertTriangle className='h-5 w-5 text-amber-500' />Points d&apos;attention</CardTitle>
                </CardHeader>
                <CardContent className='grid gap-4 text-sm md:grid-cols-2 xl:grid-cols-4'>
                  {o.alerts.missing_purchase_price > 0 && (
                    <div><p className='font-semibold'>{o.alerts.missing_purchase_price} véhicule(s) sans prix d&apos;achat</p><p className='text-muted-foreground text-xs'>Leur rentabilisation ne peut pas être calculée.</p></div>
                  )}
                  {o.alerts.old_receivables > 0 && (
                    <div><p className='font-semibold'>{o.alerts.old_receivables} créance(s) de plus de 60 jours</p><p className='text-muted-foreground text-xs'>Réservations rendues mais pas soldées.</p></div>
                  )}
                  {o.alerts.loss_making.length > 0 && (
                    <div>
                      <p className='font-semibold'>Véhicules déficitaires (dépenses &gt; revenus)</p>
                      {o.alerts.loss_making.slice(0, 5).map((v) => <Link key={v.id} href={`/vehicles/${v.id}`} className='block truncate text-xs hover:underline'>{v.name} · {formatMad(v.net)}</Link>)}
                    </div>
                  )}
                  {o.alerts.low_occupancy.length > 0 && (
                    <div>
                      <p className='font-semibold'>Peu loués sur la période (&lt; 20 %)</p>
                      {o.alerts.low_occupancy.slice(0, 5).map((v) => <Link key={v.id} href={`/vehicles/${v.id}`} className='block truncate text-xs hover:underline'>{v.name} · {v.period.occupancy ?? 0}%</Link>)}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Revenue by vehicle category */}
            {o.revenue.by_category.length > 0 && (
              <Card>
                <CardHeader><CardTitle className='text-base'>Encaissements par catégorie de véhicule</CardTitle></CardHeader>
                <CardContent>
                  <BarList tone='bg-teal-500' items={o.revenue.by_category.map((c) => ({ label: VEHICLE_CATEGORY_LABELS[c.category] ?? c.category, total: c.total }))} />
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* Fleet profitability */}
        <Card>
          <CardHeader>
            <CardTitle>Rentabilité de la flotte</CardTitle>
            <CardDescription>
              Pour chaque véhicule depuis son arrivée : encaissé − dépenses, comparé au prix d&apos;achat. Occupation et revenu par jour sur la période choisie.
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-5'>
            {loadingFleet || !fleet ? <Skeleton className='h-64' /> : (
              <>
                <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                  <div className='rounded-lg border p-4'>
                    <p className='text-muted-foreground text-xs'>Capital investi</p>
                    <p className='text-xl font-bold tabular-nums'>{formatMad(fleet.summary.invested)}</p>
                    <p className='text-muted-foreground text-xs'>{fleet.summary.with_purchase_price}/{fleet.summary.vehicles} véhicules renseignés</p>
                  </div>
                  <div className='rounded-lg border p-4'>
                    <p className='text-muted-foreground mb-2 text-xs'>Flotte rentabilisée (global)</p>
                    <PaybackBar percent={fleet.summary.payback_percent} />
                  </div>
                  <div className='rounded-lg border p-4'>
                    <p className='text-muted-foreground text-xs'>Véhicules rentabilisés</p>
                    <p className='text-xl font-bold tabular-nums text-emerald-600'>{fleet.summary.paid_back} / {fleet.summary.with_purchase_price}</p>
                  </div>
                  <div className='rounded-lg border p-4'>
                    <p className='text-muted-foreground text-xs'>Véhicules déficitaires</p>
                    <p className={`text-xl font-bold tabular-nums ${fleet.summary.loss_making > 0 ? 'text-red-600' : ''}`}>{fleet.summary.loss_making}</p>
                    <p className='text-muted-foreground text-xs'>Occupation moyenne : {fleet.summary.occupancy ?? 0}%</p>
                  </div>
                </div>
                <FleetProfitabilityTable vehicles={fleet.vehicles} />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
