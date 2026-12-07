/**
 * Shared utilities for Buyer and Supplier A5 Tamil Bill Pads.
 * Ensures zero rupee symbols (₹), zero paisa/decimals, consistent whole-rupee rounding,
 * and unified dynamic business settings resolution.
 */

export const DEFAULT_BILL_SETTINGS = {
  storeName: 'தேவா & கோ',
  tagline: 'தக்காளி & காய்கனி கமிஷன் மண்டி',
  proprietor: 'R. தேவதாஸ்',
  address: '54 A, அண்ணல் காந்தி மார்க்கெட், திண்டுக்கல் – 624 001',
  phones: ['94433 18359', '95853 56765'],
  footerNote: 'நன்றி மீண்டும் வருக',
  defaultCommissionRate: 10
};

export const resolveBillSettings = (settings = {}) => {
  const phones = Array.isArray(settings?.phones)
    ? settings.phones.map((p) => String(p || '').trim()).filter(Boolean)
    : [];

  return {
    storeName: (settings?.storeName || '').trim() || DEFAULT_BILL_SETTINGS.storeName,
    tagline: settings?.tagline !== undefined && String(settings.tagline).trim() !== ''
      ? String(settings.tagline).trim()
      : DEFAULT_BILL_SETTINGS.tagline,
    proprietor: (settings?.proprietor || '').trim() || DEFAULT_BILL_SETTINGS.proprietor,
    address: (settings?.address || '').trim() || DEFAULT_BILL_SETTINGS.address,
    phone1: phones[0] || '',
    phone2: phones[1] || '',
    footerNote: settings?.footerNote !== undefined && String(settings.footerNote).trim() !== ''
      ? String(settings.footerNote).trim()
      : DEFAULT_BILL_SETTINGS.footerNote,
    defaultCommissionRate: Number(settings?.defaultCommissionRate ?? DEFAULT_BILL_SETTINGS.defaultCommissionRate)
  };
};

export const formatBillDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return `${d.getDate().toString().padStart(2, '0')}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getFullYear()}`;
};

/**
 * Formats an amount for printed/exported bills:
 * - Whole rupees only (rounds fractional decimals, no .00, no paisa)
 * - No rupee symbol (₹)
 * - Uses Indian numbering format (e.g., 50,400)
 */
export const formatBillRupees = (val, { zeroAsDash = false } = {}) => {
  const num = Math.round(Number(val) || 0);
  if (zeroAsDash && num === 0) return '—';
  return num.toLocaleString('en-IN');
};

export const resolveBillNumberLabel = (bill) => {
  if (!bill) return '';
  const raw = bill.billNumber ?? bill.lotNumber ?? bill.transactionNumber ?? '';
  if (raw === '' || raw === null || raw === undefined) return '';
  const str = String(raw).trim();
  if (!str) return '';
  return str.startsWith('#') ? str : `#${str}`;
};

export const resolveBillItems = (bill, defaultDescription = 'தக்காளி பெரிய பெட்டி') => {
  let items = Array.isArray(bill?.items) && bill.items.length > 0 ? bill.items : [];
  if (items.length === 0) {
    if ((bill?.bigBoxes || 0) > 0 && (bill?.smallBoxes || 0) > 0) {
      items = [
        {
          rate: bill.ratePerBigBox || 0,
          description: 'தக்காளி பெரிய பெட்டி',
          quantity: bill.bigBoxes,
          amount: (bill.bigBoxes * (bill.ratePerBigBox || 0))
        },
        {
          rate: Math.round((bill.ratePerBigBox || 0) * 0.5),
          description: 'தக்காளி சிறிய பெட்டி',
          quantity: bill.smallBoxes,
          amount: (bill.smallBoxes * Math.round((bill.ratePerBigBox || 0) * 0.5))
        }
      ];
    } else {
      const fallbackQty = bill?.quantity || bill?.bigEquivalent || bill?.bigBoxes || bill?.smallBoxes || 0;
      const fallbackAmt =
        bill?.billAmount ??
        bill?.grossTotal ??
        bill?.totalAmount ??
        ((fallbackQty || 0) * (bill?.ratePerBigBox || 0));

      items = [
        {
          rate: bill?.ratePerBigBox || 0,
          description: bill?.smallBoxes > 0 ? 'தக்காளி சிறிய பெட்டி' : defaultDescription,
          quantity: fallbackQty || 1,
          amount: fallbackAmt || 0
        }
      ];
    }
  }
  return items;
};
