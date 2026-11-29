'use client';

import Link from 'next/link';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { IconArrowDownRight, IconArrowUpRight, IconInfoCircle } from '@tabler/icons-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useVehicleFinance } from '../hooks/use-analytics';
import { EXPENSE_CATEGORY_LABELS, PAYMENT_METHOD_LABELS, formatMad, formatMonth, paybackDelay } from '../labels';
import { PaybackBar } from './payback-bar';

function Figure({ label, value, tone, hint }: { label: string; value: string; tone?: 'positive' | 'negative'; hint?: string }) {
  return (
    <div className='rounded-lg border p-3'>
      <p className='text-muted-foreground text-xs'>{label}</p>
      <p className={`mt-1 text-lg font-bold tabular-nums ${tone === 'positive' ? 'text-emerald-600' : tone === 'negative' ? 'text-red-600' : ''}`}>{value}</p>
      {hint && <p className='text-muted-foreground mt-0.5 text-xs'>{hint}</p>}
    </div>
  );
}

/** Balance of one vehicle: purchase price vs cash it brought in and cost, month by month. */
export function VehicleFinanceTab({ vehicleId, onEditVehicle }: { vehicleId: string; onEditVehicle?: () => void }) {
  const { data, isLoading } = useVehicleFinance(vehicleId);
  const finance = data?.data;

  if (isLoading || !finance) {
    return <Skeleton className='h-96 w-full' />;
  }

  const { vehicle, balance, months, movements } = finance;
  const price = vehicle.purchase_price;
  const maxCategory = Math.max(1, ...balance.expenses_by_category.map((c) => c.total));

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Rentabilité du véhicule</CardTitle>
          <CardDescription>
            Revenus encaissés moins dépenses, comparés au prix d&apos;achat
            {vehicle.purchase_date && ` (acheté le ${format(new Date(vehicle.purchase_date), 'dd MMM yyyy', { locale: fr })})`}.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-5'>
          {price === null ? (
            <div className='flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300'>
              <IconInfoCircle className='mt-0.5 h-4 w-4 shrink-0' />
              <span>
                Renseignez la date et le prix d&apos;achat pour savoir si la voiture est rentabilisée.{' '}
                {onEditVehicle && <button type='button' onClick={onEditVehicle} className='font-semibold underline'>Modifier le véhicule</button>}
              </span>
            </div>
          ) : (
            <div className='space-y-2'>
              <PaybackBar percent={balance.payback_percent ?? null} className='[&>div]:h-3' />
              <p className='text-muted-foreground text-sm'>
                {(balance.payback_percent ?? 0) >= 100
                  ? `Rentabilisée : bénéfice de ${formatMad(balance.result_after_purchase)} après remboursement du prix d'achat.`
                  : `Reste ${formatMad(balance.remaining_to_payback)} à gagner pour couvrir le prix d'achat`
                    + (balance.months_to_payback ? ` (${paybackDelay(balance.months_to_payback)} au rythme des 6 derniers mois).` : '.')}
              </p>
            </div>
          )}

          <div className='grid grid-cols-2 gap-3 lg:grid-cols-5'>
            <Figure label="Prix d'achat" value={formatMad(price)} />
            <Figure label='Revenus encaissés' value={formatMad(balance.revenue)} tone='positive' />
            <Figure label='Dépenses' value={formatMad(balance.expenses)} tone='negative' />
            <Figure label='Résultat (revenus − dépenses)' value={formatMad(balance.net)} tone={balance.net >= 0 ? 'positive' : 'negative'} />
            <Figure label='Reste dû par les clients' value={formatMad(balance.outstanding)} hint='Non compté dans les revenus' />
          </div>
        </CardContent>
      </Card>

      <div className='grid gap-4 lg:grid-cols-3'>
        <Card className='lg:col-span-2'>
          <CardHeader>
            <CardTitle className='text-base'>Trésorerie mois par mois</CardTitle>
            <CardDescription>Encaissements, dépenses et solde cumulé du véhicule{price !== null ? " (ligne pointillée : prix d'achat)" : ''}.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width='100%' height={280}>
              <ComposedChart data={months.map((m) => ({ ...m, label: formatMonth(m.month) }))}>
                <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
                <XAxis dataKey='label' tick={{ fontSize: 11 }} />
                {/* The axis always reaches the purchase price, so its line stays visible */}
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  domain={price !== null ? ['auto', (dataMax: number) => Math.max(dataMax, price * 1.05)] : undefined}
                />
                <Tooltip formatter={(v: number) => formatMad(v)} />
                <Legend />
                <Bar dataKey='cash_in' name='Encaissé' fill='#10b981' radius={[4, 4, 0, 0]} />
                <Bar dataKey='cash_out' name='Dépensé' fill='#ef4444' radius={[4, 4, 0, 0]} />
                <Line type='monotone' dataKey='cumulative' name='Solde cumulé' stroke='#3b82f6' strokeWidth={2} dot={false} />
                {price !== null && <ReferenceLine y={price} stroke='#f59e0b' strokeDasharray='6 4' />}
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Dépenses par type</CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            {balance.expenses_by_category.length === 0 && <p className='text-muted-foreground text-sm'>Aucune dépense enregistrée.</p>}
            {balance.expenses_by_category.map((c) => (
              <div key={c.category} className='space-y-1'>
                <div className='flex justify-between text-sm'>
                  <span>{EXPENSE_CATEGORY_LABELS[c.category] ?? c.category} <span className='text-muted-foreground text-xs'>({c.count})</span></span>
                  <span className='font-semibold tabular-nums'>{formatMad(c.total)}</span>
                </div>
                <div className='bg-muted h-1.5 overflow-hidden rounded-full'>
                  <div className='h-full rounded-full bg-red-500' style={{ width: `${(c.total / maxCategory) * 100}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Mouvements</CardTitle>
          <CardDescription>Les 100 derniers encaissements et dépenses du véhicule.</CardDescription>
        </CardHeader>
        <CardContent>
          {movements.length === 0 ? (
            <p className='text-muted-foreground py-4 text-center text-sm'>Aucun mouvement.</p>
          ) : (
            <div className='divide-y'>
              {movements.map((m, i) => (
                <div key={i} className='flex items-center gap-3 py-2 text-sm'>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${m.direction === 'in' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950' : 'bg-red-100 text-red-700 dark:bg-red-950'}`}>
                    {m.direction === 'in' ? <IconArrowDownRight className='h-4 w-4' /> : <IconArrowUpRight className='h-4 w-4' />}
                  </span>
                  <div className='min-w-0 flex-1'>
                    {m.reservation_id
                      ? <Link href={`/reservations/${m.reservation_id}`} className='block truncate font-medium hover:underline'>{m.label}</Link>
                      : <p className='truncate font-medium'>{m.label}</p>}
                    <p className='text-muted-foreground text-xs'>
                      {format(new Date(m.date), 'dd/MM/yyyy')}
                      {m.detail && ` · ${(m.direction === 'in' ? PAYMENT_METHOD_LABELS : EXPENSE_CATEGORY_LABELS)[m.detail] ?? m.detail}`}
                    </p>
                  </div>
                  <span className={`font-semibold tabular-nums ${m.direction === 'in' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {m.direction === 'in' ? '+' : '−'}{formatMad(m.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
