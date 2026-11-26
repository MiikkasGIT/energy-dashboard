// All formatting for the UI lives here. The data itself keeps real dates and numbers.

const LOCALE = 'en-GB';

const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const timeOfDayFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' });
const countFormat = new Intl.NumberFormat(LOCALE);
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

/** "Mon 16 Nov, 00:00" */
export function formatTime(time: Date): string {
  return `${dayFormat.format(time)}, ${timeOfDayFormat.format(time)}`;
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

/** The digits before the first thousands separator of a whole number, shown in the primary text colour. */
export function thousandsPart(formattedValue: string): string {
  const separatorIndex = formattedValue.indexOf(',');
  if (separatorIndex === -1) {
    return formattedValue;
  }
  return formattedValue.slice(0, separatorIndex);
}

/** The first thousands separator and everything after it, shown in the secondary text colour. */
export function belowThousandsPart(formattedValue: string): string {
  const separatorIndex = formattedValue.indexOf(',');
  if (separatorIndex === -1) {
    return '';
  }
  return formattedValue.slice(separatorIndex);
}

/** The digits before the decimal point of a formatted number, shown in the primary text colour. */
export function integerPart(formattedValue: string): string {
  return formattedValue.slice(0, formattedValue.indexOf('.'));
}

/** The decimal point and everything after it, shown in the secondary text colour. */
export function decimalPart(formattedValue: string): string {
  return formattedValue.slice(formattedValue.indexOf('.'));
}
