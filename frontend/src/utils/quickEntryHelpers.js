/**
 * Pure financial & validation helpers for Quick Daily Entry (Deva & Co billing rules).
 * Preserves Deva & Co crate math: 2 Small Boxes = 1 Big Equivalent, Bill = Math.round(BigEq * Rate).
 */

export function calculateBigEquivalent(bigBoxes, smallBoxes) {
  const b = Number(bigBoxes) || 0;
  const s = Number(smallBoxes) || 0;
  return Math.round((b + s / 2 + Number.EPSILON) * 10) / 10;
}

export function roundMoney(val) {
  return Math.round((Number(val) || 0) * 100) / 100;
}

export function formatINR(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function formatBalanceBadge(balance) {
  const bal = roundMoney(balance);
  if (bal > 0) {
    return {
      text: `₹${formatINR(bal)} Due`,
      className: 'bg-amber-50 text-amber-900 border-amber-200'
    };
  }
  if (bal < 0) {
    return {
      text: `₹${formatINR(Math.abs(bal))} Adv`,
      className: 'bg-emerald-50 text-emerald-900 border-emerald-200'
    };
  }
  return {
    text: '₹0 Settled',
    className: 'bg-slate-100 text-slate-600 border-slate-200'
  };
}

/**
 * Evaluate a single Bill Row using current running buyer balance.
 */
export function computeBillRow(row, buyer = null, runningOldBalance = null) {
  const oldBalance = buyer
    ? roundMoney(runningOldBalance !== null ? runningOldBalance : buyer.currentBalance || 0)
    : 0;

  const bigBoxes = Number(row.bigBoxes) || 0;
  const smallBoxes = Number(row.smallBoxes) || 0;
  const bigEquivalent = calculateBigEquivalent(bigBoxes, smallBoxes);
  const ratePerBigBox = Number(row.ratePerBigBox) || 0;
  const amountPaid = roundMoney(Number(row.amountPaid) || 0);
  const hasBoxes = bigBoxes > 0 || smallBoxes > 0;
  const hasDesc = Boolean((row.description || '').trim());

  const todayBill = hasBoxes && ratePerBigBox > 0 ? Math.round(bigEquivalent * ratePerBigBox) : 0;
  const totalDue = roundMoney(oldBalance + todayBill);
  const newBalance = roundMoney(totalDue - amountPaid);

  const hasAnyValues = hasBoxes || amountPaid > 0 || hasDesc;

  let status = 'EMPTY';
  let error = '';

  if (!row.buyerId && !hasAnyValues) {
    status = 'EMPTY';
  } else if (!row.buyerId && hasAnyValues) {
    status = 'PENDING_CUSTOMER';
    error = 'Select a registered customer';
  } else if (row.buyerId && !hasBoxes && amountPaid <= 0) {
    status = 'INCOMPLETE';
    error = 'Enter box quantity or cash paid';
  } else if (bigBoxes < 0 || smallBoxes < 0 || ratePerBigBox < 0 || amountPaid < 0) {
    status = 'INVALID_VALUE';
    error = 'Quantities, rates, and payments cannot be negative';
  } else if (hasBoxes && ratePerBigBox <= 0) {
    status = 'INVALID_RATE';
    error = 'Enter a selling rate greater than ₹0';
  } else {
    status = 'READY';
  }

  return {
    buyer,
    oldBalance,
    bigBoxes,
    smallBoxes,
    bigEquivalent,
    ratePerBigBox,
    hasBoxes,
    todayBill,
    amountPaid,
    totalDue,
    newBalance,
    hasAnyValues,
    status,
    error
  };
}

/**
 * Evaluate a single Payment Collection Row using current running buyer balance.
 */
export function computePaymentRow(row, buyer = null, runningOldBalance = null, defaultDate = '') {
  const oldBalance = buyer
    ? roundMoney(runningOldBalance !== null ? runningOldBalance : buyer.currentBalance || 0)
    : 0;

  const amountPaid = roundMoney(Number(row.amountPaid) || 0);
  const hasNotes = Boolean((row.notes || '').trim());
  const paymentDate = row.paymentDate || defaultDate;
  const paymentMode = row.paymentMode || 'CASH';
  const hasAnyValues = amountPaid > 0 || hasNotes;

  const newBalance = roundMoney(oldBalance - amountPaid);

  let status = 'EMPTY';
  let error = '';

  if (!row.buyerId && !hasAnyValues) {
    status = 'EMPTY';
  } else if (!row.buyerId && hasAnyValues) {
    status = 'PENDING_CUSTOMER';
    error = 'Select a registered customer';
  } else if (amountPaid < 0) {
    status = 'INVALID_VALUE';
    error = 'Payment amount cannot be negative';
  } else if (row.buyerId && amountPaid <= 0) {
    status = 'INCOMPLETE';
    error = 'Enter a valid payment amount (> ₹0)';
  } else {
    status = 'READY';
  }

  return {
    buyer,
    oldBalance,
    amountPaid,
    paymentDate,
    paymentMode,
    notes: row.notes || '',
    newBalance,
    hasAnyValues,
    status,
    error
  };
}

/**
 * Compute aggregate live summary across READY bill and payment rows.
 */
export function computeQuickEntrySummary(computedBills = [], computedPayments = []) {
  const customersSet = new Set();
  const latestBalanceByCustomer = new Map();

  let billsCount = 0;
  let paymentOnlyInBillsCount = 0;
  let paymentsCount = 0;
  let totalBigBoxes = 0;
  let totalSmallBoxes = 0;
  let totalBigEquivalent = 0;
  let totalBillAmount = 0;
  let totalBillPaid = 0;
  let totalCollectionPaid = 0;
  let pendingCount = 0;
  let invalidCount = 0;

  computedBills.forEach((item) => {
    if (item.status === 'PENDING_CUSTOMER') {
      pendingCount += 1;
      return;
    }
    if (item.status === 'INVALID_RATE' || item.status === 'INVALID_VALUE' || item.status === 'INCOMPLETE') {
      invalidCount += 1;
      return;
    }
    if (item.status !== 'READY') return;

    const bKey = String(item.buyer._id);
    customersSet.add(bKey);
    latestBalanceByCustomer.set(bKey, item.newBalance);

    if (item.hasBoxes) {
      billsCount += 1;
    } else if (item.amountPaid > 0) {
      paymentOnlyInBillsCount += 1;
    }

    totalBigBoxes += item.bigBoxes;
    totalSmallBoxes += item.smallBoxes;
    totalBigEquivalent += item.bigEquivalent;
    totalBillAmount += item.todayBill;
    totalBillPaid += item.amountPaid;
  });

  computedPayments.forEach((item) => {
    if (item.status === 'PENDING_CUSTOMER') {
      pendingCount += 1;
      return;
    }
    if (item.status === 'INVALID_VALUE' || item.status === 'INCOMPLETE') {
      invalidCount += 1;
      return;
    }
    if (item.status !== 'READY') return;

    const bKey = String(item.buyer._id);
    customersSet.add(bKey);
    latestBalanceByCustomer.set(bKey, item.newBalance);

    paymentsCount += 1;
    totalCollectionPaid += item.amountPaid;
  });

  const totalAmountPaid = roundMoney(totalBillPaid + totalCollectionPaid);
  let totalNewBalance = 0;
  latestBalanceByCustomer.forEach((bal) => {
    totalNewBalance += bal;
  });

  return {
    billsCount,
    paymentsCount: paymentsCount + paymentOnlyInBillsCount,
    standalonePaymentsCount: paymentsCount,
    readyCount: billsCount + paymentOnlyInBillsCount + paymentsCount,
    uniqueCustomers: customersSet.size,
    pendingCount,
    invalidCount,
    totalBigBoxes,
    totalSmallBoxes,
    totalBigEquivalent: Math.round((totalBigEquivalent + Number.EPSILON) * 10) / 10,
    totalBillAmount: roundMoney(totalBillAmount),
    totalBillPaid: roundMoney(totalBillPaid),
    totalCollectionPaid: roundMoney(totalCollectionPaid),
    totalAmountPaid,
    totalNewBalance: roundMoney(totalNewBalance)
  };
}
