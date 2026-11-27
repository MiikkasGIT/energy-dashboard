// All formatting for the UI lives here. The data itself keeps real dates and numbers.

const LOCALE = 'en-GB';

const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' });
const wholeNumberFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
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
const percentagePointsFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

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

/** Rounded to a whole number, for places with little room like a tooltip. */
export function formatWholeNumber(value: number): string {
  return wholeNumberFormat.format(value);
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

/** The difference between two shares: 0.217 to 0.226 is "+0.9 pp". */
export function formatPercentagePoints(shareDifference: number): string {
  return `${percentagePointsFormat.format(shareDifference * 100)} pp`;
}
