import { cn } from '@/lib/utils';

/**
 * How much of its purchase price a vehicle has already earned back
 * ((cash in − cash out) ÷ purchase price). Red below 0, amber while paying
 * back, green once paid back.
 */
export function PaybackBar({ percent, className, showLabel = true }: { percent: number | null; className?: string; showLabel?: boolean }) {
  if (percent === null) {
    return <span className={cn('text-xs text-muted-foreground', className)}>Prix d&apos;achat non renseigné</span>;
  }

  const width = Math.max(0, Math.min(100, percent));
  const tone = percent >= 100 ? 'bg-emerald-500' : percent >= 50 ? 'bg-amber-500' : percent > 0 ? 'bg-orange-500' : 'bg-red-500';

  return (
    <div className={cn('flex min-w-32 items-center gap-2', className)}>
      <div className='bg-muted relative h-2 flex-1 overflow-hidden rounded-full' role='progressbar' aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn('h-full rounded-full transition-all', tone)} style={{ width: `${width}%` }} />
      </div>
      {showLabel && (
        <span className={cn('w-14 text-end text-xs font-semibold tabular-nums', percent >= 100 ? 'text-emerald-600' : percent < 0 ? 'text-red-600' : 'text-foreground')}>
          {percent >= 100 ? '✓ ' : ''}{Math.round(percent)}%
        </span>
      )}
    </div>
  );
}
