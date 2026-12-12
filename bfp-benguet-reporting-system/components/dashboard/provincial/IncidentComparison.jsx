'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CATEGORY_CHART_COLORS } from '../../../lib/constants';
import SectionMenu from './SectionMenu';
import SubCategoryBreakdown from './SubCategoryBreakdown';

// Category labels as the analytics endpoint keys them (also the chart's bar dataKeys).
const COMPARISON_CATEGORIES = ['Residential', 'Non-Residential', 'Non-Structural', 'Transport'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Fire Incident Comparison": selected years, or selected months of one year, side by side. */
export default function IncidentComparison({
  trendMode,
  onTrendModeChange,
  availableTrendYears,
  selectedTrendYears,
  onToggleTrendYear,
  selectedTrendYear,
  onTrendYearChange,
  selectedTrendMonths,
  onToggleTrendMonth,
  trendComparisonData,
  highestTrendPeriod,
  onPrint,
  onExport,
}) {
  return (
    <div id="section-comparison" className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-8">
      <div className="flex justify-between items-start mb-5 flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-gray-900">Fire Incident Comparison</h2>
          <p className="text-sm text-gray-500 mt-1">Compare selected years or months to identify the highest fire incident period.</p>
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          <div className="segmented" role="group" aria-label="Comparison mode">
          <button
            onClick={() => onTrendModeChange('years')}
            type="button" aria-pressed={trendMode === 'years'} className="segmented-item"
          >
            Compare Years
          </button>
          <button
            onClick={() => onTrendModeChange('months')}
            type="button" aria-pressed={trendMode === 'months'} className="segmented-item"
          >
            Compare Months
          </button>
          </div>
          <SectionMenu onPrint={onPrint} onExport={onExport} />
        </div>
      </div>

      {trendMode === 'years' ? (
        <div className="mb-5">
          <p id="comparison-years-label" className="form-label text-xs">Years to compare</p>
          <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="comparison-years-label">
            {availableTrendYears.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => onToggleTrendYear(year)}
                className={`px-3 py-1.5 rounded border text-sm font-medium transition-colors ${
                  selectedTrendYears.includes(year)
                    ? 'bg-bfp-navy text-white border-bfp-navy'
                    : 'bg-white text-bfp-navy border-gray-300 hover:border-bfp-navy'
                }`}
              >
                {year}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mb-5 space-y-4">
          <div>
            <label className="form-label text-xs" htmlFor="comparison-year">Year</label>
            <select
              id="comparison-year"
              className="form-input py-1.5 text-sm max-w-xs"
              value={selectedTrendYear}
              onChange={(e) => onTrendYearChange(Number(e.target.value))}
            >
              {availableTrendYears.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div>
            <p id="comparison-months-label" className="form-label text-xs">Months to compare</p>
            <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="comparison-months-label">
              {MONTH_NAMES.map((month, index) => {
                const monthNumber = index + 1;
                return (
                  <button
                    key={month}
                    type="button"
                    onClick={() => onToggleTrendMonth(monthNumber)}
                    className={`px-3 py-1.5 rounded border text-sm font-medium transition-colors ${
                      selectedTrendMonths.includes(monthNumber)
                        ? 'bg-bfp-navy text-white border-bfp-navy'
                        : 'bg-white text-bfp-navy border-gray-300 hover:border-bfp-navy'
                    }`}
                  >
                    {month.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {highestTrendPeriod && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-xs font-semibold uppercase text-red-700">Highest Fire Incidents</p>
            <p className="text-2xl font-bold text-bfp-red mt-1">{highestTrendPeriod.period}</p>
            <p className="text-sm text-gray-600 mt-1">{highestTrendPeriod.total} total incidents</p>
          </div>
          <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-3">
            {COMPARISON_CATEGORIES.map((label) => (
              <div key={label} className="bg-gray-50 border rounded-lg p-3">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-xl font-semibold tracking-tight text-gray-900">{highestTrendPeriod[label] || 0}</p>
                <SubCategoryBreakdown
                  total={highestTrendPeriod[label] || 0}
                  subs={highestTrendPeriod.subCategories?.[label]}
                  className="mt-2 border-t pt-2"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {trendComparisonData.length === 0 ? (
        <p className="text-gray-400 text-center py-12">No incident data available for the selected comparison.</p>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={trendComparisonData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
              <Tooltip cursor={{ radius: 4 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Bar dataKey="Residential" stackId="a" fill={CATEGORY_CHART_COLORS.Residential} />
              <Bar dataKey="Non-Residential" stackId="a" fill={CATEGORY_CHART_COLORS['Non-Residential']} />
              <Bar dataKey="Non-Structural" stackId="a" fill={CATEGORY_CHART_COLORS['Non-Structural']} />
              <Bar dataKey="Transport" stackId="a" fill={CATEGORY_CHART_COLORS.Transport} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-3 py-2 text-left border">Period</th>
                  <th className="px-3 py-2 text-right border">Residential</th>
                  <th className="px-3 py-2 text-right border">Non-Residential</th>
                  <th className="px-3 py-2 text-right border">Non-Structural</th>
                  <th className="px-3 py-2 text-right border">Transport</th>
                  <th className="px-3 py-2 text-right border font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {trendComparisonData.map((row) => (
                  <tr
                    key={row.period}
                    className={`border-t ${
                      highestTrendPeriod?.period === row.period ? 'bg-red-50 font-semibold' : 'hover:bg-gray-50'
                    }`}
                  >
                    <td className="px-3 py-2 font-bold border text-bfp-navy align-top">{row.period}</td>
                    {COMPARISON_CATEGORIES.map((label) => (
                      <td key={label} className="px-3 py-2 text-right border align-top">
                        {row[label]}
                        <SubCategoryBreakdown
                          total={row[label] || 0}
                          subs={row.subCategories?.[label]}
                          className="mt-1 font-normal"
                        />
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right border font-bold text-bfp-red align-top">{row.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
