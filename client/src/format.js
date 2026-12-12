export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—';

export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString(undefined, { timeStyle: 'short' }) : '—';

// Prisma serialises Decimal as a string ("1.50")
export const formatMoney = (value) => Number(value ?? 0).toFixed(2);