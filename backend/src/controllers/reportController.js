const Transaction = require('../models/Transaction');
const SupplierBill = require('../models/SupplierBill');
const Buyer = require('../models/Buyer');
const Supplier = require('../models/Supplier');
const Expense = require('../models/Expense');
const Settings = require('../models/Settings');
const User = require('../models/User');

const IST_OFFSET_MS = 330 * 60 * 1000;

const getISTDateKey = (d) => {
  const dt = new Date(new Date(d).getTime() + IST_OFFSET_MS);
  return dt.toISOString().slice(0, 10);
};

const parseISTDayStart = (dateStr) => new Date(`${dateStr}T00:00:00.000+05:30`);
const parseISTDayEnd = (dateStr) => new Date(`${dateStr}T23:59:59.999+05:30`);

exports.getDailyBusinessReport = async (req, res, next) => {
  try {
    const { startDate, endDate, all } = req.query;
    const isAllTime = all === 'true' || (!startDate && !endDate && all !== 'false');

    const txnFilter = { isVoid: false };
    const billFilter = { isVoid: false };
    const expFilter = { isVoid: false };

    let resolvedStartKey = startDate || null;
    let resolvedEndKey = endDate || null;

    if (!isAllTime) {
      const todayKey = getISTDateKey(Date.now());
      resolvedStartKey = startDate || getISTDateKey(Date.now() - 7 * 24 * 60 * 60 * 1000);
      resolvedEndKey = endDate || todayKey;

      const start = parseISTDayStart(resolvedStartKey);
      const end = parseISTDayEnd(resolvedEndKey);

      txnFilter.transactionDate = { $gte: start, $lte: end };
      billFilter.transactionDate = { $gte: start, $lte: end };
      expFilter.date = { $gte: start, $lte: end };
    }

    // Execute sales, purchases, and expenses concurrently in a single Promise.all batch
    const [sales, purchases, expenses] = await Promise.all([
      Transaction.find(txnFilter)
        .select('transactionDate type billAmount bigBoxes smallBoxes bigEquivalent amountPaid')
        .lean(),

      SupplierBill.find(billFilter)
        .select('transactionDate grossTotal items')
        .lean(),

      Expense.find(expFilter)
        .select('date amount')
        .lean()
    ]);

    const dateMap = {};

    const ensureDateKey = (key) => {
      if (!dateMap[key]) {
        dateMap[key] = {
          date: key,
          inwardBigBoxes: 0,
          inwardSmallBoxes: 0,
          inwardBigEqv: 0,
          purchaseValue: 0,
          salesBigBoxes: 0,
          salesSmallBoxes: 0,
          salesBigEqv: 0,
          salesValue: 0,
          collections: 0,
          expenses: 0
        };
      }
      return dateMap[key];
    };

    // For single-day queries (e.g. Today), always show that day's row even if 0 activity yet
    if (!isAllTime && resolvedStartKey && resolvedEndKey && resolvedStartKey === resolvedEndKey) {
      ensureDateKey(resolvedStartKey);
    }

    purchases.forEach(p => {
      if (!p.transactionDate) return;
      const key = getISTDateKey(p.transactionDate);
      const row = ensureDateKey(key);
      row.purchaseValue += Number(p.grossTotal) || 0;
      if (Array.isArray(p.items)) {
        p.items.forEach(it => {
          row.inwardBigBoxes += Number(it.bigBoxes) || 0;
          row.inwardSmallBoxes += Number(it.smallBoxes) || 0;
          row.inwardBigEqv += Number(it.bigEquivalent) || Number(it.quantity) || 0;
        });
      }
    });

    sales.forEach(s => {
      if (!s.transactionDate) return;
      const key = getISTDateKey(s.transactionDate);
      const row = ensureDateKey(key);
      if (s.type === 'SALE') {
        row.salesValue += Number(s.billAmount) || 0;
        row.salesBigBoxes += Number(s.bigBoxes) || 0;
        row.salesSmallBoxes += Number(s.smallBoxes) || 0;
        row.salesBigEqv += Number(s.bigEquivalent) || 0;
        row.collections += Number(s.amountPaid) || 0;
      } else if (s.type === 'PAYMENT') {
        row.collections += Number(s.amountPaid) || 0;
      }
    });

    expenses.forEach(e => {
      if (!e.date) return;
      const key = getISTDateKey(e.date);
      const row = ensureDateKey(key);
      row.expenses += Number(e.amount) || 0;
    });

    const reportRows = Object.values(dateMap)
      .map(row => ({
        ...row,
        inwardBigEqv: Math.round((row.inwardBigEqv + Number.EPSILON) * 10) / 10,
        salesBigEqv: Math.round((row.salesBigEqv + Number.EPSILON) * 10) / 10,
        purchaseValue: Math.round(row.purchaseValue * 100) / 100,
        salesValue: Math.round(row.salesValue * 100) / 100,
        collections: Math.round(row.collections * 100) / 100,
        expenses: Math.round(row.expenses * 100) / 100
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      success: true,
      startDate: resolvedStartKey || (reportRows[0]?.date ?? null),
      endDate: resolvedEndKey || (reportRows[reportRows.length - 1]?.date ?? null),
      report: reportRows
    });
  } catch (error) {
    next(error);
  }
};

exports.getAgingReport = async (req, res, next) => {
  try {
    const buyers = await Buyer.find({ isActive: { $ne: false } })
      .select('name phone buyerCode currentBalance createdAt')
      .sort({ name: 1 })
      .lean();

    const dueBuyers = buyers.filter(b => (Number(b.currentBalance) || 0) > 0);
    const dueBuyerIds = dueBuyers.map(b => b._id);

    // Batch lookup last active transaction dates only for buyers with due balance
    const lastTxns = dueBuyerIds.length > 0
      ? await Transaction.aggregate([
          { $match: { buyerId: { $in: dueBuyerIds }, isVoid: false } },
          { $sort: { transactionDate: -1, createdAt: -1 } },
          { $group: { _id: '$buyerId', lastDate: { $first: '$transactionDate' } } }
        ])
      : [];

    const lastDateMap = new Map();
    lastTxns.forEach(t => {
      lastDateMap.set(t._id.toString(), t.lastDate);
    });

    const now = Date.now();
    const result = buyers.map(buyer => {
      const balance = Math.round((Number(buyer.currentBalance) || 0) * 100) / 100;
      const lastDate = lastDateMap.get(buyer._id.toString()) || buyer.createdAt;
      const diffDays = balance > 0 && lastDate
        ? Math.max(0, Math.floor((now - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24)))
        : 0;

      let bucket = '0-7 DAYS';
      if (diffDays > 30) bucket = '30+ DAYS';
      else if (diffDays > 15) bucket = '16-30 DAYS';
      else if (diffDays > 7) bucket = '8-15 DAYS';

      return {
        id: buyer._id,
        name: buyer.name,
        phone: buyer.phone,
        code: buyer.buyerCode,
        balance,
        lastTransactionDate: lastDate,
        daysIdle: diffDays,
        bucket
      };
    });

    const dueRows = result.filter(r => r.balance > 0);
    const totalOutstanding = Math.round(dueRows.reduce((s, r) => s + r.balance, 0) * 100) / 100;
    const totalNetBalance = Math.round(result.reduce((s, r) => s + r.balance, 0) * 100) / 100;

    const summary = {
      under7Days: dueRows.filter(r => r.bucket === '0-7 DAYS').reduce((s, r) => s + r.balance, 0),
      days8to15: dueRows.filter(r => r.bucket === '8-15 DAYS').reduce((s, r) => s + r.balance, 0),
      days16to30: dueRows.filter(r => r.bucket === '16-30 DAYS').reduce((s, r) => s + r.balance, 0),
      over30Days: dueRows.filter(r => r.bucket === '30+ DAYS').reduce((s, r) => s + r.balance, 0),
      totalOutstanding,
      totalNetBalance,
      totalBuyers: result.length,
      dueBuyersCount: dueRows.length,
      settledBuyersCount: result.length - dueRows.length
    };

    res.json({
      success: true,
      summary,
      buyers: result
    });
  } catch (error) {
    next(error);
  }
};

exports.backupDatabase = async (req, res, next) => {
  try {
    const backupData = {
      timestamp: new Date().toISOString(),
      business: 'தேவா & கோ',
      settings: await Settings.find(),
      buyers: await Buyer.find(),
      suppliers: await Supplier.find(),
      transactions: await Transaction.find(),
      supplierBills: await SupplierBill.find(),
      expenses: await Expense.find()
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=deva_co_backup_${Date.now()}.json`);
    res.json(backupData);
  } catch (error) {
    next(error);
  }
};
