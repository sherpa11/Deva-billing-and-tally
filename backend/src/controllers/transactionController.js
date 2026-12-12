const Transaction = require('../models/Transaction');
const Buyer = require('../models/Buyer');
const { getNextSequenceValue, getNextSequenceRange } = require('../models/Counter');
const { parseTransactionDate } = require('../utils/dateUtils');

exports.createSale = async (req, res, next) => {
  try {
    const {
      buyerId,
      transactionDate,
      bigBoxes = 0,
      smallBoxes = 0,
      ratePerBigBox = 0,
      amountPaid = 0,
      notes = '',
      manualOldBalance,
      items = []
    } = req.body;

    if (!buyerId) {
      return res.status(400).json({ success: false, message: 'வாடிக்கையாளரை தேர்ந்தெடுக்கவும் (Buyer required)' });
    }

    const buyer = await Buyer.findById(buyerId);
    if (!buyer) {
      return res.status(404).json({ success: false, message: 'வாடிக்கையாளர் கிடைக்கவில்லை' });
    }

    // Mathematical calculations (supporting single or multi-row items)
    let processedItems = [];
    let numBig = 0;
    let numSmall = 0;
    let bigEquivalent = 0;
    let numRate = 0;
    let billAmount = 0;

    if (Array.isArray(items) && items.length > 0) {
      processedItems = items.map((it) => {
        const b = Number(it.bigBoxes) || 0;
        const s = Number(it.smallBoxes) || 0;
        const eq = Math.round((b + (s / 2) + Number.EPSILON) * 10) / 10;
        const r = Number(it.ratePerBigBox) || 0;
        const amt = Math.round(eq * r);
        return {
          bigBoxes: b,
          smallBoxes: s,
          bigEquivalent: eq,
          ratePerBigBox: r,
          amount: amt,
          description: it.description || ''
        };
      });

      numBig = processedItems.reduce((acc, it) => acc + it.bigBoxes, 0);
      numSmall = processedItems.reduce((acc, it) => acc + it.smallBoxes, 0);
      bigEquivalent = Math.round((numBig + (numSmall / 2) + Number.EPSILON) * 10) / 10;
      billAmount = processedItems.reduce((acc, it) => acc + it.amount, 0);
      numRate = processedItems.length > 0 ? processedItems[0].ratePerBigBox : 0;
    } else {
      numBig = Number(bigBoxes) || 0;
      numSmall = Number(smallBoxes) || 0;
      numRate = Number(ratePerBigBox) || 0;
      bigEquivalent = Math.round((numBig + (numSmall / 2) + Number.EPSILON) * 10) / 10;
      billAmount = Math.round(bigEquivalent * numRate);
      processedItems = [{
        bigBoxes: numBig,
        smallBoxes: numSmall,
        bigEquivalent,
        ratePerBigBox: numRate,
        amount: billAmount,
        description: ''
      }];
    }

    const numPaid = Number(amountPaid) || 0;
    const oldBal = manualOldBalance !== undefined && manualOldBalance !== null && manualOldBalance !== ''
      ? Number(manualOldBalance)
      : Number(buyer.currentBalance || 0);

    const totalDue = Math.round((billAmount + oldBal) * 100) / 100;
    const newBal = Math.round((totalDue - numPaid) * 100) / 100;

    // Sequential Bill Number & Transaction Sequence in parallel
    const [billNumber, txnSeq] = await Promise.all([
      getNextSequenceValue('buyerBillNumber'),
      getNextSequenceValue('transactionSeq')
    ]);
    const transactionNumber = `TXN-${String(txnSeq).padStart(6, '0')}`;

    const transaction = new Transaction({
      transactionNumber,
      billNumber,
      buyerId: buyer._id,
      type: 'SALE',
      transactionDate: parseTransactionDate(transactionDate),
      bigBoxes: numBig,
      smallBoxes: numSmall,
      bigEquivalent,
      ratePerBigBox: numRate,
      billAmount,
      items: processedItems,
      oldBalance: oldBal,
      totalDue,
      amountPaid: numPaid,
      newBalance: newBal,
      paymentMode: 'CASH',
      notes: notes ? notes.trim() : '',
      createdBy: req.user ? req.user._id : null
    });

    await transaction.save();

    // Update buyer balance
    buyer.currentBalance = newBal;
    buyer.totalPurchases = Math.round(((buyer.totalPurchases || 0) + billAmount) * 100) / 100;
    buyer.totalPayments = Math.round(((buyer.totalPayments || 0) + numPaid) * 100) / 100;
    await buyer.save();

    await transaction.populate('buyerId', 'name phone address buyerCode');

    res.status(201).json({
      success: true,
      message: 'பில் வெற்றிகரமாக உருவாக்கப்பட்டது (Bill generated successfully)',
      bill: transaction
    });
  } catch (error) {
    next(error);
  }
};

exports.createPayment = async (req, res, next) => {
  try {
    const {
      buyerId,
      amountPaid,
      paymentMode = 'CASH',
      transactionDate,
      notes = '',
      manualOldBalance
    } = req.body;

    if (!buyerId) {
      return res.status(400).json({ success: false, message: 'வாடிக்கையாளரை தேர்ந்தெடுக்கவும்' });
    }

    const numPaid = Number(amountPaid);
    if (isNaN(numPaid) || numPaid <= 0) {
      return res.status(400).json({ success: false, message: 'செல்லுபடியான தொகையை உள்ளிடவும் (Valid amount required)' });
    }

    const buyer = await Buyer.findById(buyerId);
    if (!buyer) {
      return res.status(404).json({ success: false, message: 'வாடிக்கையாளர் கிடைக்கவில்லை' });
    }

    const oldBal = manualOldBalance !== undefined && manualOldBalance !== null && manualOldBalance !== ''
      ? Number(manualOldBalance)
      : Number(buyer.currentBalance || 0);

    const newBal = Math.round((oldBal - numPaid) * 100) / 100;

    const txnSeq = await getNextSequenceValue('transactionSeq');
    const transactionNumber = `TXN-${String(txnSeq).padStart(6, '0')}`;

    const transaction = new Transaction({
      transactionNumber,
      buyerId: buyer._id,
      type: 'PAYMENT',
      transactionDate: parseTransactionDate(transactionDate),
      oldBalance: oldBal,
      totalDue: oldBal,
      amountPaid: numPaid,
      newBalance: newBal,
      paymentMode,
      notes: notes ? notes.trim() : 'ரொக்க வரவு (Payment Received)',
      createdBy: req.user ? req.user._id : null
    });

    await transaction.save();

    // Update buyer balance
    buyer.currentBalance = newBal;
    buyer.totalPayments = Math.round(((buyer.totalPayments || 0) + numPaid) * 100) / 100;
    await buyer.save();

    await transaction.populate('buyerId', 'name phone address buyerCode');

    res.status(201).json({
      success: true,
      message: 'வரவு வெற்றிகரமாக பதிவு செய்யப்பட்டது (Payment recorded successfully)',
      payment: transaction
    });
  } catch (error) {
    next(error);
  }
};

exports.voidTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const transaction = await Transaction.findById(id);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'பரிவர்த்தனை கிடைக்கவில்லை' });
    }

    if (transaction.isVoid) {
      return res.status(400).json({ success: false, message: 'இந்த பரிவர்த்தனை ஏற்கனவே ரத்து செய்யப்பட்டுள்ளது' });
    }

    const buyer = await Buyer.findById(transaction.buyerId);
    if (buyer) {
      if (transaction.type === 'SALE') {
        // Reverse sale: subtract billAmount, re-add amountPaid
        buyer.currentBalance = Math.round((buyer.currentBalance - transaction.billAmount + transaction.amountPaid) * 100) / 100;
        buyer.totalPurchases = Math.max(0, Math.round(((buyer.totalPurchases || 0) - transaction.billAmount) * 100) / 100);
        buyer.totalPayments = Math.max(0, Math.round(((buyer.totalPayments || 0) - transaction.amountPaid) * 100) / 100);
      } else if (transaction.type === 'PAYMENT') {
        // Reverse payment: re-add amountPaid to currentBalance
        buyer.currentBalance = Math.round((buyer.currentBalance + transaction.amountPaid) * 100) / 100;
        buyer.totalPayments = Math.max(0, Math.round(((buyer.totalPayments || 0) - transaction.amountPaid) * 100) / 100);
      }
      await buyer.save();
    }

    transaction.isVoid = true;
    transaction.voidReason = reason || 'நிர்வாகியால் ரத்து செய்யப்பட்டது (Voided by Admin)';
    transaction.voidedAt = new Date();
    transaction.voidedBy = req.user ? req.user._id : null;
    await transaction.save();

    res.json({
      success: true,
      message: 'பரிவர்த்தனை வெற்றிகரமாக ரத்து செய்யப்பட்டது (Transaction voided)',
      transaction
    });
  } catch (error) {
    next(error);
  }
};

exports.getTransactions = async (req, res, next) => {
  try {
    const { date, type, buyerId, page = 1, limit = 50 } = req.query;
    let filter = { isVoid: false };

    if (type) {
      filter.type = type;
    }

    if (buyerId) {
      filter.buyerId = buyerId;
    }

    if (date) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(date).trim())) {
        const cleanDate = String(date).trim();
        filter.transactionDate = {
          $gte: new Date(`${cleanDate}T00:00:00.000+05:30`),
          $lte: new Date(`${cleanDate}T23:59:59.999+05:30`)
        };
      } else {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);
        filter.transactionDate = { $gte: start, $lte: end };
      }
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .populate('buyerId', 'name phone buyerCode')
        .populate('createdBy', 'name')
        .lean(),
      Transaction.countDocuments(filter)
    ]);

    res.json({
      success: true,
      count: transactions.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      transactions
    });
  } catch (error) {
    next(error);
  }
};

exports.createBulkTransactions = async (req, res, next) => {
  try {
    const { transactionDate, batchId, entries } = req.body;

    if (!transactionDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(transactionDate).trim())) {
      return res.status(400).json({ success: false, message: 'Valid operational date (YYYY-MM-DD) is required' });
    }

    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one valid entry is required' });
    }

    if (entries.length > 500) {
      return res.status(400).json({ success: false, message: 'Maximum 500 entries allowed per batch' });
    }

    const cleanBatchId = batchId ? String(batchId).trim() : '';
    if (cleanBatchId) {
      const existingBatch = await Transaction.find({ batchId: cleanBatchId, isVoid: false })
        .populate('buyerId', 'name phone buyerCode')
        .lean();
      if (existingBatch.length > 0) {
        const totalBillAmount = existingBatch.reduce((s, t) => s + (t.type === 'SALE' ? (Number(t.billAmount) || 0) : 0), 0);
        const totalAmountPaid = existingBatch.reduce((s, t) => s + (Number(t.amountPaid) || 0), 0);
        const totalBigEquivalent = Math.round((existingBatch.reduce((s, t) => s + (Number(t.bigEquivalent) || 0), 0) + Number.EPSILON) * 10) / 10;
        const billsCount = existingBatch.filter((t) => t.type === 'SALE').length;
        const paymentsCount = existingBatch.filter((t) => t.type === 'PAYMENT').length;

        return res.status(200).json({
          success: true,
          duplicatePrevented: true,
          count: existingBatch.length,
          billsCount,
          paymentsCount,
          transactions: existingBatch,
          summary: {
            totalEntries: existingBatch.length,
            billsCount,
            paymentsCount,
            totalBigEquivalent,
            totalBillAmount,
            totalAmountPaid
          },
          message: `This batch (${existingBatch.length} entries) was already saved. Duplicate submission prevented.`
        });
      }
    }

    const buyerIds = [...new Set(entries.map((e) => (e?.buyerId ? String(e.buyerId).trim() : '')).filter(Boolean))];
    if (buyerIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Each entry must have a selected registered buyer' });
    }

    const buyersList = await Buyer.find({ _id: { $in: buyerIds } }).lean();
    const buyerMap = new Map(buyersList.map((b) => [String(b._id), b]));

    const VALID_MODES = ['CASH', 'GPAY', 'BANK'];
    const parsedEntries = [];
    let saleCount = 0;

    for (let i = 0; i < entries.length; i++) {
      const row = entries[i] || {};
      const rowNum = i + 1;
      const bId = row.buyerId ? String(row.buyerId).trim() : '';
      const buyer = buyerMap.get(bId);

      if (!buyer) {
        return res.status(400).json({
          success: false,
          message: `Row ${rowNum}: Valid existing buyer is required`
        });
      }
      if (buyer.isActive === false) {
        return res.status(400).json({
          success: false,
          message: `Row ${rowNum} (${buyer.name}): Inactive buyer cannot be billed`
        });
      }

      const bigBoxes = Number(row.bigBoxes) || 0;
      const smallBoxes = Number(row.smallBoxes) || 0;
      const rate = Number(row.ratePerBigBox) || 0;
      const amountPaid = Math.round((Number(row.amountPaid) || 0) * 100) / 100;
      const hasBoxes = bigBoxes > 0 || smallBoxes > 0;
      const isSale = row.entryType === 'SALE' || hasBoxes;

      if (bigBoxes < 0 || smallBoxes < 0 || rate < 0 || amountPaid < 0) {
        return res.status(400).json({
          success: false,
          message: `Row ${rowNum} (${buyer.name}): Quantities, rates, and amounts cannot be negative`
        });
      }

      if (isSale) {
        if (!hasBoxes) {
          return res.status(400).json({
            success: false,
            message: `Row ${rowNum} (${buyer.name}): Enter at least one Big or Small box for a bill`
          });
        }
        if (rate <= 0) {
          return res.status(400).json({
            success: false,
            message: `Row ${rowNum} (${buyer.name}): Rate per Big Box must be greater than zero`
          });
        }
        saleCount += 1;
      } else if (amountPaid <= 0) {
        return res.status(400).json({
          success: false,
          message: `Row ${rowNum} (${buyer.name}): Payment amount must be greater than zero`
        });
      }

      const entryDateStr = row.transactionDate && /^\d{4}-\d{2}-\d{2}$/.test(String(row.transactionDate).trim())
        ? String(row.transactionDate).trim()
        : String(transactionDate).trim();

      const paymentMode = VALID_MODES.includes(row.paymentMode) ? row.paymentMode : 'CASH';
      const notes = row.notes ? String(row.notes).trim() : '';
      const description = row.description ? String(row.description).trim() : '';

      parsedEntries.push({
        buyer,
        isSale,
        entryDateStr,
        bigBoxes,
        smallBoxes,
        rate,
        amountPaid,
        paymentMode,
        notes,
        description
      });
    }

    // Reserve counter ranges atomically in a single parallel round-trip
    const [startTxnSeq, startBillNum] = await Promise.all([
      getNextSequenceRange('transactionSeq', parsedEntries.length),
      saleCount > 0 ? getNextSequenceRange('buyerBillNumber', saleCount) : Promise.resolve(null)
    ]);

    // Track per-buyer running totals so multiple entries for the same buyer chain accurately
    const buyerStateMap = new Map();
    buyersList.forEach((b) => {
      buyerStateMap.set(String(b._id), {
        currentBalance: Number(b.currentBalance) || 0,
        totalPurchases: Number(b.totalPurchases) || 0,
        totalPayments: Number(b.totalPayments) || 0
      });
    });

    const docsToInsert = [];
    let currentTxnSeq = startTxnSeq;
    let currentBillNum = startBillNum;
    let totalBillAmount = 0;
    let totalAmountPaid = 0;
    let totalBigEquivalent = 0;
    let paymentsCount = 0;

    for (let i = 0; i < parsedEntries.length; i++) {
      const entry = parsedEntries[i];
      const bKey = String(entry.buyer._id);
      const state = buyerStateMap.get(bKey);

      const txnNum = `TXN-${String(currentTxnSeq++).padStart(6, '0')}`;
      const txnDate = parseTransactionDate(entry.entryDateStr);
      txnDate.setMilliseconds(txnDate.getMilliseconds() + i);

      const oldBal = Math.round(state.currentBalance * 100) / 100;

      if (entry.isSale) {
        const bigEquivalent = Math.round((entry.bigBoxes + (entry.smallBoxes / 2) + Number.EPSILON) * 10) / 10;
        const billAmount = Math.round(bigEquivalent * entry.rate);
        const totalDue = Math.round((oldBal + billAmount) * 100) / 100;
        const newBal = Math.round((totalDue - entry.amountPaid) * 100) / 100;
        const billNumber = currentBillNum++;

        state.currentBalance = newBal;
        state.totalPurchases = Math.round((state.totalPurchases + billAmount) * 100) / 100;
        state.totalPayments = Math.round((state.totalPayments + entry.amountPaid) * 100) / 100;

        totalBillAmount += billAmount;
        totalAmountPaid += entry.amountPaid;
        totalBigEquivalent += bigEquivalent;

        docsToInsert.push({
          transactionNumber: txnNum,
          billNumber,
          buyerId: entry.buyer._id,
          type: 'SALE',
          transactionDate: txnDate,
          bigBoxes: entry.bigBoxes,
          smallBoxes: entry.smallBoxes,
          bigEquivalent,
          ratePerBigBox: entry.rate,
          billAmount,
          items: [{
            bigBoxes: entry.bigBoxes,
            smallBoxes: entry.smallBoxes,
            bigEquivalent,
            ratePerBigBox: entry.rate,
            amount: billAmount,
            description: entry.description
          }],
          oldBalance: oldBal,
          totalDue,
          amountPaid: entry.amountPaid,
          newBalance: newBal,
          paymentMode: entry.paymentMode,
          notes: entry.notes,
          createdBy: req.user ? req.user._id : null,
          ...(cleanBatchId ? { batchId: cleanBatchId } : {})
        });
      } else {
        const newBal = Math.round((oldBal - entry.amountPaid) * 100) / 100;

        state.currentBalance = newBal;
        state.totalPayments = Math.round((state.totalPayments + entry.amountPaid) * 100) / 100;

        totalAmountPaid += entry.amountPaid;
        paymentsCount += 1;

        docsToInsert.push({
          transactionNumber: txnNum,
          buyerId: entry.buyer._id,
          type: 'PAYMENT',
          transactionDate: txnDate,
          oldBalance: oldBal,
          totalDue: oldBal,
          amountPaid: entry.amountPaid,
          newBalance: newBal,
          paymentMode: entry.paymentMode,
          notes: entry.notes || 'ரொக்க வரவு (Quick Daily Entry Payment)',
          createdBy: req.user ? req.user._id : null,
          ...(cleanBatchId ? { batchId: cleanBatchId } : {})
        });
      }
    }

    const insertedDocs = await Transaction.insertMany(docsToInsert);

    const buyerBulkOps = Array.from(buyerStateMap.entries()).map(([bId, state]) => ({
      updateOne: {
        filter: { _id: bId },
        update: {
          $set: {
            currentBalance: state.currentBalance,
            totalPurchases: state.totalPurchases,
            totalPayments: state.totalPayments
          }
        }
      }
    }));

    if (buyerBulkOps.length > 0) {
      await Buyer.bulkWrite(buyerBulkOps);
    }

    const summary = {
      totalEntries: insertedDocs.length,
      billsCount: saleCount,
      paymentsCount,
      totalBigEquivalent: Math.round((totalBigEquivalent + Number.EPSILON) * 10) / 10,
      totalBillAmount: Math.round(totalBillAmount * 100) / 100,
      totalAmountPaid: Math.round(totalAmountPaid * 100) / 100
    };

    res.status(201).json({
      success: true,
      count: insertedDocs.length,
      billsCount: saleCount,
      paymentsCount,
      summary,
      transactions: insertedDocs,
      message: `Saved ${saleCount} bill(s) and ${paymentsCount} payment(s) successfully`
    });
  } catch (error) {
    next(error);
  }
};
