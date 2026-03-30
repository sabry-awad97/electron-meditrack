/**
 * Application Constants
 * Centralized configuration for currency, locale, and other app-wide settings
 */

export const CURRENCY = {
  symbol: "E£", // Egyptian Pound symbol (also: £, LE)
  arabicSymbol: "ج.م", // Arabic symbol (جنية مصري)
  code: "EGP",
  name: "Egyptian Pound",
  arabicName: "جنية مصري",
  locale: "ar-EG", // Arabic (Egypt) locale
  subunit: {
    name: "piastre",
    symbol: "Pt",
    ratio: 100, // 1 pound = 100 piastres
  },
} as const;

/**
 * Format a number as currency
 * @param amount - The amount to format in pounds
 * @param showSymbol - Whether to show the currency symbol (default: true)
 * @param useArabicSymbol - Whether to use Arabic symbol instead of Latin (default: false)
 * @returns Formatted currency string
 */
export function formatCurrency(
  amount: number,
  showSymbol = true,
  useArabicSymbol = false,
): string {
  const formatted = amount.toFixed(2);
  if (!showSymbol) return formatted;

  const symbol = useArabicSymbol ? CURRENCY.arabicSymbol : CURRENCY.symbol;
  return `${symbol}${formatted}`;
}

/**
 * Format a number as currency using Intl.NumberFormat
 * @param amount - The amount to format
 * @returns Formatted currency string with proper locale
 */
export function formatCurrencyLocale(amount: number): string {
  return new Intl.NumberFormat(CURRENCY.locale, {
    style: "currency",
    currency: CURRENCY.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Convert pounds to piastres
 * @param pounds - Amount in Egyptian Pounds
 * @returns Amount in piastres
 */
export function poundsToPiastres(pounds: number): number {
  return pounds * CURRENCY.subunit.ratio;
}

/**
 * Convert piastres to pounds
 * @param piastres - Amount in piastres
 * @returns Amount in Egyptian Pounds
 */
export function piastresToPounds(piastres: number): number {
  return piastres / CURRENCY.subunit.ratio;
}

/**
 * Format amount in piastres
 * @param piastres - Amount in piastres
 * @param showSymbol - Whether to show the currency symbol (default: true)
 * @returns Formatted piastres string
 */
export function formatPiastres(piastres: number, showSymbol = true): string {
  const formatted = piastres.toFixed(0);
  return showSymbol ? `${formatted}${CURRENCY.subunit.symbol}` : formatted;
}
