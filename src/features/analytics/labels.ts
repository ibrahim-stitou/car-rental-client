export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  fuel: 'Carburant', maintenance: 'Maintenance', insurance: 'Assurance',
  vignette: 'Vignette', inspection: 'Contrôle technique', repair: 'Réparation',
  cleaning: 'Nettoyage', administrative: 'Administratif', salary: 'Salaire',
  rent: 'Loyer', utilities: 'Charges', claim: 'Sinistre', other: 'Autre',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Espèces', card: 'Carte bancaire', bank_transfer: 'Virement', check: 'Chèque', online: 'En ligne',
};

export const VEHICLE_CATEGORY_LABELS: Record<string, string> = {
  sedan: 'Berline', suv: 'SUV', van: 'Utilitaire', truck: 'Pick-up / camion', convertible: 'Cabriolet',
  coupe: 'Coupé', hatchback: 'Citadine', minivan: 'Monospace',
};

export const UPCOMING_LABELS: Record<string, string> = {
  insurance: 'Assurance', vignette: 'Vignette', inspection: 'Visite technique', maintenance: 'Maintenance',
};

export const formatMad = (value: number | null | undefined, digits = 0) =>
  value === null || value === undefined
    ? '—'
    : `${new Intl.NumberFormat('fr-MA', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value)} MAD`;

export const formatMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' }).format(new Date(y, m - 1, 1));
};

/** Change vs the previous period, in percent (null when there is nothing to compare). */
export const variation = (current: number, previous: number) =>
  previous === 0 ? null : Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;

/** Estimated time left to pay back the purchase (beyond 10 years the estimate means nothing). */
export const paybackDelay = (months: number) => (months > 120 ? 'plus de 10 ans' : `~${months} mois`);
