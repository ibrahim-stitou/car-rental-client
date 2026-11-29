'use client';

import type { Control } from 'react-hook-form';
import { IconReceipt } from '@tabler/icons-react';
import { Checkbox } from '@/components/ui/checkbox';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';

/**
 * "Also record as an expense" option of cost forms (insurance, vignette,
 * technical inspection). Once linked, the expense follows the amount and
 * date of the record, so the option is replaced by a note.
 */
export function RecordAsExpenseField({ control, linked }: { control: Control<any>; linked: boolean }) {
  if (linked) {
    return (
      <p className='flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground'>
        <IconReceipt className='h-4 w-4 shrink-0' />
        Ce coût est enregistré dans les dépenses du véhicule et suit les modifications.
      </p>
    );
  }

  return (
    <FormField control={control} name='create_expense' render={({ field }) => (
      <FormItem className='flex items-start gap-3 rounded-lg border p-3'>
        <FormControl>
          <Checkbox checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} className='mt-0.5' />
        </FormControl>
        <div className='space-y-0.5'>
          <FormLabel className='cursor-pointer'>Enregistrer aussi en dépense</FormLabel>
          <p className='text-xs text-muted-foreground'>Le montant est ajouté aux dépenses du véhicule (trésorerie, rentabilité).</p>
        </div>
      </FormItem>
    )} />
  );
}
