'use client';

import { CATEGORY_FIELDS, FIELD_LABELS } from './categoryMeta';

/**
 * The Monitoring Board's per-municipality table. With sub-categories shown, a category with
 * reported sub-categories splits into one column per sub-category.
 */
export default function MonitoringBoardTable({ rows, rowTotals, activeSubTotals, showSubCategories, onSelectMunicipality }) {
  const fieldOrder = CATEGORY_FIELDS;

  // Only sub-categories with a nonzero count anywhere this period get their own column —
  // matches the tiles above. A field with none of its own stays a single plain column.
  const subKeysByField = {};
  fieldOrder.forEach((field) => {
    subKeysByField[field] = showSubCategories
      ? Object.entries(activeSubTotals[field] || {}).sort((a, b) => b[1] - a[1]).map(([sub]) => sub)
      : [];
  });

  // A heavier line marks the start of a new category; a lighter one separates
  // sibling sub-categories within the same category, so the eye can tell the two
  // kinds of division apart at a glance.
  const groupBorderHeader = 'border-l-2 border-l-white/25';
  const subBorderHeader = 'border-l border-l-white/10';
  const groupBorderBody = 'border-l-2 border-l-gray-300';
  const subBorderBody = 'border-l border-l-gray-200';

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th rowSpan={2}>Municipality</th>
            {fieldOrder.map((field) =>
              subKeysByField[field].length > 0 ? (
                <th key={field} colSpan={subKeysByField[field].length} className={`text-center ${groupBorderHeader}`}>
                  {FIELD_LABELS[field]}
                </th>
              ) : (
                <th key={field} rowSpan={2} className={`text-right ${groupBorderHeader}`}>{FIELD_LABELS[field]}</th>
              )
            )}
            <th rowSpan={2} className={`text-right font-bold ${groupBorderHeader}`}>Total</th>
          </tr>
          <tr>
            {fieldOrder.flatMap((field) =>
              subKeysByField[field].map((sub, idx) => (
                <th
                  key={`${field}-${sub}`}
                  className={`text-right text-xs font-normal text-white/70 ${idx === 0 ? groupBorderHeader : subBorderHeader}`}
                >
                  {sub}
                </th>
              ))
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.code}
              onClick={() => onSelectMunicipality(row.code)}
              className="cursor-pointer hover:bg-bfp-navy/5"
              title={`View ${row.municipality} incident information`}
            >
              <td className="font-semibold">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onSelectMunicipality(row.code); }}
                  className="text-left text-bfp-navy underline decoration-dotted underline-offset-4 hover:text-bfp-red"
                >
                  {row.municipality}
                </button>
              </td>
              {fieldOrder.flatMap((field) => {
                const subKeys = subKeysByField[field];
                if (subKeys.length > 0) {
                  return subKeys.map((sub, idx) => (
                    <td
                      key={`${row.code}-${field}-${sub}`}
                      className={`text-right ${idx === 0 ? groupBorderBody : subBorderBody}`}
                    >
                      {row.subCategories?.[field]?.[sub] || 0}
                    </td>
                  ));
                }
                return [
                  <td key={`${row.code}-${field}`} className={`text-right ${groupBorderBody}`}>
                    {row[field]}
                  </td>,
                ];
              })}
              <td className={`text-right font-bold text-bfp-red ${groupBorderBody}`}>{row.total}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-gray-100 font-bold">
            <td>TOTAL</td>
            {fieldOrder.flatMap((field) => {
              const subKeys = subKeysByField[field];
              if (subKeys.length > 0) {
                return subKeys.map((sub, idx) => (
                  <td
                    key={`total-${field}-${sub}`}
                    className={`text-right ${idx === 0 ? groupBorderBody : subBorderBody}`}
                  >
                    {activeSubTotals[field]?.[sub] || 0}
                  </td>
                ));
              }
              return [
                <td key={`total-${field}`} className={`text-right ${groupBorderBody}`}>
                  {rowTotals[field] || 0}
                </td>,
              ];
            })}
            <td className={`text-right text-bfp-red text-lg ${groupBorderBody}`}>{rowTotals.total || 0}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
