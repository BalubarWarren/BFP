import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { ACTIVE_DAILY_ENTRY_WHERE } from '../../../../lib/sample-data';
import { getUserFromRequest } from '../../../../lib/auth';
import { DASHBOARD_VIEWER_ROLES, ROLES, REPORT_STATUS } from '../../../../lib/constants';
import { PROVINCIAL_REVIEWER_ROLES } from '../../../../lib/report-access';
import {
  emptySubCategories,
  getReportSubCategory,
  getEntrySubCategories,
  addSubCategory,
} from '../../../../lib/sub-categories';

const CATEGORY_FIELD_MAP = {
  RESIDENTIAL: 'residential',
  NON_RESIDENTIAL: 'nonResidential',
  NON_STRUCTURAL: 'nonStructural',
  TRANSPORT: 'transport',
};

export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Allow provincial, municipal workflow viewers, and admins
    if (!DASHBOARD_VIEWER_ROLES.includes(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const now = new Date();
    // Default: current calendar month only
    const period = startDate && endDate
      ? { gte: new Date(startDate), lte: new Date(`${endDate}T23:59:59.999Z`) } // through the end of the last day
      : {
          gte: new Date(now.getFullYear(), now.getMonth(), 1),
          lte: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59),
        };
    // Also refuses dates that can't be read.
    if (!(period.gte <= period.lte)) {
      return NextResponse.json({ error: 'Invalid date range' }, { status: 400 });
    }

    // Get all daily report entries (which contain the incident counts), plus categorized
    // Spot Investigation / MDFIR reports that have reached the provincial level
    const [dailyEntries, spotReports, allMunicipalities] = await Promise.all([
      prisma.dailyReportEntry.findMany({
        // Seed tallies replaced by sample reports (lib/sample-data.js) would be counted twice.
        where: { reportDate: period, ...ACTIVE_DAILY_ENTRY_WHERE },
        select: {
          reportDate: true,
          residentialCount: true,
          nonResidentialCount: true,
          nonStructuralCount: true,
          transportCount: true,
          totalCount: true,
          subCategories: true,
          municipality: { select: { id: true, name: true, code: true } },
        },
        orderBy: { reportDate: 'desc' },
      }),
      // select (not include) — this is polled every 15s by the provincial dashboard across every
      // Spot/MDFIR report in the period, so it's worth not pulling respondingUnits/remarks/etc.
      // that this endpoint never reads; `content` is kept for the sub-category JSON fallback in
      // getReportSubCategory, and attachments/qrToken for the drill-down modals.
      prisma.report.findMany({
        where: {
          // Counted by the date of the fire; an MDFIR has no linked incident, so by its report date.
          AND: [{ OR: [{ incident: { dateOfIncident: period } }, { incidentId: null, reportDate: period }] }],
          reportType: { in: ['SPOT_INVESTIGATION', 'MDFIR'] },
          category: { not: null },
          // Reports at the provincial level: still with a provincial reviewer, or already given
          // final approval (which clears passedToRole/passedToId — without this second case a
          // report dropped out of the board's counts and drill-downs the moment it was approved).
          OR: [
            { passedToRole: { in: PROVINCIAL_REVIEWER_ROLES } },
            { status: REPORT_STATUS.APPROVED, passedToRole: null, passedToId: null },
          ],
        },
        select: {
          id: true,
          reportType: true,
          category: true,
          reportDate: true,
          status: true,
          content: true,
          // Shown in the dashboard's drill-down modals so the provincial office can open the
          // report's files and QR code straight from there.
          attachments: true,
          qrToken: true,
          municipality: { select: { id: true, name: true, code: true } },
          incident: { select: { referenceNumber: true, subCategory: true } },
          submittedBy: { select: { name: true } },
        },
        orderBy: { reportDate: 'desc' },
      }),
      prisma.municipality.findMany({ orderBy: { name: 'asc' } }),
    ]);

    // Seed all municipalities with zero counts first
    const monitoringData = {};
    allMunicipalities.forEach((mun) => {
      monitoringData[mun.name] = {
        municipality: mun.name,
        code: mun.code,
        municipalityId: mun.id,
        residential: 0,
        nonResidential: 0,
        nonStructural: 0,
        transport: 0,
        total: 0,
        lastUpdated: null,
        subCategories: emptySubCategories(),
      };
    });

    // Accumulate daily report entries on top
    dailyEntries.forEach((entry) => {
      const munName = entry.municipality.name;
      if (!monitoringData[munName]) {
        monitoringData[munName] = {
          municipality: entry.municipality.name,
          code: entry.municipality.code,
          municipalityId: entry.municipality.id,
          residential: 0,
          nonResidential: 0,
          nonStructural: 0,
          transport: 0,
          total: 0,
          lastUpdated: entry.reportDate,
          subCategories: emptySubCategories(),
        };
      }
      monitoringData[munName].residential += entry.residentialCount;
      monitoringData[munName].nonResidential += entry.nonResidentialCount;
      monitoringData[munName].nonStructural += entry.nonStructuralCount;
      monitoringData[munName].transport += entry.transportCount;
      monitoringData[munName].total += entry.totalCount;
      if (!monitoringData[munName].lastUpdated || entry.reportDate > monitoringData[munName].lastUpdated) {
        monitoringData[munName].lastUpdated = entry.reportDate;
      }
      Object.entries(getEntrySubCategories(entry) || {}).forEach(([field, subs]) => {
        Object.entries(subs).forEach(([sub, count]) => addSubCategory(monitoringData[munName].subCategories, field, sub, count));
      });
    });

    // Accumulate categorized Spot Investigation reports on top of daily report entries
    spotReports.forEach((report) => {
      const field = CATEGORY_FIELD_MAP[report.category];
      if (!field) return;
      const munName = report.municipality.name;
      if (!monitoringData[munName]) {
        monitoringData[munName] = {
          municipality: report.municipality.name,
          code: report.municipality.code,
          municipalityId: report.municipality.id,
          residential: 0,
          nonResidential: 0,
          nonStructural: 0,
          transport: 0,
          total: 0,
          lastUpdated: null,
          subCategories: emptySubCategories(),
        };
      }
      monitoringData[munName][field] += 1;
      monitoringData[munName].total += 1;
      if (!monitoringData[munName].lastUpdated || report.reportDate > monitoringData[munName].lastUpdated) {
        monitoringData[munName].lastUpdated = report.reportDate;
      }

      const sub = getReportSubCategory(report);
      if (sub) {
        monitoringData[munName].subCategories[field][sub] = (monitoringData[munName].subCategories[field][sub] || 0) + 1;
      }
    });

    const monitoringBoard = Object.values(monitoringData);

    // Calculate totals
    const totals = {
      residential: monitoringBoard.reduce((sum, m) => sum + m.residential, 0),
      nonResidential: monitoringBoard.reduce((sum, m) => sum + m.nonResidential, 0),
      nonStructural: monitoringBoard.reduce((sum, m) => sum + m.nonStructural, 0),
      transport: monitoringBoard.reduce((sum, m) => sum + m.transport, 0),
      total: monitoringBoard.reduce((sum, m) => sum + m.total, 0),
    };

    // Individually filed Spot Investigation reports that reached the provincial level, grouped
    // by category, for drill-down — the daily-tally portion of each total (totals[field] minus
    // this list's length) has no per-incident record to show, only these categorized reports do.
    const reportsByCategory = { residential: [], nonResidential: [], nonStructural: [], transport: [] };
    spotReports.forEach((report) => {
      const field = CATEGORY_FIELD_MAP[report.category];
      if (!field) return;
      reportsByCategory[field].push({
        id: report.id,
        reportType: report.reportType,
        // Which bucket it counts in, so drill-downs can group and filter by them.
        category: field,
        subCategory: getReportSubCategory(report),
        referenceNumber: report.incident?.referenceNumber || null,
        municipality: report.municipality.name,
        reportDate: report.reportDate,
        status: report.status,
        submittedBy: report.submittedBy?.name || null,
        attachments: report.attachments,
        qrToken: report.qrToken,
      });
    });

    // Sub-category tallies, province-wide, per general category — the sum of every municipality's
    // (filed reports plus any breakdown recorded on daily tallies). Only sub-categories that were
    // actually reported appear (a category with only "Grass" this period won't list "Forest" or
    // "Rubbish" at all, let alone at zero).
    const subCategoryTotals = emptySubCategories();
    monitoringBoard.forEach((row) => {
      Object.entries(row.subCategories).forEach(([field, subs]) => {
        Object.entries(subs).forEach(([sub, count]) => addSubCategory(subCategoryTotals, field, sub, count));
      });
    });

    return NextResponse.json({
      monitoringBoard,
      totals,
      reportsByCategory,
      subCategoryTotals,
      asOf: new Date(),
    });
  } catch (error) {
    console.error('Error fetching monitoring board:', error);
    return NextResponse.json(
      { error: 'Failed to fetch monitoring board' },
      { status: 500 }
    );
  }
}
