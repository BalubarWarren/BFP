'use client';

import { CATEGORY_FIELDS, CATEGORY_TILE_META } from './categoryMeta';

const TOTAL_TILES = [
  { label: 'Residential', field: 'residential', color: 'bg-blue-100 text-blue-800' },
  { label: 'Non-Residential', field: 'nonResidential', color: 'bg-red-100 text-red-800' },
  { label: 'Non-Structural', field: 'nonStructural', color: 'bg-orange-100 text-orange-800' },
  { label: 'Transport', field: 'transport', color: 'bg-green-100 text-green-800' },
  { label: 'TOTAL', field: 'total', color: 'bg-bfp-navy text-white' },
];

/**
 * The Monitoring Board's category summary: one button per category (opens its drill-down), or,
 * with sub-categories shown, each category's reported sub-category counts.
 */
export default function CategoryTiles({ showSubCategories, totals, subTotals, onSelect }) {
  if (showSubCategories) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {CATEGORY_FIELDS.map((field) => {
          const meta = CATEGORY_TILE_META[field];
          const subEntries = Object.entries(subTotals[field] || {}).sort((a, b) => b[1] - a[1]);
          return (
            <div key={field} className={`rounded-lg p-3 ${meta.chip}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase ${meta.accent}`}>{meta.label}</span>
                <span className={`text-lg font-bold ${meta.accent}`}>{totals[field] || 0}</span>
              </div>
              {subEntries.length === 0 ? (
                <p className="text-xs text-gray-400 mt-2 italic">No sub-category data reported yet</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {subEntries.map(([sub, count]) => (
                    <li key={sub} className="flex items-center justify-between gap-2 text-xs text-gray-700">
                      <span className="truncate">{sub}</span>
                      <span className="font-semibold flex-shrink-0">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
      {TOTAL_TILES.map(({ label, field, color }) => (
        <button
          key={label}
          type="button"
          onClick={() => onSelect({ field, label })}
          title={`View ${label.toLowerCase()} breakdown`}
          className={`rounded-lg p-3 text-center transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-bfp-navy ${color}`}
        >
          <div className="text-xs font-medium opacity-80">{label}</div>
          <div className="text-2xl font-bold mt-0.5">{totals[field] || 0}</div>
        </button>
      ))}
    </div>
  );
}
