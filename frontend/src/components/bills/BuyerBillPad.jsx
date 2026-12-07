import React from 'react';
import BillMasterShell from './BillMasterShell';
import {
  formatBillDate,
  formatBillRupees,
  resolveBillItems,
  resolveBillNumberLabel
} from './billUtils';

const BRAND_GREEN = '#164e1c';
const HIGHLIGHT_GREEN = '#dff7b8';

/**
 * BuyerBillPad - Dynamic Master Reference Buyer Bill Template
 * Uses shared BillMasterShell for dynamic Settings header/footer, Tamil 'உ' top letter,
 * aligned customer name & date row, and 4-column table without ₹ or paisa.
 */
const BuyerBillPad = React.forwardRef(({ bill, buyer, settings = {} }, ref) => {
  if (!bill) return null;

  const resolvedBuyer = (bill.buyerId && typeof bill.buyerId === 'object')
    ? bill.buyerId
    : (buyer && typeof buyer === 'object')
      ? buyer
      : (bill.buyer && typeof bill.buyer === 'object')
        ? bill.buyer
        : null;

  const buyerName = bill.buyerName
    || resolvedBuyer?.name
    || (typeof bill.buyerId === 'string' && buyer?.name ? buyer.name : '')
    || '';
  const buyerPhone = bill.buyerPhone
    || resolvedBuyer?.phone
    || (typeof bill.buyerId === 'string' && buyer?.phone ? buyer.phone : '')
    || '';

  const dateFormatted = formatBillDate(bill.transactionDate || bill.date || bill.createdAt);
  const billNumberLabel = resolveBillNumberLabel(bill);
  const items = resolveBillItems(bill, 'தக்காளி பெரிய பெட்டி');

  // Preserve underlying calculation precision; format display as whole rupees without ₹ or paisa
  const todayTotal = Number(bill.billAmount) || Number(bill.totalAmount) || items.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
  const oldBalance = Number(bill.oldBalance) || Number(bill.previousBalance) || 0;
  const grandTotal = Math.round((todayTotal + oldBalance) * 100) / 100;
  const amountPaid = Number(bill.amountPaid) || 0;
  const balanceDue = bill.newBalance !== undefined && bill.newBalance !== null
    ? Number(bill.newBalance)
    : Math.round((grandTotal - amountPaid) * 100) / 100;

  const rows = [
    {
      label: 'இன்றைய மொத்தம் :',
      value: formatBillRupees(todayTotal),
      highlight: false,
      height: '24px',
      valueColor: '#0f172a',
      fontSize: '15.5px',
      fontWeight: 700
    },
    {
      label: 'முன் பாக்கி :',
      value: formatBillRupees(oldBalance, { zeroAsDash: true }),
      highlight: false,
      height: '22px',
      valueColor: '#0f172a',
      fontSize: '14.5px',
      fontWeight: 700
    },
    {
      label: 'மொத்தம் :',
      value: formatBillRupees(grandTotal),
      highlight: true,
      height: '25px',
      valueColor: '#0f172a',
      fontSize: '17px',
      fontWeight: 800,
      labelFontSize: '14.5px'
    },
    {
      label: 'வரவு :',
      value: amountPaid > 0 ? formatBillRupees(amountPaid) : '0',
      highlight: false,
      height: '22px',
      valueColor: '#15803d',
      fontSize: '15.5px',
      fontWeight: 700
    },
    {
      label: 'மொத்த பாக்கி :',
      value: formatBillRupees(balanceDue),
      highlight: true,
      height: '26px',
      valueColor: '#dc2626',
      fontSize: '17px',
      fontWeight: 800,
      labelFontSize: '14.5px'
    }
  ];

  const summarySection = (
    <div
      style={{
        margin: '5px 8px 0 8px',
        border: `1.8px solid ${BRAND_GREEN}`,
        borderRadius: '10px',
        overflow: 'hidden',
        backgroundColor: '#ffffff'
      }}
    >
      {rows.map((row, index) => (
        <div
          key={row.label}
          style={{
            display: 'flex',
            alignItems: 'stretch',
            height: row.height,
            backgroundColor: row.highlight ? HIGHLIGHT_GREEN : '#ffffff',
            borderBottom: index < rows.length - 1 ? `1.2px solid ${BRAND_GREEN}` : 'none',
            boxSizing: 'border-box'
          }}
        >
          <div
            style={{
              width: '64.5%',
              borderRight: `1.8px solid ${BRAND_GREEN}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: row.labelFontSize || '13px',
              fontWeight: 800,
              color: '#0f172a',
              padding: '0 8px',
              boxSizing: 'border-box'
            }}
          >
            {row.label}
          </div>
          <div
            style={{
              width: '35.5%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingRight: '14px',
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: row.fontSize,
              fontWeight: row.fontWeight,
              color: row.valueColor,
              letterSpacing: '-0.2px',
              boxSizing: 'border-box'
            }}
          >
            {row.value}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <BillMasterShell
      ref={ref}
      id="buyer-printable-bill"
      className="buyer-bill-canvas"
      settings={settings}
      billNumberLabel={billNumberLabel}
      partyName={buyerName}
      partyPhone={buyerPhone}
      dateFormatted={dateFormatted}
      items={items}
      defaultItemDesc="தக்காளி பெட்டி"
      summarySection={summarySection}
    />
  );
});

BuyerBillPad.displayName = 'BuyerBillPad';

export default BuyerBillPad;
