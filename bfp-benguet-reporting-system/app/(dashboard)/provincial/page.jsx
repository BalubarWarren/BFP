'use client';

import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { formatDate, isAuthError } from '../../../lib/utils';
import SessionExpiredBanner from '../../../components/common/SessionExpiredBanner';
import { Home, CalendarDays, CalendarRange, Flame, HeartPulse, FileBarChart, LifeBuoy, Loader2 } from 'lucide-react';
import { downloadFireIncidentSummaryReport } from '../../../lib/summary-report';
import PageHeader from '../../../components/common/PageHeader';
import StatCard from '../../../components/common/StatCard';
import MunicipalityDetailModal from '../../../components/dashboard/MunicipalityDetailModal';
import { useEscapeKey } from '../../../hooks/useEscapeKey';
import SectionMenu from '../../../components/dashboard/provincial/SectionMenu';
import BenguetFireMap, { rankByTotal } from '../../../components/dashboard/provincial/BenguetFireMap';
import BoardPeriodControls from '../../../components/dashboard/provincial/BoardPeriodControls';
import CategoryTiles from '../../../components/dashboard/provincial/CategoryTiles';
import MonitoringBoardTable from '../../../components/dashboard/provincial/MonitoringBoardTable';
import CategoryDrilldownModal from '../../../components/dashboard/provincial/CategoryDrilldownModal';
import IncidentComparison from '../../../components/dashboard/provincial/IncidentComparison';

const ANALYTICS_REFRESH_MS = 5 * 60 * 1000;

// One automatic retry for failures that are likely transient (network error, timeout, 5xx) —
// never for 4xx, which won't change on a retry.
const getWithRetry = async (url, headers) => {
  try {
    return await axios.get(url, { headers });
  } catch (err) {
    const status = err.response?.status;
    if (status && status < 500) throw err;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return axios.get(url, { headers });
  }
};

export default function ProvincialDashboard() {
  const [monitoringBoard, setMonitoringBoard] = useState([]);
  const [totals, setTotals] = useState({});
  const [kpis, setKpis] = useState({});
  const [charts, setCharts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const pollRef = useRef(null);
  const [asOf, setAsOf] = useState(new Date());
  const [trendMode, setTrendMode] = useState('years');
  const [selectedTrendYears, setSelectedTrendYears] = useState([]);
  const [selectedTrendYear, setSelectedTrendYear] = useState(new Date().getFullYear());
  const [selectedTrendMonths, setSelectedTrendMonths] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

  // ── Merged Fire Incident Monitoring Board state (This Month / By Month / By Year) ──
  const _now = new Date();
  const [boardTab, setBoardTab] = useState('current');
  const [histMonthNum, setHistMonthNum] = useState(_now.getMonth() === 0 ? 12 : _now.getMonth());
  const [histMonthYear, setHistMonthYear] = useState(_now.getMonth() === 0 ? _now.getFullYear() - 1 : _now.getFullYear());
  const [histYearNum, setHistYearNum] = useState(_now.getFullYear() - 1);
  // Semi-Annual: 1 = January–June, 2 = July–December. Defaults to the latest finished half.
  const [histHalf, setHistHalf] = useState(_now.getMonth() >= 6 ? 1 : 2);
  const [histHalfYear, setHistHalfYear] = useState(_now.getMonth() >= 6 ? _now.getFullYear() : _now.getFullYear() - 1);
  const [histData, setHistData] = useState(null);
  const [histTotals, setHistTotals] = useState({});
  const [histLabel, setHistLabel] = useState('');
  const [histLoading, setHistLoading] = useState(false);
  // Fire Incident Summary Report download in progress (declared with the other hooks: the page
  // returns early while loading, so no hook may come after that).
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Clicking a category tile opens a drill-down modal: a per-municipality breakdown for just
  // that category, plus the individually filed Spot Investigation reports behind it (only reports
  // that have actually reached the provincial level — Provincial Chief IIS/Marshal/Chief
  // Investigator IIS — count here; ones still sitting with a municipal reviewer don't yet). The
  // daily tally counts that make up part of each total have no per-incident record — see the
  // reconciliation note rendered in the modal — so the report list will usually be shorter than
  // the tile's own number, and that's expected rather than a bug.
  const [reportsByCategory, setReportsByCategory] = useState({});
  const [histReportsByCategory, setHistReportsByCategory] = useState({});
  const [categoryModal, setCategoryModal] = useState(null); // { field, label } | null
  // A filed report from the classification popup, opened in full on top of it.
  const [categoryViewReport, setCategoryViewReport] = useState(null);
  useEscapeKey(() => setCategoryModal(null), !!categoryModal);

  // Clicking a municipality (Monitoring Board row or map) opens its detail modal. The map always
  // shows the current month; the board shows whichever tab is active.
  const [municipalityModal, setMunicipalityModal] = useState(null); // { code, source: 'board' | 'map' } | null

  // Sub-category breakdown view: only sub-categories with an actual reported count are shown.
  const [showSubCategories, setShowSubCategories] = useState(false);
  const [subCategoryTotals, setSubCategoryTotals] = useState({});
  const [histSubCategoryTotals, setHistSubCategoryTotals] = useState({});


  const getCategoryDrilldown = (field) => {
    const rows = boardTab === 'current' ? monitoringBoard : (histData || []);
    const totalsSource = boardTab === 'current' ? totals : histTotals;
    const byCategory = boardTab === 'current' ? reportsByCategory : histReportsByCategory;

    const municipalityRows = rows
      .map((row) => ({ municipality: row.municipality, count: row[field] || 0 }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count);

    const reports = field === 'total'
      ? ['residential', 'nonResidential', 'nonStructural', 'transport']
          .flatMap((f) => byCategory[f] || [])
          .sort((a, b) => new Date(b.reportDate) - new Date(a.reportDate))
      : (byCategory[field] || []);

    const total = totalsSource[field] || 0;
    const individualCount = reports.length;
    const tallyCount = Math.max(total - individualCount, 0);

    return { municipalityRows, reports, total, individualCount, tallyCount };
  };

  useEffect(() => {
    void fetchDashboardData();

    // Skip the tick while this tab isn't visible — the `focus` listener below already
    // re-fetches once the user comes back, so a background tab doesn't keep hitting the DB.
    pollRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') void fetchDashboardData({ silent: true });
    }, 15000);
    const onFocus = () => fetchDashboardData({ silent: true });
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Auto-fetch By Month / By Year data whenever that tab or its selectors change
  useEffect(() => {
    if (boardTab === 'current') return;
    void fetchHistoricalData();
  }, [boardTab, histMonthNum, histMonthYear, histYearNum, histHalf, histHalfYear]);

  useEffect(() => {
    const availableYears = charts.comparison?.availableYears || [];
    if (!availableYears.length) return;

    setSelectedTrendYears((current) => {
      const validSelection = current.filter((year) => availableYears.includes(year));
      return validSelection.length ? validSelection : availableYears.slice(-3);
    });

    setSelectedTrendYear((current) =>
      availableYears.includes(current) ? current : availableYears[availableYears.length - 1]
    );
  }, [charts.comparison?.availableYears?.join(',')]);

  // The monitoring board is the live part (polled every 15s); the analytics charts are heavy
  // (a dozen queries) and change slowly, so they're only re-fetched every few minutes.
  const lastAnalyticsAtRef = useRef(0);

  const fetchDashboardData = async ({ silent } = {}) => {
    if (!silent) setLoading(true);
    const token = sessionStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    const needsAnalytics = !silent || Date.now() - lastAnalyticsAtRef.current > ANALYTICS_REFRESH_MS;

    // Each part loads (and fails) on its own — one slow or failed request no longer blanks the
    // whole dashboard — and a failure is retried once, since the usual cause is a transient cold
    // start or a momentarily busy database rather than a real error.
    const [boardResult, analyticsResult] = await Promise.allSettled([
      getWithRetry('/api/dashboard/monitoring-board', headers),
      needsAnalytics ? getWithRetry('/api/dashboard/analytics', headers) : Promise.resolve(null),
    ]);

    const failures = [boardResult, analyticsResult].filter((result) => result.status === 'rejected');
    if (failures.some((result) => isAuthError(result.reason))) {
      clearInterval(pollRef.current);
      setSessionExpired(true);
      if (!silent) setLoading(false);
      return;
    }

    if (boardResult.status === 'fulfilled') {
      const { data } = boardResult.value;
      setMonitoringBoard(data.monitoringBoard);
      setTotals(data.totals);
      setReportsByCategory(data.reportsByCategory || {});
      setSubCategoryTotals(data.subCategoryTotals || {});
      setAsOf(data.asOf);
    }
    if (analyticsResult.status === 'fulfilled' && analyticsResult.value) {
      const { data } = analyticsResult.value;
      setKpis(data.kpis);
      setCharts(data.charts || {});
      lastAnalyticsAtRef.current = Date.now();
    }

    if (failures.length) {
      failures.forEach((result) => console.error('Error fetching dashboard:', result.reason));
      // A background refresh that fails keeps showing the last good data without an alarm; only
      // a load the user is waiting on reports the failure.
      if (!silent) {
        setError(
          boardResult.status === 'rejected' && analyticsResult.status === 'rejected'
            ? 'Could not load the dashboard. It will keep retrying automatically.'
            : boardResult.status === 'rejected'
              ? 'Could not load the monitoring board. It will keep retrying automatically.'
              : 'Could not load the charts. They will keep retrying automatically.'
        );
      }
    } else {
      // Clear a previous failure message once a later refresh succeeds.
      setError('');
    }

    if (!silent) setLoading(false);
  };

  const fetchHistoricalData = async () => {
    try {
      setHistLoading(true);
      const token = sessionStorage.getItem('token');
      let startDate, endDate, label;

      if (boardTab === 'monthly') {
        const yr = Number(histMonthYear);
        const mo = Number(histMonthNum);
        const lastDay = new Date(yr, mo, 0).getDate();
        startDate = `${yr}-${String(mo).padStart(2, '0')}-01`;
        endDate   = `${yr}-${String(mo).padStart(2, '0')}-${lastDay}`;
        label = new Date(yr, mo - 1, 1).toLocaleString('default', { month: 'long' }) + ' ' + yr;
      } else if (boardTab === 'semiannual') {
        const yr = Number(histHalfYear);
        startDate = histHalf === 1 ? `${yr}-01-01` : `${yr}-07-01`;
        endDate = histHalf === 1 ? `${yr}-06-30` : `${yr}-12-31`;
        label = `${histHalf === 1 ? '1st Half (January–June)' : '2nd Half (July–December)'} ${yr}`;
      } else {
        const yr = Number(histYearNum);
        startDate = `${yr}-01-01`;
        endDate   = `${yr}-12-31`;
        label = `Year ${yr}`;
      }

      const params = new URLSearchParams({ startDate, endDate });
      const resp = await getWithRetry(`/api/dashboard/monitoring-board?${params}`, {
        Authorization: `Bearer ${token}`,
      });
      setHistData(resp.data.monitoringBoard);
      setHistTotals(resp.data.totals);
      setHistReportsByCategory(resp.data.reportsByCategory || {});
      setHistSubCategoryTotals(resp.data.subCategoryTotals || {});
      setHistLabel(label);
    } catch (err) {
      console.error('Historical data error:', err);
    } finally {
      setHistLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-bfp-red"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const handlePrint = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map((link) => `<link rel="stylesheet" href="${link.href}">`)
      .join('');
    // The print window inherits this page's CSP, which blocks a <style> tag without the nonce, so
    // buttons are removed from a copy and the body padding is a style attribute instead.
    const section = el.cloneNode(true);
    section.querySelectorAll('button').forEach((button) => button.remove());
    const printWin = window.open('', '_blank');
    printWin.document.write(`<!DOCTYPE html><html><head><title>FireTrack — Benguet Dashboard</title>${stylesheets}</head><body style="padding:32px;font-family:sans-serif">${section.outerHTML}</body></html>`);
    printWin.document.close();
    printWin.onload = () => { printWin.focus(); printWin.print(); };
  };

  // jsPDF + autotable are only ever needed here, on an explicit "Export PDF" click — loading them
  // dynamically instead of at module top-level keeps them out of every provincial-dashboard
  // visitor's initial JS payload, most of whom never export anything.
  // Builds and downloads a one-table PDF. The PDF library loads on first use; if that fails
  // (e.g. the connection dropped) the page says so instead of silently doing nothing.
  const downloadPdf = async (filename, title, header, rows) => {
    let jsPDF;
    let autoTable;
    try {
      [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    } catch (err) {
      console.error('Could not load the PDF library:', err);
      setError('Could not create the PDF. Check your connection and try again.');
      return;
    }
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('FireTrack — BFP Benguet Fire Incident Report', 14, 16);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(title, 14, 23);
    autoTable(doc, {
      startY: 28,
      head: [header],
      body: rows,
      headStyles: { fillColor: [26, 60, 110] },
      styles: { fontSize: 9 },
    });
    doc.save(filename);
  };

  const exportBoardPdf = (rows, rowTotals, periodLabel) => {
    const header = ['Municipality', 'Residential', 'Non-Residential', 'Non-Structural', 'Transport', 'Total'];
    const body = [
      ...rows.map((row) => [row.municipality, row.residential, row.nonResidential, row.nonStructural, row.transport, row.total]),
      ['TOTAL', rowTotals.residential || 0, rowTotals.nonResidential || 0, rowTotals.nonStructural || 0, rowTotals.transport || 0, rowTotals.total || 0],
    ];
    void downloadPdf(
      `bfp-benguet-monitoring-board-${periodLabel.replace(/\s+/g, '-').toLowerCase()}.pdf`,
      `Fire Incident Monitoring Board - ${periodLabel}`,
      header,
      body
    );
  };

  const handleExportMonitoringBoard = () => {
    const rows = boardTab === 'current' ? monitoringBoard : (histData || []);
    const rowTotals = boardTab === 'current' ? totals : histTotals;
    const periodLabel = boardTab === 'current'
      ? new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
      : histLabel;
    exportBoardPdf(rows, rowTotals, periodLabel);
  };

  // The date range the board is showing, for the Fire Incident Summary Report's casualty data.
  const getBoardRange = () => {
    const pad = (n) => String(n).padStart(2, '0');
    const lastDay = (y, m) => new Date(y, m, 0).getDate();
    if (boardShowsCurrent) {
      const y = now.getFullYear();
      const m = now.getMonth() + 1;
      return { startDate: `${y}-${pad(m)}-01`, endDate: `${y}-${pad(m)}-${lastDay(y, m)}` };
    }
    if (boardTab === 'monthly') {
      return {
        startDate: `${histMonthYear}-${pad(histMonthNum)}-01`,
        endDate: `${histMonthYear}-${pad(histMonthNum)}-${lastDay(histMonthYear, histMonthNum)}`,
      };
    }
    if (boardTab === 'semiannual') {
      return histHalf === 1
        ? { startDate: `${histHalfYear}-01-01`, endDate: `${histHalfYear}-06-30` }
        : { startDate: `${histHalfYear}-07-01`, endDate: `${histHalfYear}-12-31` };
    }
    return { startDate: `${histYearNum}-01-01`, endDate: `${histYearNum}-12-31` };
  };

  const handleSummaryReport = async () => {
    setSummaryLoading(true);
    try {
      const params = new URLSearchParams(getBoardRange());
      let casualty = null;
      try {
        const res = await axios.get(`/api/dashboard/casualty-board?${params}`, {
          headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` },
        });
        casualty = res.data;
      } catch {
        casualty = null; // the report still lists the incident counts
      }
      await downloadFireIncidentSummaryReport({
        periodLabel: boardPeriodLabel,
        boardRows,
        boardTotals: boardShowsCurrent ? totals : histTotals,
        subCategoryTotals: boardShowsCurrent ? subCategoryTotals : histSubCategoryTotals,
        casualty,
      });
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleExportFireMap = () => {
    exportBoardPdf(boardRows, boardShowsCurrent ? totals : histTotals, boardPeriodLabel);
  };

  const handleExportComparison = () => {
    const header = ['Period', 'Residential', 'Non-Residential', 'Non-Structural', 'Transport', 'Total'];
    const body = trendComparisonData.map((row) => [
      row.period,
      row.Residential || 0,
      row['Non-Residential'] || 0,
      row['Non-Structural'] || 0,
      row.Transport || 0,
      row.total || 0,
    ]);
    void downloadPdf('bfp-benguet-fire-incident-comparison.pdf', 'Fire Incident Comparison', header, body);
  };

  const now = new Date();
  const currentMonthName = now.toLocaleString('default', { month: 'long' });
  // The period the monitoring board is showing (This Month, or the month/year picked under By
  // Month / By Year, once loaded). The fire map and the municipality popup follow it, so the map
  // always matches the table.
  const boardShowsCurrent = boardTab === 'current' || histData === null;
  const boardRows = boardShowsCurrent ? monitoringBoard : histData;
  const currentYear = now.getFullYear();
  const boardPeriodLabel = boardShowsCurrent ? `${currentMonthName} ${currentYear}` : histLabel;
  // The values the board shows on its active tab (This Month, or the period picked).
  const boardIsCurrentTab = boardTab === 'current';
  const activeRows = boardIsCurrentTab ? monitoringBoard : (histData || []);
  const activeTotals = boardIsCurrentTab ? totals : histTotals;
  const activeSubTotals = boardIsCurrentTab ? subCategoryTotals : histSubCategoryTotals;
  const PERIOD_SETTERS = { month: setHistMonthNum, monthYear: setHistMonthYear, half: setHistHalf, halfYear: setHistHalfYear, year: setHistYearNum };
  const comparison = charts.comparison || {};
  const availableTrendYears = comparison.availableYears || [currentYear];
  const yearlyComparison = comparison.yearly || [];
  const monthlyComparisonRows = comparison.monthlyByYear?.[String(selectedTrendYear)] || [];
  const trendComparisonData = trendMode === 'years'
    ? yearlyComparison.filter((row) => selectedTrendYears.includes(row.year))
    : monthlyComparisonRows.filter((row) => selectedTrendMonths.includes(row.monthNumber));
  const highestTrendPeriod = trendComparisonData.reduce((highest, row) => {
    if (!highest || row.total > highest.total) return row;
    return highest;
  }, null);

  const toggleTrendYear = (year) => {
    setSelectedTrendYears((current) => {
      if (current.includes(year)) {
        return current.length === 1 ? current : current.filter((item) => item !== year);
      }
      return [...current, year].sort((a, b) => a - b);
    });
  };

  const toggleTrendMonth = (monthNumber) => {
    setSelectedTrendMonths((current) => {
      if (current.includes(monthNumber)) {
        return current.length === 1 ? current : current.filter((item) => item !== monthNumber);
      }
      return [...current, monthNumber].sort((a, b) => a - b);
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8" id="provincial-dashboard-content">
      {/* Page Title */}
      <div className="mb-6">
        <PageHeader
          icon={Home}
          eyebrow="Provincial Office"
          title="Provincial Dashboard"
          description="Real-time fire incident monitoring for Benguet Province"
        />
      </div>

      {sessionExpired && (
        <div className="mb-4">
          <SessionExpiredBanner />
        </div>
      )}

      {!sessionExpired && error && (
        <div className="alert alert-error mb-4">
          {error}
        </div>
      )}

      {/* ── 1. Fire Incident Monitoring Board — main dashboard, first thing visible ── */}
      <div id="section-monitoring-board" className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6">
        <div className="flex justify-between items-start gap-3 mb-1">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-gray-900">Fire Incident Monitoring Board</h2>
            <p className="text-sm text-gray-500 mb-4">Live totals for the current month, or browse a past month or year. Click a municipality to see its incidents and statistics.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSummaryReport}
              disabled={summaryLoading}
              className="btn btn-primary inline-flex items-center gap-1.5 text-sm"
              title="Download the Fire Incident Summary Report (PDF) for the period shown"
            >
              {summaryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileBarChart className="h-4 w-4" />}
              <span className="hidden sm:inline">Summary Report</span>
            </button>
            <SectionMenu onPrint={() => handlePrint('section-monitoring-board')} onExport={handleExportMonitoringBoard} />
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="segmented mb-4" role="group" aria-label="Board period">
          {[
            { key: 'current', label: 'This Month' },
            { key: 'monthly', label: 'By Month' },
            { key: 'semiannual', label: 'Semi-Annual' },
            { key: 'yearly', label: 'By Year' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={boardTab === tab.key}
              onClick={() => { setBoardTab(tab.key); if (tab.key !== 'current') setHistData(null); }}
              className="segmented-item"
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Controls */}
        {boardTab !== 'current' && (
          <BoardPeriodControls
            boardTab={boardTab}
            period={{ month: histMonthNum, monthYear: histMonthYear, half: histHalf, halfYear: histHalfYear, year: histYearNum }}
            onChange={(key, value) => PERIOD_SETTERS[key](value)}
            loading={histLoading}
          />
        )}

        {/* Results */}
        {boardTab !== 'current' && histData === null && (
          <p className="text-gray-400 text-sm text-center py-6">Loading data…</p>
        )}

        {(boardTab === 'current' || histData !== null) && (
          <>
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <h3 className="text-lg font-semibold tracking-tight text-gray-900">
                {boardTab === 'current'
                  ? `${currentMonthName} ${currentYear} — as of ${formatDate(asOf)}`
                  : `${histLabel} — Fire Incident Summary`}
              </h3>
              <button
                type="button"
                onClick={() => setShowSubCategories((v) => !v)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  showSubCategories
                    ? 'bg-bfp-navy text-white border-bfp-navy'
                    : 'bg-white text-bfp-navy border-bfp-navy hover:bg-gray-50'
                }`}
              >
                {showSubCategories ? 'Category View' : 'Category + Sub-Category View'}
              </button>
            </div>

            <CategoryTiles
              showSubCategories={showSubCategories}
              totals={activeTotals}
              subTotals={activeSubTotals}
              onSelect={setCategoryModal}
            />

            {/* Per-municipality breakdown */}
            {activeRows.length === 0 ? (
              <p className="text-gray-400 text-center py-6">No incident data recorded for this period.</p>
            ) : (
              <MonitoringBoardTable
                rows={activeRows}
                rowTotals={activeTotals}
                activeSubTotals={activeSubTotals}
                showSubCategories={showSubCategories}
                onSelectMunicipality={(code) => setMunicipalityModal({ code, source: 'board' })}
              />
            )}
          </>
        )}
      </div>

      {/* Category drill-down modal */}
      {categoryModal && (
        <CategoryDrilldownModal
          field={categoryModal.field}
          label={categoryModal.label}
          periodLabel={boardTab === 'current' ? `${currentMonthName} ${currentYear}` : histLabel}
          drilldown={getCategoryDrilldown(categoryModal.field)}
          viewReport={categoryViewReport}
          onViewReport={setCategoryViewReport}
          onCloseViewReport={() => setCategoryViewReport(null)}
          onClose={() => setCategoryModal(null)}
        />
      )}

      {/* ── 2. KPI Cards ── */}
      <div className="grid grid-cols-1 gap-4 mb-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard icon={CalendarDays} accent="red" label="Incidents this month" value={kpis?.thisMonth || 0} />
        <StatCard icon={CalendarRange} accent="navy" label="Incidents this year" value={kpis?.thisYear || 0} />
        <StatCard
          icon={Flame}
          accent="amber"
          label="Most active municipality"
          value={kpis?.mostActiveMunicipality || 'N/A'}
          valueClassName="text-xl mt-3"
        />
        <StatCard icon={HeartPulse} accent="green" label="With casualties" value={kpis?.incidentsWithCasualties || 0} />
        <StatCard icon={LifeBuoy} accent="navy" label="Rescue operations this year" value={kpis?.rescueOperationsThisYear || 0} />
      </div>


      {/* ── 2b. Municipality Fire Rate SVG Map ── */}
      <BenguetFireMap
        monitoringBoard={boardRows}
        periodLabel={boardPeriodLabel}
        onPrint={() => handlePrint('section-fire-map')}
        onExport={handleExportFireMap}
        onSelect={(code) => setMunicipalityModal({ code, source: 'map' })}
      />

      {municipalityModal && (() => {
        // Map and board both show the board's selected period, so the popup does too.
        const useCurrent = boardShowsCurrent;
        const rows = boardRows;
        const row = rows.find((r) => r.code === municipalityModal.code);
        if (!row) return null;
        const byCategory = useCurrent ? reportsByCategory : histReportsByCategory;
        const filedReports = ['residential', 'nonResidential', 'nonStructural', 'transport']
          .flatMap((f) => byCategory[f] || [])
          .filter((report) => report.municipality === row.municipality)
          .sort((a, b) => new Date(b.reportDate) - new Date(a.reportDate));
        const rank = rankByTotal(rows, row);

        let periodStart;
        let periodEnd;
        if (useCurrent) {
          periodStart = new Date(currentYear, now.getMonth(), 1);
          periodEnd = new Date(currentYear, now.getMonth() + 1, 0, 23, 59, 59, 999);
        } else if (boardTab === 'monthly') {
          periodStart = new Date(histMonthYear, histMonthNum - 1, 1);
          periodEnd = new Date(histMonthYear, histMonthNum, 0, 23, 59, 59, 999);
        } else if (boardTab === 'semiannual') {
          periodStart = new Date(histHalfYear, histHalf === 1 ? 0 : 6, 1);
          periodEnd = new Date(histHalfYear, histHalf === 1 ? 6 : 12, 0, 23, 59, 59, 999);
        } else {
          periodStart = new Date(histYearNum, 0, 1);
          periodEnd = new Date(histYearNum, 11, 31, 23, 59, 59, 999);
        }

        return (
          <MunicipalityDetailModal
            row={row}
            rank={rank}
            municipalityCount={rows.length}
            periodLabel={useCurrent ? `${currentMonthName} ${currentYear}` : histLabel}
            periodStart={periodStart}
            periodEnd={periodEnd}
            filedReports={filedReports}
            onClose={() => setMunicipalityModal(null)}
          />
        );
      })()}

      {/* ── 4. Incident Trend Charts ── */}
      <IncidentComparison
        trendMode={trendMode}
        onTrendModeChange={setTrendMode}
        availableTrendYears={availableTrendYears}
        selectedTrendYears={selectedTrendYears}
        onToggleTrendYear={toggleTrendYear}
        selectedTrendYear={selectedTrendYear}
        onTrendYearChange={setSelectedTrendYear}
        selectedTrendMonths={selectedTrendMonths}
        onToggleTrendMonth={toggleTrendMonth}
        trendComparisonData={trendComparisonData}
        highestTrendPeriod={highestTrendPeriod}
        onPrint={() => handlePrint('section-comparison')}
        onExport={handleExportComparison}
      />

      <div className="bg-bfp-navy/5 border-l-4 border-bfp-navy p-4 rounded">
        <p className="text-sm text-gray-700">
          <strong>Note:</strong> The monitoring board displays aggregated incident counts from submitted daily reports,
          plus categorized Spot Investigation reports once they reach the provincial level. Data is populated when
          municipal officers submit their Daily Reports, or when an investigation report is passed up to the
          Provincial Chief IIS (or Marshal/Chief Investigator IIS).
        </p>
      </div>
    </div>
  );
}
