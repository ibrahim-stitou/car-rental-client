'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { IconArrowsSort, IconSearch } from '@tabler/icons-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { FleetVehicle } from '@/types/analytics.types';
import { formatMad, paybackDelay } from '../labels';
import { PaybackBar } from './payback-bar';

type SortKey = 'name' | 'purchase_price' | 'revenue' | 'expenses' | 'net' | 'payback_percent' | 'occupancy' | 'revenue_per_day';

const value = (v: FleetVehicle, key: SortKey): number | string => {
  switch (key) {
    case 'name': return v.name;
    case 'occupancy': return v.period.occupancy ?? -1;
    case 'revenue_per_day': return v.period.revenue_per_day ?? -1;
    case 'payback_percent': return v.payback_percent ?? -Infinity;
    case 'purchase_price': return v.purchase_price ?? -1;
    default: return v[key];
  }
};

/** One line per vehicle: purchase, all-time balance, payback and activity over the period. */
export function FleetProfitabilityTable({ vehicles }: { vehicles: FleetVehicle[] }) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'payback_percent', desc: true });

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return vehicles
      .filter((v) => !term || `${v.name} ${v.registration_number} ${v.agency.name ?? ''}`.toLowerCase().includes(term))
      .sort((a, b) => {
        const x = value(a, sort.key);
        const y = value(b, sort.key);
        const cmp = typeof x === 'string' ? x.localeCompare(String(y)) : x - (y as number);
        return sort.desc ? -cmp : cmp;
      });
  }, [vehicles, search, sort]);

  const header = (key: SortKey, label: string, className = '') => (
    <TableHead className={className}>
      <button type='button' className='inline-flex items-center gap-1 hover:text-foreground' onClick={() => setSort((s) => ({ key, desc: s.key === key ? !s.desc : true }))}>
        {label}<IconArrowsSort className={`h-3.5 w-3.5 ${sort.key === key ? 'text-foreground' : 'opacity-40'}`} />
      </button>
    </TableHead>
  );

  return (
    <div className='space-y-3'>
      <div className='relative max-w-xs'>
        <IconSearch className='text-muted-foreground absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2' />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder='Véhicule, immatriculation, agence…' className='ps-9' />
      </div>
      <div className='overflow-x-auto rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              {header('name', 'Véhicule')}
              {header('purchase_price', "Prix d'achat", 'text-end')}
              {header('revenue', 'Encaissé', 'text-end')}
              {header('expenses', 'Dépenses', 'text-end')}
              {header('net', 'Résultat', 'text-end')}
              {header('payback_percent', 'Rentabilisation', 'min-w-44')}
              {header('occupancy', 'Occupation', 'text-end')}
              {header('revenue_per_day', 'Revenu / jour loué', 'text-end')}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={8} className='text-muted-foreground py-8 text-center'>Aucun véhicule.</TableCell></TableRow>
            )}
            {rows.map((v) => (
              <TableRow key={v.id}>
                <TableCell>
                  <Link href={`/vehicles/${v.id}`} className='font-medium hover:underline'>{v.name}</Link>
                  <p className='text-muted-foreground text-xs'>{v.registration_number}{v.agency.name ? ` · ${v.agency.name}` : ''}</p>
                </TableCell>
                <TableCell className='text-end tabular-nums'>
                  {formatMad(v.purchase_price)}
                  {v.purchase_date && <p className='text-muted-foreground text-xs'>{new Date(v.purchase_date).toLocaleDateString('fr-FR')}</p>}
                </TableCell>
                <TableCell className='text-end tabular-nums text-emerald-600'>{formatMad(v.revenue)}</TableCell>
                <TableCell className='text-end tabular-nums text-red-600'>{formatMad(v.expenses)}</TableCell>
                <TableCell className={`text-end font-semibold tabular-nums ${v.net < 0 ? 'text-red-600' : ''}`}>{formatMad(v.net)}</TableCell>
                <TableCell>
                  <PaybackBar percent={v.payback_percent} />
                  {v.payback_percent !== null && v.payback_percent < 100 && (
                    <p className='text-muted-foreground mt-0.5 text-xs'>
                      Reste {formatMad(v.remaining_to_payback)}{v.months_to_payback ? ` · ${paybackDelay(v.months_to_payback)}` : ''}
                    </p>
                  )}
                </TableCell>
                <TableCell className='text-end tabular-nums'>
                  {v.period.occupancy === null ? '—' : `${v.period.occupancy}%`}
                  <p className='text-muted-foreground text-xs'>{v.period.rented_days} j / {v.period.available_days} j</p>
                </TableCell>
                <TableCell className='text-end tabular-nums'>{formatMad(v.period.revenue_per_day)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
