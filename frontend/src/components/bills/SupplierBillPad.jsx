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
 * SupplierBillPad - Dynamic Master Reference Supplier Bill Template
 * Uses shared BillMasterShell for dynamic Settings header/footer, Tamil 'உ' top letter,
 * aligned supplier name & date row, and 4-column table without ₹ or paisa.
 */
const SupplierBillPad = React.forwardRef(({ bill, supplier, settings = {} }, ref) => {
  if (!bill) return null;

  const resolvedSupplier = (bill.supplierId && typeof bill.supplierId === 'object')
    ? bill.supplierId
    : (supplier && typeof supplier === 'object')
      ? supplier
      : (bill.supplier && typeof bill.supplier === 'object')
        ? bill.supplier
        : null;

  const supplierName = bill.supplierName
    || resolvedSupplier?.name
    || (typeof bill.supplierId === 'string' && supplier?.name ? supplier.name : '')
    || '';
  const supplierPhone = bill.supplierPhone
    || resolvedSupplier?.phone
    || (typeof bill.supplierId === 'string' && supplier?.phone ? supplier.phone : '')
    || '';

  const dateFormatted = formatBillDate(bill.transactionDate || bill.createdAt);
  const billNumberLabel = resolveBillNumberLabel(bill);
  const items = resolveBillItems(bill, 'தக்காளி பெரிய பெட்டி');

  // Preserve underlying financial precision; display whole rupees without ₹ or paisa
  const grossTotal = Number(bill.grossTotal) || Number(bill.totalAmount) || items.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
  const deductions = bill.deductions || {};
  const comm = Number(deductions.commission) || 0;
  const gate = Number(deductions.gate) || 0;
  const coolie = Number(deductions.coolie) || 0;
  const rent = Number(deductions.rent) || 0;

  const prevBal = bill.previousBalance !== undefined && bill.previousBalance !== null
    ? Number(bill.previousBalance)
    : (bill.oldBalance !== undefined ? Number(bill.oldBalance) : (Number(deductions.debit) || 0));

  const totalPayable = bill.totalPayable !== undefined && bill.totalPayable !== null
    ? Number(bill.totalPayable)
    : (bill.netPayable !== undefined ? Number(bill.netPayable) : Math.max(0, grossTotal - (comm + gate + coolie + rent) + prevBal));

  const amountPaid = Number(bill.amountPaid) || 0;

  const remainingBalance = bill.remainingBalance !== undefined && bill.remainingBalance !== null
    ? Number(bill.remainingBalance)
    : (bill.newBalance !== undefined ? Number(bill.newBalance) : Math.round((totalPayable - amountPaid) * 100) / 100);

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
      {/* Row 1: மொத்தத் தொகை (Gross Total) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '24px',
          borderBottom: `1.2px solid ${BRAND_GREEN}`,
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: '72.5%',
            backgroundColor: HIGHLIGHT_GREEN,
            borderRight: `1.8px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12.5px',
            fontWeight: 800,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          மொத்தத் தொகை (Gross Total) :
        </div>
        <div
          style={{
            width: '27.5%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingRight: '14px',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '15.5px',
            fontWeight: 700,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          {formatBillRupees(grossTotal)}
        </div>
      </div>

      {/* Row 2: கமிஷன் & கேட் */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '23px',
          borderBottom: `1.2px solid ${BRAND_GREEN}`,
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: '46%',
            borderRight: `1.8px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 12px 0 10px',
            boxSizing: 'border-box'
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>கமிஷன் :</span>
          <span style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>
            {formatBillRupees(comm, { zeroAsDash: true })}
          </span>
        </div>
        <div
          style={{
            width: '54%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 14px 0 10px',
            boxSizing: 'border-box'
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>கேட் :</span>
          <span style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>
            {formatBillRupees(gate, { zeroAsDash: true })}
          </span>
        </div>
      </div>

      {/* Row 3: கூலி & வாடகை */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '23px',
          borderBottom: `1.2px solid ${BRAND_GREEN}`,
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: '46%',
            borderRight: `1.8px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 12px 0 10px',
            boxSizing: 'border-box'
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>கூலி :</span>
          <span style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>
            {formatBillRupees(coolie, { zeroAsDash: true })}
          </span>
        </div>
        <div
          style={{
            width: '54%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 14px 0 10px',
            boxSizing: 'border-box'
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>வாடகை :</span>
          <span style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>
            {formatBillRupees(rent, { zeroAsDash: true })}
          </span>
        </div>
      </div>

      {/* Row 4: பற்று (முன் பாக்கி) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '23px',
          borderBottom: `1.2px solid ${BRAND_GREEN}`,
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: '72.5%',
            borderRight: `1.8px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            paddingLeft: '10px',
            fontSize: '12px',
            fontWeight: 800,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          பற்று (முன் பாக்கி) :
        </div>
        <div
          style={{
            width: '27.5%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingRight: '14px',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '15.5px',
            fontWeight: 700,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          {formatBillRupees(prevBal, { zeroAsDash: true })}
        </div>
      </div>

      {/* Row 5: மொத்தம் (Grand Total) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '27px',
          borderBottom: `1.2px solid ${BRAND_GREEN}`,
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: '72.5%',
            backgroundColor: HIGHLIGHT_GREEN,
            borderRight: `1.8px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            fontWeight: 800,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          மொத்தம் :
        </div>
        <div
          style={{
            width: '27.5%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingRight: '14px',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '17px',
            fontWeight: 800,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          {formatBillRupees(totalPayable)}
        </div>
      </div>

      {/* Row 6: கொடுத்தது & மீதி பாக்கி */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          height: '27px',
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: '26%',
            backgroundColor: HIGHLIGHT_GREEN,
            borderRight: `1.2px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12.5px',
            fontWeight: 800,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          கொடுத்தது :
        </div>
        <div
          style={{
            width: '23%',
            borderRight: `1.8px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingRight: '10px',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '15px',
            fontWeight: 700,
            color: '#15803d',
            boxSizing: 'border-box'
          }}
        >
          {amountPaid > 0 ? formatBillRupees(amountPaid) : '0'}
        </div>
        <div
          style={{
            width: '23.5%',
            backgroundColor: HIGHLIGHT_GREEN,
            borderRight: `1.2px solid ${BRAND_GREEN}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12.5px',
            fontWeight: 800,
            color: '#0f172a',
            boxSizing: 'border-box'
          }}
        >
          மீதி பாக்கி :
        </div>
        <div
          style={{
            width: '27.5%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingRight: '14px',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: '16px',
            fontWeight: 800,
            color: '#dc2626',
            boxSizing: 'border-box'
          }}
        >
          {formatBillRupees(remainingBalance)}
        </div>
      </div>
    </div>
  );

  return (
    <BillMasterShell
      ref={ref}
      id="supplier-printable-bill"
      className="supplier-bill-canvas"
      settings={settings}
      billNumberLabel={billNumberLabel}
      partyName={supplierName}
      partyPhone={supplierPhone}
      dateFormatted={dateFormatted}
      items={items}
      defaultItemDesc="தக்காளி பெரிய பெட்டி"
      summarySection={summarySection}
    />
  );
});

SupplierBillPad.displayName = 'SupplierBillPad';

export default SupplierBillPad;
