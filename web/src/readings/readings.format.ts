// All formatting for the UI lives here. The data itself keeps real dates and numbers.

const LOCALE = 'en-GB';

const timeFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const dayAndHourFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const countFormat = new Intl.NumberFormat(LOCALE);
const oneDecimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const twoDecimalsFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percentFormat = new Intl.NumberFormat(LOCALE, {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatTime(time: Date): string {
  return timeFormat.format(time);
}

export function formatDay(time: Date): string {
  return dayFormat.format(time);
}

export function formatDayAndHour(time: Date): string {
  return dayAndHourFormat.format(time);
}

/** "process_heat" becomes "Process heat". */
export function formatAssetType(assetType: string): string {
  if (assetType === 'hvac') {
    return 'HVAC';
  }
  const words = assetType.replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function formatCount(count: number): string {
  return countFormat.format(count);
}

export function formatEnergy(energy: number): string {
  return oneDecimalFormat.format(energy);
}

export function formatPrice(price: number): string {
  return twoDecimalsFormat.format(price);
}

export function formatShare(share: number): string {
  return percentFormat.format(share);
}
