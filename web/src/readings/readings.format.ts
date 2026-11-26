// All formatting for the UI lives here. The data itself keeps real dates and numbers.

const LOCALE = 'en-GB';

const timeFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' });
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

/** "16–22 Nov 2026", the parts both days share are written once. */
export function formatDateRange(start: Date, end: Date): string {
  return dateFormat.formatRange(start, end);
}

/** 6 becomes "06:00". */
export function formatHourOfDay(hourOfDay: number): string {
  return `${String(hourOfDay).padStart(2, '0')}:00`;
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

/** The digits before the decimal point of a formatted number, shown in the primary text colour. */
export function integerPart(formattedValue: string): string {
  return formattedValue.slice(0, formattedValue.indexOf('.'));
}

/** The decimal point and everything after it, shown in the secondary text colour. */
export function decimalPart(formattedValue: string): string {
  return formattedValue.slice(formattedValue.indexOf('.'));
}
