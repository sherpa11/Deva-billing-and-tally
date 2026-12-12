import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import api from '../api/api';
import { useSettings } from '../context/SettingsContext';
import { downloadBillImage } from '../utils/billImageDownload';
import {
  BarChart3,
  Calendar,
  Printer,
  Search,
  Filter,
  ArrowUpDown,
  Share2,
  ChevronDown,
  ImageDown,
  MessageCircle,
  Copy,
  Check,
  Loader2
} from 'lucide-react';

const getTodayIST = () => {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const formatDDMMYYYY = (dateStr) => {
  if (!dateStr) return '—';
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  const parts = d.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' });
  return parts;
};

const formatINR = (val) => {
  const num = Number(val) || 0;
  return num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
};

const formatBoxes = (val) => {
  const rounded = Math.round(((Number(val) || 0) + Number.EPSILON) * 10) / 10;
  return `${rounded} Big`;
};

const Reports = ({ isActive = true }) => {
  const { settings } = useSettings();

  // Filter states: default 'ALL' matching reference screen with blank From/To
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'MONTH' | 'TODAY' | 'CUSTOM'
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Data states
  const [dailyReport, setDailyReport] = useState([]);
  const [agingData, setAgingData] = useState(null);
  const [loadingDaily, setLoadingDaily] = useState(true);
  const [loadingBuyers, setLoadingBuyers] = useState(true);

  // Customer register controls
  const [searchQuery, setSearchQuery] = useState('');
  const [dueFilter, setDueFilter] = useState('ALL'); // 'ALL' | 'DUE'
  const [sortOrder, setSortOrder] = useState('NAME_ASC'); // 'NAME_ASC' | 'NAME_DESC'

  // Individual Print & Share state for Customer Balance Aging / Outstanding Register
  const [printTarget, setPrintTarget] = useState('ALL'); // 'ALL' | 'REGISTER'
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [isExportingRegister, setIsExportingRegister] = useState(false);
  const [registerStatusMsg, setRegisterStatusMsg] = useState('');
  const shareMenuRef = useRef(null);
  const registerExportRef = useRef(null);

  const fetchDailyReport = useCallback(async (mode = filterMode, start = fromDate, end = toDate) => {
    setLoadingDaily(true);
    try {
      let url = '/reports/daily?all=true';
      if (mode !== 'ALL' && (start || end)) {
        const params = new URLSearchParams();
        params.set('all', 'false');
        if (start && end && start > end) {
          params.set('startDate', end);
          params.set('endDate', start);
        } else {
          if (start) params.set('startDate', start);
          if (end) params.set('endDate', end);
        }
        url = `/reports/daily?${params.toString()}`;
      }
      const res = await api.get(url);
      if (res.data.success) {
        setDailyReport(res.data.report || []);
      }
    } catch (err) {
      console.error('Failed to fetch daily business report:', err);
    } finally {
      setLoadingDaily(false);
    }
  }, [filterMode, fromDate, toDate]);

  const fetchAgingReport = useCallback(async () => {
    setLoadingBuyers(true);
    try {
      const res = await api.get('/reports/aging');
      if (res.data.success) {
        setAgingData(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch buyer outstanding register:', err);
    } finally {
      setLoadingBuyers(false);
    }
  }, []);

  // Fetch when Reports tab is active or filter changes
  useEffect(() => {
    if (!isActive) return;
    fetchDailyReport(filterMode, fromDate, toDate);
  }, [isActive, filterMode, fromDate, toDate, fetchDailyReport]);

  useEffect(() => {
    if (!isActive) return;
    fetchAgingReport();
  }, [isActive, fetchAgingReport]);

  // Preset handlers
  const handleSelectAllTime = () => {
    setFilterMode('ALL');
    setFromDate('');
    setToDate('');
  };

  const handleSelectThisMonth = () => {
    const today = getTodayIST();
    const monthStart = `${today.slice(0, 8)}01`;
    setFilterMode('MONTH');
    setFromDate(monthStart);
    setToDate(today);
  };

  const handleSelectToday = () => {
    const today = getTodayIST();
    setFilterMode('TODAY');
    setFromDate(today);
    setToDate(today);
  };

  const handleFromDateChange = (val) => {
    setFromDate(val);
    if (!val && !toDate) {
      setFilterMode('ALL');
    } else {
      setFilterMode('CUSTOM');
    }
  };

  const handleToDateChange = (val) => {
    setToDate(val);
    if (!fromDate && !val) {
      setFilterMode('ALL');
    } else {
      setFilterMode('CUSTOM');
    }
  };

  // Buyer Register calculations from complete dataset
  const allBuyers = agingData?.buyers || [];
  const totalBuyersCount = agingData?.summary?.totalBuyers ?? allBuyers.length;
  const dueBuyersCount = useMemo(() => {
    if (agingData?.summary?.dueBuyersCount !== undefined) {
      return agingData.summary.dueBuyersCount;
    }
    return allBuyers.filter((b) => (Number(b.balance) || 0) > 0).length;
  }, [agingData, allBuyers]);

  const grandTotalOutstanding = useMemo(() => {
    if (agingData?.summary?.totalOutstanding !== undefined) {
      return agingData.summary.totalOutstanding;
    }
    return allBuyers.reduce((sum, b) => {
      const bal = Number(b.balance) || 0;
      return bal > 0 ? sum + bal : sum;
    }, 0);
  }, [agingData, allBuyers]);

  // Visible rows after search, due filter, and alphabetical sorting
  const visibleBuyers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = allBuyers.filter((b) => {
      const bal = Number(b.balance) || 0;
      if (dueFilter === 'DUE' && bal <= 0) return false;
      if (q) {
        const nameMatch = (b.name || '').toLowerCase().includes(q);
        const codeMatch = (b.code || '').toLowerCase().includes(q);
        if (!nameMatch && !codeMatch) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const cmp = (a.name || '').localeCompare(b.name || '', 'en', { sensitivity: 'base' });
      return sortOrder === 'NAME_ASC' ? cmp : -cmp;
    });
  }, [allBuyers, dueFilter, searchQuery, sortOrder]);

  // Human-readable date range label for Print Report
  const selectedRangeLabel = useMemo(() => {
    if (filterMode === 'ALL' || (!fromDate && !toDate)) {
      return 'All Time';
    }
    if (filterMode === 'TODAY') {
      return `Today (${formatDDMMYYYY(fromDate)})`;
    }
    if (fromDate && toDate) {
      return `${formatDDMMYYYY(fromDate)} to ${formatDDMMYYYY(toDate)}`;
    }
    if (fromDate) return `From ${formatDDMMYYYY(fromDate)}`;
    return `Up to ${formatDDMMYYYY(toDate)}`;
  }, [filterMode, fromDate, toDate]);

  const handlePrintReport = () => {
    flushSync(() => setPrintTarget('ALL'));
    window.print();
  };

  const handlePrintRegister = () => {
    setShareMenuOpen(false);
    flushSync(() => setPrintTarget('REGISTER'));
    window.print();
  };

  // Reset print target after printing completes so Ctrl+P defaults to full report
  useEffect(() => {
    const handleAfterPrint = () => setPrintTarget('ALL');
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  // Close Share dropdown on outside click
  useEffect(() => {
    if (!shareMenuOpen) return;
    const handleClickOutside = (e) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target)) {
        setShareMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [shareMenuOpen]);

  const registerFilterSummary = useMemo(() => {
    const scopeLabel = dueFilter === 'DUE'
      ? `Only With Due (${dueBuyersCount})`
      : `All Buyers (${totalBuyersCount})`;
    const searchLabel = searchQuery.trim() ? ` · Search: "${searchQuery.trim()}"` : '';
    return `${scopeLabel}${searchLabel}`;
  }, [dueFilter, dueBuyersCount, totalBuyersCount, searchQuery]);

  const buildRegisterShareText = useCallback((maxChars = null) => {
    const storeName = settings?.storeName || 'தேவா & கோ';
    const todayStr = formatDDMMYYYY(getTodayIST());
    const headerLines = [
      `*${storeName}*`,
      `Customer Balance Aging / Outstanding Register`,
      `Date: ${todayStr} | Filter: ${registerFilterSummary}`,
      `--------------------------------`
    ];
    const footerLines = [
      `--------------------------------`,
      `GRAND TOTAL (${totalBuyersCount} Buyers): *₹${formatINR(grandTotalOutstanding)} Due*`
    ];

    const bodyLines = [];
    let truncatedCount = 0;

    for (let i = 0; i < visibleBuyers.length; i++) {
      const b = visibleBuyers[i];
      const bal = Number(b.balance) || 0;
      const balLabel = bal > 0
        ? `₹${formatINR(bal)} Due`
        : bal < 0
        ? `₹${formatINR(Math.abs(bal))} Adv`
        : `₹0 (Settled)`;
      const line = `${i + 1}. ${b.name} — ${balLabel}`;

      if (maxChars) {
        const candidateLength = [...headerLines, ...bodyLines, line, ...footerLines, '... +999 more buyers'].join('\n').length;
        if (candidateLength > maxChars) {
          truncatedCount = visibleBuyers.length - i;
          break;
        }
      }
      bodyLines.push(line);
    }

    if (truncatedCount > 0) {
      bodyLines.push(`... and ${truncatedCount} more buyers (download PNG or Print for full list)`);
    }

    return [...headerLines, ...bodyLines, ...footerLines].join('\n');
  }, [settings, registerFilterSummary, visibleBuyers, totalBuyersCount, grandTotalOutstanding]);

  const showTempStatus = (msg) => {
    setRegisterStatusMsg(msg);
    if (msg) {
      setTimeout(() => setRegisterStatusMsg(''), 4000);
    }
  };

  const handleShareRegisterImage = async () => {
    setShareMenuOpen(false);
    flushSync(() => setIsExportingRegister(true));

    try {
      if (!registerExportRef.current) {
        showTempStatus('Unable to prepare register image');
        return;
      }

      const todayFile = getTodayIST();
      const suffix = dueFilter === 'DUE' ? 'Only_Due' : 'All_Buyers';
      const filename = `Deva_Customer_Outstanding_Register_${suffix}_${todayFile}.png`;

      await downloadBillImage(registerExportRef.current, {
        filename,
        targetWidthPx: 794,
        targetHeightPx: null,
        pixelRatio: 2,
        shareTitle: `Customer Outstanding Register - ${settings?.storeName || 'தேவா & கோ'}`,
        shareText: `Customer Balance Aging / Outstanding Register (${formatDDMMYYYY(todayFile)}) • Total Due: ₹${formatINR(grandTotalOutstanding)}`,
        onStatusChange: (msg) => {
          if (msg) showTempStatus(msg.replace('Bill image', 'Register image'));
        }
      });
    } finally {
      setIsExportingRegister(false);
    }
  };

  const handleShareRegisterWhatsApp = async () => {
    setShareMenuOpen(false);
    const fullText = buildRegisterShareText(null);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Customer Outstanding Register - ${settings?.storeName || 'தேவா & கோ'}`,
          text: fullText
        });
        showTempStatus('Shared register summary!');
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    const whatsappSafeText = buildRegisterShareText(3500);
    const url = `https://wa.me/?text=${encodeURIComponent(whatsappSafeText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    showTempStatus('Opened WhatsApp share!');
  };

  const handleCopyRegisterText = async () => {
    setShareMenuOpen(false);
    const text = buildRegisterShareText(null);
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showTempStatus('Copied register text!');
      } else {
        showTempStatus('Clipboard unavailable');
      }
    } catch {
      showTempStatus('Failed to copy text');
    }
  };

  return (
    <div className="reports-page-root space-y-5 pb-8">
      {/* Scoped A4 Print CSS active only while Reports tab is active */}
      {isActive && (
        <style>{`
          @media print {
            @page {
              size: A4 portrait;
              margin: 12mm;
            }
            html, body {
              background: #ffffff !important;
              color: #0f172a !important;
              font-size: 11px !important;
            }
            .reports-page-root {
              padding-bottom: 0 !important;
            }
            .reports-print-card {
              border: 1px solid #cbd5e1 !important;
              box-shadow: none !important;
              border-radius: 6px !important;
            }
            .reports-print-table {
              width: 100% !important;
              border-collapse: collapse !important;
            }
            .reports-print-table thead {
              display: table-header-group !important;
            }
            .reports-print-table th,
            .reports-print-table td {
              border-bottom: 1px solid #e2e8f0 !important;
              padding: 6px 10px !important;
            }
            .reports-print-table tr {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
          }
        `}</style>
      )}

      {/* Print-Only Formal Statement Header */}
      <div className="print-only border-b-2 border-slate-800 pb-3 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 font-tamil">
              {settings?.storeName || 'தேவா & கோ'}
            </h1>
            {settings?.tagline && (
              <p className="text-xs font-semibold text-slate-700 font-tamil">{settings.tagline}</p>
            )}
            {settings?.address && (
              <p className="text-[11px] text-slate-600 font-tamil">{settings.address}</p>
            )}
          </div>
          <div className="text-right">
            <div className="text-sm font-extrabold text-slate-900">
              {printTarget === 'REGISTER'
                ? 'Customer Balance Aging / Outstanding Register'
                : 'Business Reports & Statements'}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              {printTarget === 'REGISTER' ? (
                <>
                  Filter: <span className="font-semibold text-slate-900">{registerFilterSummary}</span>
                </>
              ) : (
                <>
                  Period: <span className="font-semibold text-slate-900">{selectedRangeLabel}</span>
                </>
              )}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Generated: {formatDDMMYYYY(getTodayIST())}
            </div>
          </div>
        </div>
      </div>

      {/* 1. Reports Page Header */}
      <div className="no-print bg-white rounded-xl border border-slate-200/90 px-5 py-4 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-lg sm:text-[19px] font-extrabold text-[#0F172A] tracking-tight leading-snug">
              Business Reports &amp; Statements
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily &amp; Date-range sales, purchases, and market dues
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrintReport}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0 active:scale-[0.98]"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Report</span>
        </button>
      </div>

      {/* 2. Date Filters Card */}
      <div className="no-print bg-white rounded-xl border border-slate-200/90 px-4 py-3 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <label htmlFor="report-from-date" className="text-slate-600 font-medium">
            From:
          </label>
          <input
            id="report-from-date"
            type="date"
            value={fromDate}
            onChange={(e) => handleFromDateChange(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500"
          />
          <label htmlFor="report-to-date" className="text-slate-600 font-medium ml-0.5">
            To:
          </label>
          <input
            id="report-to-date"
            type="date"
            value={toDate}
            onChange={(e) => handleToDateChange(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleSelectAllTime}
            className={`px-3 py-1.5 rounded-lg text-xs transition-colors border ${
              filterMode === 'ALL'
                ? 'bg-sky-50 border-sky-200 text-sky-700 font-semibold'
                : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100 font-medium'
            }`}
          >
            All Time
          </button>
          <button
            type="button"
            onClick={handleSelectThisMonth}
            className={`px-3 py-1.5 rounded-lg text-xs transition-colors border ${
              filterMode === 'MONTH'
                ? 'bg-sky-50 border-sky-200 text-sky-700 font-semibold'
                : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100 font-medium'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={handleSelectToday}
            className={`px-3 py-1.5 rounded-lg text-xs transition-colors border ${
              filterMode === 'TODAY'
                ? 'bg-sky-50 border-sky-200 text-sky-700 font-semibold'
                : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100 font-medium'
            }`}
          >
            Today
          </button>
        </div>
      </div>

      {/* 3. Daily Business Summary */}
      <section className={`space-y-2.5 ${printTarget === 'REGISTER' ? 'no-print' : ''}`}>
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[13px] font-extrabold uppercase tracking-wide text-[#0F172A]">
            DAILY BUSINESS SUMMARY
          </h2>
          {loadingDaily && (
            <span className="no-print text-[11px] font-medium text-slate-500">Loading...</span>
          )}
        </div>

        <div className="reports-print-card bg-white rounded-xl border border-slate-200/90 shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="reports-print-table w-full border-collapse text-xs min-w-[680px]">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-slate-200 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5 text-left">DATE</th>
                  <th className="py-3 px-4 text-center">BOXES BOUGHT</th>
                  <th className="py-3 px-5 text-right">PURCHASE AMOUNT</th>
                  <th className="py-3 px-4 text-center">BOXES SOLD</th>
                  <th className="py-3 px-5 text-right">SALES AMOUNT</th>
                  <th className="py-3 px-5 text-right">AMOUNT RECEIVED</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingDaily && dailyReport.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      Loading daily business summary...
                    </td>
                  </tr>
                ) : dailyReport.length > 0 ? (
                  dailyReport.map((row) => (
                    <tr key={row.date} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatDDMMYYYY(row.date)}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600 font-medium tabular-nums whitespace-nowrap">
                        {formatBoxes(row.inwardBigEqv)}
                      </td>
                      <td className="py-3 px-5 text-right font-bold text-[#15803D] tabular-nums whitespace-nowrap">
                        ₹{formatINR(row.purchaseValue)}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600 font-medium tabular-nums whitespace-nowrap">
                        {formatBoxes(row.salesBigEqv)}
                      </td>
                      <td className="py-3 px-5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                        ₹{formatINR(row.salesValue)}
                      </td>
                      <td className="py-3 px-5 text-right font-bold text-[#2563EB] tabular-nums whitespace-nowrap">
                        ₹{formatINR(row.collections)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No transactions found for the selected date range.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. Customer Balance Aging / Outstanding Register */}
      <section className="space-y-3 pt-1">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-0.5">
          <div>
            <h2 className="text-[13px] sm:text-sm font-extrabold uppercase tracking-wide text-[#0F172A]">
              CUSTOMER BALANCE AGING / OUTSTANDING REGISTER
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              List of customer outstanding dues, tallies, and balances
            </p>
          </div>

          {/* Search, Filter, Sort & Individual Print/Share Controls */}
          <div className="no-print flex flex-wrap items-center gap-2">
            {registerStatusMsg && (
              <span className="text-[11px] font-bold text-forest-700 bg-forest-50 border border-forest-200 px-2.5 py-1 rounded-lg">
                {registerStatusMsg}
              </span>
            )}

            <div className="relative flex-1 sm:flex-none sm:w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search buyer name..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs"
              />
            </div>

            <div className="inline-flex items-center bg-slate-100/80 p-0.5 rounded-lg border border-slate-200/90">
              <button
                type="button"
                onClick={() => setDueFilter('ALL')}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors whitespace-nowrap ${
                  dueFilter === 'ALL'
                    ? 'bg-white text-[#0F172A] font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                All ({totalBuyersCount})
              </button>
              <button
                type="button"
                onClick={() => setDueFilter('DUE')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-colors whitespace-nowrap ${
                  dueFilter === 'DUE'
                    ? 'bg-white text-[#0F172A] font-bold shadow-2xs'
                    : 'text-slate-700 hover:text-slate-900 font-semibold'
                }`}
              >
                <Filter className="w-3 h-3 text-rose-500 shrink-0" />
                <span>Only With Due ({dueBuyersCount})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'NAME_ASC' ? 'NAME_DESC' : 'NAME_ASC'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors whitespace-nowrap"
              title="Toggle alphabetical sort"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              <span>{sortOrder === 'NAME_ASC' ? 'Name A-Z' : 'Name Z-A'}</span>
            </button>

            {/* Individual Print for Customer Balance Aging / Outstanding Register */}
            <button
              type="button"
              onClick={handlePrintRegister}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors whitespace-nowrap active:scale-[0.98]"
              title="Print Customer Balance Aging / Outstanding Register only"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            {/* Individual Share Menu for Customer Balance Aging / Outstanding Register */}
            <div className="relative" ref={shareMenuRef}>
              <button
                type="button"
                onClick={() => setShareMenuOpen((prev) => !prev)}
                disabled={isExportingRegister}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors whitespace-nowrap active:scale-[0.98]"
                title="Share Customer Balance Aging / Outstanding Register"
              >
                {isExportingRegister ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
                <span>Share</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${shareMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {shareMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40">
                  <button
                    type="button"
                    onClick={handleShareRegisterImage}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                  >
                    <ImageDown className="w-4 h-4 text-forest-600 shrink-0" />
                    <div>
                      <div className="font-bold">Share / Save Image (PNG)</div>
                      <div className="text-[10px] text-slate-500 font-normal">Clean A4-width register image</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareRegisterWhatsApp}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-bold">Share on WhatsApp</div>
                      <div className="text-[10px] text-slate-500 font-normal">Send formatted due balances list</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyRegisterText}
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
                  >
                    {registerStatusMsg.includes('Copied') ? (
                      <Check className="w-4 h-4 text-forest-600 shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <div>
                      <div className="font-bold">Copy Summary Text</div>
                      <div className="text-[10px] text-slate-500 font-normal">Copy visible balances &amp; total</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. Customer Outstanding Table + 6. Grand Total Footer */}
        <div className="reports-print-card bg-white rounded-xl border border-slate-200/90 shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="reports-print-table w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-slate-200 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5 text-left">BUYER NAME</th>
                  <th className="py-3 px-5 text-right">CURRENT LEDGER BALANCE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingBuyers && allBuyers.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="py-8 text-center text-slate-500">
                      Loading customer ledger balances...
                    </td>
                  </tr>
                ) : visibleBuyers.length > 0 ? (
                  visibleBuyers.map((buyer) => {
                    const bal = Number(buyer.balance) || 0;
                    return (
                      <tr key={buyer.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-5 font-bold text-[#0F172A] font-tamil">
                          {buyer.name}
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          {bal > 0 ? (
                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] tabular-nums">
                              ₹{formatINR(bal)} Due
                            </span>
                          ) : bal < 0 ? (
                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] tabular-nums">
                              ₹{formatINR(Math.abs(bal))} Adv
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold bg-[#F8FAFC] text-slate-500 border border-slate-200 tabular-nums">
                              ₹0 (Settled)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={2} className="py-8 text-center text-slate-500">
                      No matching buyers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* 6. Grand Total Highlighted Footer (Always calculated from complete dataset) */}
          <div className="bg-[#F8FAFC] border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#0F172A]">
                GRAND TOTAL / TOTAL CURRENT BALANCE
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-slate-600 border border-slate-200 shadow-2xs">
                {totalBuyersCount} Buyers
              </span>
            </div>

            <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-extrabold bg-[#FFFBEB] text-[#B45309] border border-[#FCD34D] shadow-2xs tabular-nums">
              ₹{formatINR(grandTotalOutstanding)} Due
            </span>
          </div>
        </div>
      </section>

      {/* Off-Screen Clean PNG Export Container for Customer Register Only */}
      {isExportingRegister && (
        <div
          style={{
            position: 'fixed',
            left: '-99999px',
            top: 0,
            width: '794px',
            backgroundColor: '#ffffff',
            zIndex: -9999
          }}
        >
          <div
            ref={registerExportRef}
            style={{
              width: '794px',
              padding: '24px',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              boxSizing: 'border-box',
              fontFamily: 'Inter, "Noto Sans Tamil", system-ui, sans-serif'
            }}
          >
            <div style={{ borderBottom: '2px solid #0f172a', paddingBottom: '12px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>
                  {settings?.storeName || 'தேவா & கோ'}
                </div>
                {settings?.tagline && (
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#475569', marginTop: '2px' }}>
                    {settings.tagline}
                  </div>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>
                  Customer Balance Aging / Outstanding Register
                </div>
                <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>
                  Filter: <strong>{registerFilterSummary}</strong> • Date: <strong>{formatDDMMYYYY(getTodayIST())}</strong>
                </div>
              </div>
            </div>

            <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#FAFBFD', borderBottom: '1px solid #cbd5e1', fontSize: '10.5px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'left' }}>BUYER NAME</th>
                    <th style={{ padding: '10px 16px', textAlign: 'right' }}>CURRENT LEDGER BALANCE</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleBuyers.map((buyer) => {
                    const bal = Number(buyer.balance) || 0;
                    return (
                      <tr key={buyer.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '9px 16px', fontWeight: 700, color: '#0f172a' }}>{buyer.name}</td>
                        <td style={{ padding: '9px 16px', textAlign: 'right' }}>
                          {bal > 0 ? (
                            <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, backgroundColor: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' }}>
                              ₹{formatINR(bal)} Due
                            </span>
                          ) : bal < 0 ? (
                            <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, backgroundColor: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                              ₹{formatINR(Math.abs(bal))} Adv
                            </span>
                          ) : (
                            <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, backgroundColor: '#F8FAFC', color: '#64748b', border: '1px solid #e2e8f0' }}>
                              ₹0 (Settled)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div style={{ backgroundColor: '#F8FAFC', borderTop: '1px solid #cbd5e1', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>
                    GRAND TOTAL / TOTAL CURRENT BALANCE
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 600, backgroundColor: '#ffffff', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '999px', padding: '2px 8px' }}>
                    {totalBuyersCount} Buyers
                  </span>
                </div>
                <span style={{ fontSize: '12px', fontWeight: 800, backgroundColor: '#FFFBEB', color: '#B45309', border: '1px solid #FCD34D', borderRadius: '999px', padding: '4px 12px' }}>
                  ₹{formatINR(grandTotalOutstanding)} Due
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
