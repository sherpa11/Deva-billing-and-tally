import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import api from '../api/api';
import SearchableBuyerSelect from '../components/SearchableBuyerSelect';
import {
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Receipt,
  Wallet,
  Eye,
  X,
  RefreshCw,
  Calendar
} from 'lucide-react';
import {
  computeBillRow,
  computePaymentRow,
  computeQuickEntrySummary,
  formatINR,
  formatBalanceBadge
} from '../utils/quickEntryHelpers';

const getTodayIST = () => {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return '';
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return dateStr;
};

const createEmptyBillRow = (defaultRate = '') => ({
  id: `bill_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  buyerId: '',
  bigBoxes: '',
  smallBoxes: '',
  ratePerBigBox: defaultRate ? String(defaultRate) : '',
  amountPaid: '',
  description: '',
  showSmall: false
});

const createEmptyPaymentRow = (defaultDate = '') => ({
  id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  buyerId: '',
  paymentDate: defaultDate || getTodayIST(),
  paymentMode: 'CASH',
  amountPaid: '',
  notes: ''
});

const generateBatchId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `bulk_${crypto.randomUUID()}`;
  }
  return `bulk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

const QuickDailyEntry = ({
  selectedDate,
  setSelectedDate,
  onBack,
  onSaved,
  isActive = true
}) => {
  const [operationalDate, setOperationalDate] = useState(() => selectedDate || getTodayIST());
  const [buyers, setBuyers] = useState([]);
  const [existingCount, setExistingCount] = useState(0);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Optional user-entered Default Rate helper (no hardcoded external rate)
  const [defaultRate, setDefaultRate] = useState('');

  // Section 1: Multi-row Customer Bills
  const [billRows, setBillRows] = useState(() => [
    createEmptyBillRow(''),
    createEmptyBillRow(''),
    createEmptyBillRow('')
  ]);

  // Section 2: Multi-row Payment Collections
  const [paymentRows, setPaymentRows] = useState(() => [
    createEmptyPaymentRow(selectedDate || getTodayIST()),
    createEmptyPaymentRow(selectedDate || getTodayIST()),
    createEmptyPaymentRow(selectedDate || getTodayIST())
  ]);

  // Review & Save state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [batchId, setBatchId] = useState(() => generateBatchId());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveResult, setSaveResult] = useState(null);

  const billRowRefs = useRef({});
  const paymentRowRefs = useRef({});

  // Sync operationalDate with navbar selectedDate when changed externally
  useEffect(() => {
    if (selectedDate) {
      setOperationalDate(selectedDate);
    }
  }, [selectedDate]);

  const handleOperationalDateChange = (newDate) => {
    setOperationalDate(newDate);
    if (setSelectedDate) setSelectedDate(newDate);
    // Keep untouched payment rows aligned with the newly selected operational date
    setPaymentRows((prev) =>
      prev.map((r) => (!r.buyerId && !r.amountPaid ? { ...r, paymentDate: newDate } : r))
    );
  };

  const todayIST = getTodayIST();
  const isToday = operationalDate === todayIST;

  const loadReferenceData = useCallback(async () => {
    setLoadingData(true);
    setLoadError('');
    try {
      const [buyersRes, txnsRes] = await Promise.all([
        api.get('/buyers?status=active&dropdown=true'),
        api.get(`/transactions?date=${operationalDate}&limit=1`)
      ]);
      if (buyersRes.data?.success) {
        setBuyers(buyersRes.data.buyers || []);
      }
      if (txnsRes.data?.success) {
        setExistingCount(txnsRes.data.total ?? (txnsRes.data.transactions?.length || 0));
      }
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Failed to load registered buyers and daily count');
    } finally {
      setLoadingData(false);
    }
  }, [operationalDate]);

  useEffect(() => {
    if (isActive) {
      loadReferenceData();
    }
  }, [isActive, loadReferenceData]);

  // Fast buyer map lookup
  const buyerMap = useMemo(() => {
    const map = new Map();
    buyers.forEach((b) => map.set(String(b._id), b));
    return map;
  }, [buyers]);

  // Track how many times each buyer is selected across both sections
  const selectionCountByBuyer = useMemo(() => {
    const counts = new Map();
    billRows.forEach((r) => {
      if (r.buyerId) counts.set(String(r.buyerId), (counts.get(String(r.buyerId)) || 0) + 1);
    });
    paymentRows.forEach((r) => {
      if (r.buyerId) counts.set(String(r.buyerId), (counts.get(String(r.buyerId)) || 0) + 1);
    });
    return counts;
  }, [billRows, paymentRows]);

  // Chained per-buyer running balance calculation across Bills first, then Payments
  const { computedBills, computedPayments } = useMemo(() => {
    const runningBalMap = new Map();
    buyers.forEach((b) => runningBalMap.set(String(b._id), Number(b.currentBalance) || 0));

    const nextBills = billRows.map((row) => {
      const buyer = row.buyerId ? buyerMap.get(String(row.buyerId)) || null : null;
      const bKey = buyer ? String(buyer._id) : null;
      const prevRunning = bKey && runningBalMap.has(bKey) ? runningBalMap.get(bKey) : null;
      const evaluated = computeBillRow(row, buyer, prevRunning);
      if (bKey && evaluated.status === 'READY') {
        runningBalMap.set(bKey, evaluated.newBalance);
      }
      return { row, ...evaluated };
    });

    const nextPayments = paymentRows.map((row) => {
      const buyer = row.buyerId ? buyerMap.get(String(row.buyerId)) || null : null;
      const bKey = buyer ? String(buyer._id) : null;
      const prevRunning = bKey && runningBalMap.has(bKey) ? runningBalMap.get(bKey) : null;
      const evaluated = computePaymentRow(row, buyer, prevRunning, operationalDate);
      if (bKey && evaluated.status === 'READY') {
        runningBalMap.set(bKey, evaluated.newBalance);
      }
      return { row, ...evaluated };
    });

    return { computedBills: nextBills, computedPayments: nextPayments };
  }, [billRows, paymentRows, buyers, buyerMap, operationalDate]);

  const summary = useMemo(() => {
    return computeQuickEntrySummary(computedBills, computedPayments);
  }, [computedBills, computedPayments]);

  const readyBills = useMemo(
    () => computedBills.filter((item) => item.status === 'READY'),
    [computedBills]
  );
  const readyPayments = useMemo(
    () => computedPayments.filter((item) => item.status === 'READY'),
    [computedPayments]
  );

  // Detect any partially filled or invalid rows so nothing is silently discarded
  const problemRows = useMemo(() => {
    const issues = [];
    computedBills.forEach((item, idx) => {
      if (['PENDING_CUSTOMER', 'INCOMPLETE', 'INVALID_RATE', 'INVALID_VALUE'].includes(item.status)) {
        issues.push(`Bill Row #${idx + 1}: ${item.error}`);
      }
    });
    computedPayments.forEach((item, idx) => {
      if (['PENDING_CUSTOMER', 'INCOMPLETE', 'INVALID_VALUE'].includes(item.status)) {
        issues.push(`Payment Row #${idx + 1}: ${item.error}`);
      }
    });
    return issues;
  }, [computedBills, computedPayments]);

  // Bill Row operations
  const handleAddBillRows = (count = 1, scrollToNew = false) => {
    const newRows = Array.from({ length: count }, () => createEmptyBillRow(defaultRate));
    setBillRows((prev) => [...prev, ...newRows]);
    if (scrollToNew && newRows[0]) {
      setTimeout(() => {
        const el = billRowRefs.current[newRows[0].id];
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const handleRemoveBillRow = (rowId) => {
    setBillRows((prev) => {
      if (prev.length <= 1) return [createEmptyBillRow(defaultRate)];
      return prev.filter((r) => r.id !== rowId);
    });
  };

  const handleBillRowChange = (rowId, field, value) => {
    setSaveError('');
    setBillRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r))
    );
  };

  const handleToggleSmallBoxes = (rowId) => {
    setBillRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, showSmall: !r.showSmall } : r))
    );
  };

  const handleApplyDefaultRate = () => {
    const clean = defaultRate.replace(/[^0-9]/g, '');
    if (!clean || Number(clean) <= 0) {
      setSaveError('Enter a valid Default Rate (> ₹0) before clicking Apply All.');
      return;
    }
    setSaveError('');
    setBillRows((prev) => prev.map((r) => ({ ...r, ratePerBigBox: clean })));
  };

  // Payment Row operations
  const handleAddPaymentRows = (count = 1, scrollToNew = false) => {
    const newRows = Array.from({ length: count }, () => createEmptyPaymentRow(operationalDate));
    setPaymentRows((prev) => [...prev, ...newRows]);
    if (scrollToNew && newRows[0]) {
      setTimeout(() => {
        const el = paymentRowRefs.current[newRows[0].id];
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const handleRemovePaymentRow = (rowId) => {
    setPaymentRows((prev) => {
      if (prev.length <= 1) return [createEmptyPaymentRow(operationalDate)];
      return prev.filter((r) => r.id !== rowId);
    });
  };

  const handlePaymentRowChange = (rowId, field, value) => {
    setSaveError('');
    setPaymentRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r))
    );
  };

  // Review & Validation before saving
  const handleOpenReview = () => {
    setSaveError('');
    if (problemRows.length > 0) {
      setSaveError(`Fix incomplete/invalid rows before saving — ${problemRows[0]}${problemRows.length > 1 ? ` (+${problemRows.length - 1} more)` : ''}`);
      return;
    }
    if (summary.readyCount === 0) {
      setSaveError('Please enter at least one valid customer bill or payment entry before saving.');
      return;
    }
    setBatchId(generateBatchId());
    setReviewOpen(true);
  };

  // Confirm & Submit Single Atomic Batch
  const handleConfirmSave = async () => {
    if (saving || summary.readyCount === 0) return;

    setSaving(true);
    setSaveError('');

    try {
      const billEntriesPayload = readyBills.map((item) => ({
        entryType: item.hasBoxes ? 'SALE' : 'PAYMENT',
        buyerId: item.row.buyerId,
        transactionDate: operationalDate,
        bigBoxes: item.bigBoxes,
        smallBoxes: item.smallBoxes,
        ratePerBigBox: item.hasBoxes ? item.ratePerBigBox : 0,
        description: (item.row.description || '').trim(),
        amountPaid: item.amountPaid,
        paymentMode: 'CASH',
        notes: ''
      }));

      const paymentEntriesPayload = readyPayments.map((item) => ({
        entryType: 'PAYMENT',
        buyerId: item.row.buyerId,
        transactionDate: item.paymentDate || operationalDate,
        bigBoxes: 0,
        smallBoxes: 0,
        ratePerBigBox: 0,
        amountPaid: item.amountPaid,
        paymentMode: item.paymentMode || 'CASH',
        notes: (item.notes || '').trim()
      }));

      const res = await api.post('/transactions/bulk', {
        transactionDate: operationalDate,
        batchId,
        entries: [...billEntriesPayload, ...paymentEntriesPayload]
      });

      if (res.data?.success) {
        setSaveResult(res.data);
        setReviewOpen(false);
        await loadReferenceData();
        if (onSaved) onSaved();
      }
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to save daily entries batch. No records were duplicated.');
    } finally {
      setSaving(false);
    }
  };

  const handleStartNewBatch = () => {
    setSaveResult(null);
    setBillRows([
      createEmptyBillRow(defaultRate),
      createEmptyBillRow(defaultRate),
      createEmptyBillRow(defaultRate)
    ]);
    setPaymentRows([
      createEmptyPaymentRow(operationalDate),
      createEmptyPaymentRow(operationalDate),
      createEmptyPaymentRow(operationalDate)
    ]);
    setBatchId(generateBatchId());
    setSaveError('');
  };

  const hasAnyTouchedRow = summary.readyCount > 0 || problemRows.length > 0;

  return (
    <div className="space-y-4 sm:space-y-5 pb-8">
      {/* TOP HEADER & TOOLBAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-subtle space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Quick Daily Entry
                </h1>
                <span className="text-[11px] font-bold bg-forest-50 text-forest-700 border border-forest-200 px-2.5 py-0.5 rounded-full">
                  Bulk Bills &amp; Payments
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Record multiple customer sales bills and payment collections for the day in one sheet, verify totals, and save safely.
              </p>
            </div>
          </div>

          {/* Operational Date + Default Rate Toolbar */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-[11px] font-bold text-slate-500">Date:</span>
              <input
                type="date"
                value={operationalDate}
                onChange={(e) => handleOperationalDateChange(e.target.value)}
                className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none font-mono cursor-pointer"
              />
              {!isToday && (
                <button
                  type="button"
                  onClick={() => handleOperationalDateChange(todayIST)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-forest-50 text-forest-700 border border-forest-200 hover:bg-forest-100"
                >
                  Today
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 bg-amber-50/80 border border-amber-200 rounded-xl px-2.5 py-1">
              <span className="text-[11px] font-bold text-amber-900">Default Rate:</span>
              <div className="flex items-center">
                <span className="text-xs font-bold text-amber-800 mr-0.5">₹</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  placeholder="Rate"
                  value={defaultRate}
                  onChange={(e) => setDefaultRate(e.target.value.replace(/[^0-9]/g, ''))}
                  className="w-16 text-xs font-bold font-mono text-slate-900 bg-white border border-amber-300 rounded-lg px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyDefaultRate}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                title="Apply this rate to all bill rows"
              >
                Apply All
              </button>
            </div>
          </div>
        </div>

        {/* Existing Operational Date Safety Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-forest-600 shrink-0" />
            <span>
              <strong>{existingCount}</strong> existing {existingCount === 1 ? 'entry' : 'entries'} on{' '}
              <span className="font-mono font-bold">{formatDisplayDate(operationalDate)}</span> will be{' '}
              <strong className="text-slate-900">preserved untouched</strong>. New bills and payments below are added safely.
            </span>
          </div>
          <button
            type="button"
            onClick={loadReferenceData}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 hover:text-slate-900"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>{loadingData ? 'Refreshing...' : 'Refresh Balances'}</span>
          </button>
        </div>
      </div>

      {/* SAVE SUCCESS SUMMARY BANNER */}
      {saveResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 sm:p-6 shadow-subtle space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-forest-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-base sm:text-lg font-black text-emerald-950">
                {saveResult.duplicatePrevented
                  ? 'Duplicate Submission Prevented'
                  : 'Daily Entries Saved Successfully!'}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-800 font-medium mt-0.5">
                {saveResult.message} for operational date{' '}
                <span className="font-mono font-bold">{formatDisplayDate(operationalDate)}</span>.
              </p>
              {saveResult.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-3">
                  <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Bills Saved</span>
                    <span className="text-base font-black text-slate-900 font-mono">{saveResult.summary.billsCount}</span>
                  </div>
                  <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Payments Saved</span>
                    <span className="text-base font-black text-sky-700 font-mono">{saveResult.summary.paymentsCount}</span>
                  </div>
                  <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Boxes Sold</span>
                    <span className="text-base font-black text-forest-700 font-mono">{saveResult.summary.totalBigEquivalent} Big Eq</span>
                  </div>
                  <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Bills Total</span>
                    <span className="text-base font-black text-slate-900 font-mono">₹{formatINR(saveResult.summary.totalBillAmount)}</span>
                  </div>
                  <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Payments Total</span>
                    <span className="text-base font-black text-emerald-700 font-mono">₹{formatINR(saveResult.summary.totalAmountPaid)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
            >
              View Dashboard &amp; Print Bills
            </button>
            <button
              type="button"
              onClick={handleStartNewBatch}
              className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition-colors"
            >
              Enter Another Batch
            </button>
          </div>
        </div>
      )}

      {/* VALIDATION / API ERROR BANNER */}
      {(loadError || saveError) && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="font-semibold">{loadError || saveError}</span>
        </div>
      )}

      {/* LIVE 5 SUMMARY KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-subtle">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Bills Entered
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-lg sm:text-xl font-black text-slate-900 font-mono">
              {summary.billsCount}
            </span>
            {summary.standalonePaymentsCount > 0 && (
              <span className="text-[11px] font-bold text-sky-600">
                +{summary.standalonePaymentsCount} pay
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-subtle">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Boxes Sold
          </span>
          <div className="text-lg sm:text-xl font-black text-forest-700 font-mono mt-1">
            {summary.totalBigEquivalent}{' '}
            <span className="text-xs font-bold text-slate-500">Big Eq</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-subtle">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Bill Amount
          </span>
          <div className="text-lg sm:text-xl font-black text-slate-900 font-mono mt-1">
            ₹{formatINR(summary.totalBillAmount)}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-subtle">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Total Payments
          </span>
          <div className="text-lg sm:text-xl font-black text-emerald-700 font-mono mt-1">
            ₹{formatINR(summary.totalAmountPaid)}
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-white rounded-2xl border border-amber-200/90 p-3.5 shadow-subtle">
          <span className="text-[10px] sm:text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
            Affected Balance
          </span>
          <div className="text-lg sm:text-xl font-black text-amber-800 font-mono mt-1">
            ₹{formatINR(summary.totalNewBalance)}
          </div>
        </div>
      </div>

      {/* PARTIAL ENTRY WARNING */}
      {problemRows.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Incomplete rows detected ({problemRows.length}):</strong>{' '}
            <span>{problemRows.slice(0, 3).join(' • ')}</span>
            {problemRows.length > 3 && <span> (+{problemRows.length - 3} more)</span>}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION 1: CUSTOMER SALES BILLS (BULK BILLING)                        */}
      {/* ===================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-subtle overflow-visible">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/80 bg-[#FAFCF9] rounded-t-2xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-forest-50 border border-forest-200 flex items-center justify-center text-forest-700 shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Customer Sales Bills
              </h2>
              <p className="text-[11px] text-slate-500">
                Select registered customer, enter Big/Small boxes (2 Small = 1 Big Eqv), rate, and optional cash paid on bill
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-forest-50 text-forest-700 border border-forest-200">
            {readyBills.length} Ready Bill{readyBills.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Desktop Bills Table */}
        <div className="hidden md:block overflow-visible">
          <div className="overflow-x-auto lg:overflow-visible">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-2 text-center w-8">#</th>
                  <th className="py-2.5 px-2 min-w-[205px] w-[225px]">Customer</th>
                  <th className="py-2.5 px-2 text-right w-[104px]">Old Balance</th>
                  <th className="py-2.5 px-2 text-center w-[110px]">Boxes</th>
                  <th className="py-2.5 px-2 text-left min-w-[110px] w-[125px]">Item / Note</th>
                  <th className="py-2.5 px-2 text-right w-[84px]">Rate (₹)</th>
                  <th className="py-2.5 px-2 text-right w-[94px]">Bill Amt</th>
                  <th className="py-2.5 px-2 text-right w-[96px]">Paid Now (₹)</th>
                  <th className="py-2.5 px-2 text-right w-[110px]">New Balance</th>
                  <th className="py-2.5 px-1.5 text-center w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {computedBills.map((item, idx) => {
                  const { row } = item;
                  const oldBadge = formatBalanceBadge(item.oldBalance);
                  const newBadge = formatBalanceBadge(item.newBalance);
                  const isMultiSelected = row.buyerId && (selectionCountByBuyer.get(String(row.buyerId)) || 0) > 1;
                  const hasIssue = ['PENDING_CUSTOMER', 'INCOMPLETE', 'INVALID_RATE', 'INVALID_VALUE'].includes(item.status);

                  return (
                    <tr
                      key={row.id}
                      ref={(el) => {
                        billRowRefs.current[row.id] = el;
                      }}
                      className={`transition-colors ${
                        hasIssue
                          ? 'bg-amber-50/50'
                          : item.status === 'READY'
                          ? 'hover:bg-slate-50/70'
                          : 'hover:bg-slate-50/40'
                      }`}
                    >
                      <td className="py-2 px-2 text-center font-mono text-xs font-bold text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Customer */}
                      <td className="py-2 px-2 align-top">
                        <SearchableBuyerSelect
                          buyers={buyers}
                          compact
                          value={row.buyerId}
                          placeholder="Search buyer..."
                          onChange={(selectedId) => handleBillRowChange(row.id, 'buyerId', selectedId)}
                        />
                        {isMultiSelected && (
                          <span className="inline-block text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded mt-1">
                            Chained balance across rows
                          </span>
                        )}
                        {hasIssue && (
                          <span className="inline-block text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded mt-1 ml-1">
                            {item.error}
                          </span>
                        )}
                      </td>

                      {/* Old Balance */}
                      <td className="py-2 px-2 text-right align-middle">
                        {item.buyer ? (
                          <span className={`inline-block font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg border whitespace-nowrap ${oldBadge.className}`}>
                            {oldBadge.text}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">—</span>
                        )}
                      </td>

                      {/* Boxes (Big + optional Small) */}
                      <td className="py-2 px-2 align-top">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            step="1"
                            placeholder="Big"
                            value={row.bigBoxes}
                            onChange={(e) => handleBillRowChange(row.id, 'bigBoxes', e.target.value)}
                            className="w-full min-w-[54px] h-9 px-1.5 text-center font-mono font-black text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            aria-label={`Bill Row ${idx + 1} Big Boxes`}
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => handleToggleSmallBoxes(row.id)}
                            className={`h-9 px-1.5 rounded-lg text-[10px] font-bold border shrink-0 ${
                              row.showSmall || Number(row.smallBoxes) > 0
                                ? 'bg-forest-50 text-forest-700 border-forest-300'
                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                            }`}
                            title="Toggle Small Boxes (2 Small = 1 Big)"
                          >
                            +S
                          </button>
                        </div>
                        {(row.showSmall || Number(row.smallBoxes) > 0) && (
                          <div className="mt-1 flex items-center gap-1">
                            <input
                              type="number"
                              inputMode="numeric"
                              min="0"
                              step="1"
                              placeholder="Small"
                              value={row.smallBoxes}
                              onChange={(e) => handleBillRowChange(row.id, 'smallBoxes', e.target.value)}
                              className="w-full min-w-[48px] h-7 px-1.5 text-center font-mono font-bold text-[11px] text-slate-700 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-forest-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              aria-label={`Bill Row ${idx + 1} Small Boxes`}
                            />
                            {item.bigEquivalent > 0 && (
                              <span className="text-[10px] font-mono font-bold text-slate-500 whitespace-nowrap">
                                ={item.bigEquivalent}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Description */}
                      <td className="py-2 px-2 align-top">
                        <input
                          type="text"
                          placeholder="தக்காளி பெட்டி"
                          value={row.description}
                          onChange={(e) => handleBillRowChange(row.id, 'description', e.target.value)}
                          className="w-full min-w-[105px] h-9 px-2 text-xs text-slate-800 bg-white border border-slate-300 rounded-lg font-tamil focus:outline-none focus:ring-2 focus:ring-forest-600"
                          aria-label={`Bill Row ${idx + 1} Description`}
                        />
                      </td>

                      {/* Rate */}
                      <td className="py-2 px-2 align-top">
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1"
                          placeholder="Rate"
                          value={row.ratePerBigBox}
                          onChange={(e) =>
                            handleBillRowChange(row.id, 'ratePerBigBox', e.target.value.replace(/[^0-9.]/g, ''))
                          }
                          className="w-full min-w-[70px] h-9 px-2 text-right font-mono font-bold text-xs text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          aria-label={`Bill Row ${idx + 1} Rate`}
                        />
                      </td>

                      {/* Today's Bill Amount */}
                      <td className="py-2 px-2 text-right align-middle font-mono font-black text-sm text-slate-900 whitespace-nowrap">
                        {item.todayBill > 0 ? `₹${formatINR(item.todayBill)}` : '—'}
                      </td>

                      {/* Paid Now */}
                      <td className="py-2 px-2 align-top">
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1"
                          placeholder="0"
                          value={row.amountPaid}
                          onChange={(e) =>
                            handleBillRowChange(row.id, 'amountPaid', e.target.value.replace(/[^0-9.]/g, ''))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && idx === computedBills.length - 1) {
                              e.preventDefault();
                              handleAddBillRows(1, true);
                            }
                          }}
                          className="w-full min-w-[78px] h-9 px-2 text-right font-mono font-black text-xs text-emerald-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          aria-label={`Bill Row ${idx + 1} Cash Paid`}
                        />
                      </td>

                      {/* New Balance */}
                      <td className="py-2 px-2 text-right align-middle">
                        {item.buyer && item.hasAnyValues ? (
                          <span className={`inline-block font-mono font-black text-[11px] px-2 py-0.5 rounded-lg border whitespace-nowrap ${newBadge.className}`}>
                            {newBadge.text}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">—</span>
                        )}
                      </td>

                      {/* Remove */}
                      <td className="py-2 px-1.5 text-center align-middle">
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => handleRemoveBillRow(row.id)}
                          className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Remove bill row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 text-xs font-black text-slate-900">
                  <td className="py-3 px-2 text-center">#</td>
                  <td colSpan={2} className="py-3 px-2 uppercase tracking-wider">
                    Bill Totals ({readyBills.length} ready)
                  </td>
                  <td className="py-3 px-2 text-center font-mono text-forest-700 whitespace-nowrap">
                    {summary.totalBigEquivalent} Big Eq
                  </td>
                  <td colSpan={2}></td>
                  <td className="py-3 px-2 text-right font-mono text-sm text-slate-900 whitespace-nowrap">
                    ₹{formatINR(summary.totalBillAmount)}
                  </td>
                  <td className="py-3 px-2 text-right font-mono text-sm text-emerald-700 whitespace-nowrap">
                    ₹{formatINR(summary.totalBillPaid)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Mobile Bills Card View */}
        <div className="md:hidden p-3 space-y-3">
          {computedBills.map((item, idx) => {
            const { row } = item;
            const oldBadge = formatBalanceBadge(item.oldBalance);
            const newBadge = formatBalanceBadge(item.newBalance);

            return (
              <div key={row.id} className="rounded-xl border border-slate-200 p-3 space-y-2.5 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-500 uppercase">Bill #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    {item.buyer && (
                      <span className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded border ${oldBadge.className}`}>
                        Old: {oldBadge.text}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveBillRow(row.id)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <SearchableBuyerSelect
                  buyers={buyers}
                  compact
                  value={row.buyerId}
                  placeholder="Search registered buyer..."
                  onChange={(selectedId) => handleBillRowChange(row.id, 'buyerId', selectedId)}
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Big Boxes</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={row.bigBoxes}
                      onChange={(e) => handleBillRowChange(row.id, 'bigBoxes', e.target.value)}
                      className="w-full h-9 px-2 text-center font-mono font-bold text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Small Boxes</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={row.smallBoxes}
                      onChange={(e) => handleBillRowChange(row.id, 'smallBoxes', e.target.value)}
                      className="w-full h-9 px-2 text-center font-mono font-bold text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Rate (₹)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Rate"
                      value={row.ratePerBigBox}
                      onChange={(e) => handleBillRowChange(row.id, 'ratePerBigBox', e.target.value)}
                      className="w-full h-9 px-2 text-center font-mono font-bold text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">Paid Now (₹)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={row.amountPaid}
                      onChange={(e) => handleBillRowChange(row.id, 'amountPaid', e.target.value)}
                      className="w-full h-9 px-2 text-center font-mono font-bold text-xs text-emerald-700 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
                  <span className="text-slate-600 font-semibold">
                    Bill: <strong className="font-mono text-slate-900">₹{formatINR(item.todayBill)}</strong>
                  </span>
                  {item.buyer && item.hasAnyValues && (
                    <span className={`font-mono font-bold text-[11px] px-2 py-0.5 rounded border ${newBadge.className}`}>
                      New: {newBadge.text}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Bill Row Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200/80 bg-white rounded-b-2xl flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleAddBillRows(1, true)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Bill Row</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddBillRows(5, true)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add 5 Rows</span>
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: CUSTOMER PAYMENT COLLECTIONS (BULK PAYMENTS)               */}
      {/* ===================================================================== */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-subtle overflow-visible">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/80 bg-[#F4F9FF] rounded-t-2xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Customer Payment Collections
              </h2>
              <p className="text-[11px] text-slate-500">
                Record cash, UPI/GPay, or bank collections received against existing buyer ledgers
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
            {readyPayments.length} Ready Payment{readyPayments.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Desktop Payments Table */}
        <div className="hidden md:block overflow-visible">
          <div className="overflow-x-auto lg:overflow-visible">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-2 text-center w-8">#</th>
                  <th className="py-2.5 px-2 min-w-[210px] w-[230px]">Customer</th>
                  <th className="py-2.5 px-2 text-right w-[108px]">Current Bal</th>
                  <th className="py-2.5 px-2 text-center w-[132px]">Payment Date</th>
                  <th className="py-2.5 px-2 text-center w-[108px]">Mode</th>
                  <th className="py-2.5 px-2 text-right w-[116px]">Amount Paid (₹)</th>
                  <th className="py-2.5 px-2 text-right w-[112px]">New Balance</th>
                  <th className="py-2.5 px-2 text-left min-w-[140px]">Remarks</th>
                  <th className="py-2.5 px-1.5 text-center w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {computedPayments.map((item, idx) => {
                  const { row } = item;
                  const oldBadge = formatBalanceBadge(item.oldBalance);
                  const newBadge = formatBalanceBadge(item.newBalance);
                  const hasIssue = ['PENDING_CUSTOMER', 'INCOMPLETE', 'INVALID_VALUE'].includes(item.status);

                  return (
                    <tr
                      key={row.id}
                      ref={(el) => {
                        paymentRowRefs.current[row.id] = el;
                      }}
                      className={`transition-colors ${
                        hasIssue
                          ? 'bg-amber-50/50'
                          : item.status === 'READY'
                          ? 'hover:bg-slate-50/70'
                          : 'hover:bg-slate-50/40'
                      }`}
                    >
                      <td className="py-2 px-2 text-center font-mono text-xs font-bold text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Customer */}
                      <td className="py-2 px-2 align-top">
                        <SearchableBuyerSelect
                          buyers={buyers}
                          compact
                          value={row.buyerId}
                          placeholder="Search buyer..."
                          onChange={(selectedId) => handlePaymentRowChange(row.id, 'buyerId', selectedId)}
                        />
                        {hasIssue && (
                          <span className="inline-block text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded mt-1">
                            {item.error}
                          </span>
                        )}
                      </td>

                      {/* Current Balance */}
                      <td className="py-2 px-2 text-right align-middle">
                        {item.buyer ? (
                          <span className={`inline-block font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg border whitespace-nowrap ${oldBadge.className}`}>
                            {oldBadge.text}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">—</span>
                        )}
                      </td>

                      {/* Payment Date */}
                      <td className="py-2 px-2 align-top">
                        <input
                          type="date"
                          value={row.paymentDate}
                          onChange={(e) => handlePaymentRowChange(row.id, 'paymentDate', e.target.value)}
                          className="w-full min-w-[122px] h-9 px-2 text-xs font-mono font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                          aria-label={`Payment Row ${idx + 1} Date`}
                        />
                      </td>

                      {/* Payment Mode */}
                      <td className="py-2 px-2 align-top">
                        <select
                          value={row.paymentMode}
                          onChange={(e) => handlePaymentRowChange(row.id, 'paymentMode', e.target.value)}
                          className="w-full min-w-[96px] h-9 px-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                          aria-label={`Payment Row ${idx + 1} Mode`}
                        >
                          <option value="CASH">Cash</option>
                          <option value="GPAY">GPay / UPI</option>
                          <option value="BANK">Bank</option>
                        </select>
                      </td>

                      {/* Payment Amount */}
                      <td className="py-2 px-2 align-top">
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1"
                          placeholder="0"
                          value={row.amountPaid}
                          onChange={(e) =>
                            handlePaymentRowChange(row.id, 'amountPaid', e.target.value.replace(/[^0-9.]/g, ''))
                          }
                          className="w-full min-w-[100px] h-9 px-2.5 text-right font-mono font-black text-sm text-emerald-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          aria-label={`Payment Row ${idx + 1} Amount`}
                        />
                      </td>

                      {/* New Balance */}
                      <td className="py-2 px-2 text-right align-middle">
                        {item.buyer && item.amountPaid > 0 ? (
                          <span className={`inline-block font-mono font-black text-[11px] px-2 py-0.5 rounded-lg border whitespace-nowrap ${newBadge.className}`}>
                            {newBadge.text}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">—</span>
                        )}
                      </td>

                      {/* Remarks */}
                      <td className="py-2 px-2 align-top">
                        <input
                          type="text"
                          placeholder="Optional remarks..."
                          value={row.notes}
                          onChange={(e) => handlePaymentRowChange(row.id, 'notes', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && idx === computedPayments.length - 1) {
                              e.preventDefault();
                              handleAddPaymentRows(1, true);
                            }
                          }}
                          className="w-full min-w-[130px] h-9 px-2.5 text-xs text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                          aria-label={`Payment Row ${idx + 1} Remarks`}
                        />
                      </td>

                      {/* Remove */}
                      <td className="py-2 px-1.5 text-center align-middle">
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => handleRemovePaymentRow(row.id)}
                          className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Remove payment row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 text-xs font-black text-slate-900">
                  <td className="py-3 px-2 text-center">#</td>
                  <td colSpan={4} className="py-3 px-2 uppercase tracking-wider">
                    Payment Collection Totals ({readyPayments.length} ready)
                  </td>
                  <td className="py-3 px-2 text-right font-mono text-sm text-emerald-700 whitespace-nowrap">
                    ₹{formatINR(summary.totalCollectionPaid)}
                  </td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Mobile Payments Card View */}
        <div className="md:hidden p-3 space-y-3">
          {computedPayments.map((item, idx) => {
            const { row } = item;
            const oldBadge = formatBalanceBadge(item.oldBalance);
            const newBadge = formatBalanceBadge(item.newBalance);

            return (
              <div key={row.id} className="rounded-xl border border-slate-200 p-3 space-y-2.5 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-500 uppercase">Payment #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    {item.buyer && (
                      <span className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded border ${oldBadge.className}`}>
                        Bal: {oldBadge.text}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemovePaymentRow(row.id)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <SearchableBuyerSelect
                  buyers={buyers}
                  compact
                  value={row.buyerId}
                  placeholder="Search registered buyer..."
                  onChange={(selectedId) => handlePaymentRowChange(row.id, 'buyerId', selectedId)}
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payment Date</label>
                    <input
                      type="date"
                      value={row.paymentDate}
                      onChange={(e) => handlePaymentRowChange(row.id, 'paymentDate', e.target.value)}
                      className="w-full h-9 px-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mode</label>
                    <select
                      value={row.paymentMode}
                      onChange={(e) => handlePaymentRowChange(row.id, 'paymentMode', e.target.value)}
                      className="w-full h-9 px-2 text-xs font-semibold border border-slate-300 rounded-lg"
                    >
                      <option value="CASH">Cash</option>
                      <option value="GPAY">UPI / GPay</option>
                      <option value="BANK">Bank</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-1">Amount Paid (₹)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={row.amountPaid}
                      onChange={(e) => handlePaymentRowChange(row.id, 'amountPaid', e.target.value)}
                      className="w-full h-9 px-2 text-right font-mono font-bold text-xs text-emerald-700 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Remarks</label>
                    <input
                      type="text"
                      placeholder="Optional..."
                      value={row.notes}
                      onChange={(e) => handlePaymentRowChange(row.id, 'notes', e.target.value)}
                      className="w-full h-9 px-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {item.buyer && item.amountPaid > 0 && (
                  <div className="flex justify-end pt-1 border-t border-slate-100">
                    <span className={`font-mono font-bold text-[11px] px-2 py-0.5 rounded border ${newBadge.className}`}>
                      Remaining: {newBadge.text}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Payment Row Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200/80 bg-white rounded-b-2xl flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleAddPaymentRows(1, true)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Payment Row</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddPaymentRows(5, true)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add 5 Rows</span>
          </button>
        </div>
      </section>

      {/* BOTTOM SAVE ALL BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky bottom-3 z-20">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-bold text-slate-900">Ready to Save:</span>
          <span className="px-2 py-0.5 rounded-full bg-forest-50 text-forest-700 font-bold border border-forest-200">
            {readyBills.length} Bill{readyBills.length === 1 ? '' : 's'}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-bold border border-sky-200">
            {readyPayments.length} Payment{readyPayments.length === 1 ? '' : 's'}
          </span>
          {summary.totalAmountPaid > 0 && (
            <span className="font-mono font-bold text-emerald-700">
              • Total Collection: ₹{formatINR(summary.totalAmountPaid)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleOpenReview}
          disabled={!hasAnyTouchedRow || saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-50 text-white text-sm font-black shadow-xs transition-all active:scale-[0.98]"
        >
          <Eye className="w-4 h-4" />
          <span>Save All Entries ({summary.readyCount})</span>
        </button>
      </div>

      {/* REVIEW MODAL BEFORE CONFIRMING BULK SAVE */}
      {reviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setReviewOpen(false);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="sm:hidden w-12 h-1.5 bg-slate-200 rounded-full mx-auto" />

            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Review Daily Entries Before Saving
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Operational Date:{' '}
                  <span className="font-mono font-bold text-slate-900">
                    {formatDisplayDate(operationalDate)}
                  </span>{' '}
                  • Existing {existingCount} entries remain untouched.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setReviewOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {saveError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-600">
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3 text-right">Old Bal</th>
                    <th className="py-2.5 px-3 text-center">Details</th>
                    <th className="py-2.5 px-3 text-right">Bill Amt</th>
                    <th className="py-2.5 px-3 text-right">Paid Amt</th>
                    <th className="py-2.5 px-3 text-right">New Bal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {readyBills.map((item) => {
                    const newBadge = formatBalanceBadge(item.newBalance);
                    return (
                      <tr key={item.row.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-forest-50 text-forest-700 border border-forest-200">
                            {item.hasBoxes ? 'BILL' : 'PAYMENT'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 font-tamil">
                          {item.buyer.name}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          ₹{formatINR(item.oldBalance)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          {item.hasBoxes ? (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-forest-50 text-forest-800 text-[11px] font-bold border border-forest-100">
                              {item.bigBoxes > 0 ? `${item.bigBoxes} Big` : ''}
                              {item.bigBoxes > 0 && item.smallBoxes > 0 ? ' + ' : ''}
                              {item.smallBoxes > 0 ? `${item.smallBoxes} Small` : ''} @ ₹{formatINR(item.ratePerBigBox)}
                            </span>
                          ) : (
                            <span className="text-slate-500">Cash on Bill Row</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {item.todayBill > 0 ? `₹${formatINR(item.todayBill)}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                          {item.amountPaid > 0 ? `₹${formatINR(item.amountPaid)}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span className={`inline-block font-mono font-bold text-[11px] px-2 py-0.5 rounded border ${newBadge.className}`}>
                            {newBadge.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {readyPayments.map((item) => {
                    const newBadge = formatBalanceBadge(item.newBalance);
                    return (
                      <tr key={item.row.id} className="hover:bg-slate-50/70 bg-sky-50/20">
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                            PAYMENT
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 font-tamil">
                          {item.buyer.name}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          ₹{formatINR(item.oldBalance)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 text-[11px] font-bold border border-sky-100">
                            {item.paymentMode} • {formatDisplayDate(item.paymentDate)}
                          </span>
                          {item.notes && (
                            <span className="block text-[10px] text-slate-500 mt-0.5">{item.notes}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-400">—</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                          ₹{formatINR(item.amountPaid)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span className={`inline-block font-mono font-bold text-[11px] px-2 py-0.5 rounded border ${newBadge.className}`}>
                            {newBadge.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-300 font-black text-xs">
                    <td colSpan={3} className="py-3 px-3 uppercase">
                      Total ({summary.readyCount} Entries)
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-forest-700">
                      {summary.totalBigEquivalent} Big Eq
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-900">
                      ₹{formatINR(summary.totalBillAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700">
                      ₹{formatINR(summary.totalAmountPaid)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-amber-800">
                      ₹{formatINR(summary.totalNewBalance)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setReviewOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Back to Edit
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmSave}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-forest-600 hover:bg-forest-700 disabled:opacity-50 text-white text-sm font-black shadow-xs transition-all active:scale-[0.98]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{saving ? 'Saving All Entries...' : `Confirm & Save All (${summary.readyCount})`}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuickDailyEntry;
