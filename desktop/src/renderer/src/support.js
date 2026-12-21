// How AssociaGo is supported (single source for every donation link).
export const DONATION_URL = 'https://www.paypal.com/paypalme/lorenzodemarco92';

// Amounts offered in the support appeal (owner decision 2026-12-07); 10 € is suggested.
// null = "other amount": PayPal opens without an amount.
export const DONATION_TIERS = [
  { amount: 5, effectKey: 'support.appeal.tier5' },
  { amount: 10, effectKey: 'support.appeal.tier10', suggested: true },
  { amount: 25, effectKey: 'support.appeal.tier25' },
  { amount: 50, effectKey: 'support.appeal.tier50' },
  { amount: null, effectKey: 'support.appeal.tierOther' }
];

/** PayPal.me link, with the amount in euro when one is chosen. */
export function donationUrl(amount) {
  return Number.isInteger(amount) && amount > 0 ? `${DONATION_URL}/${amount}EUR` : DONATION_URL;
}
