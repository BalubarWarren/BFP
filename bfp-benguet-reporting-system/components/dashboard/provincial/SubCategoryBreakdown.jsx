// A category's sub-category counts (e.g. Forest 11, Grass 3 under Non-Structural), largest first.
// Only sub-categories that actually have incidents are listed; a category with no sub-category
// data shows nothing extra. When the listed ones don't account for the whole category total
// (some incidents were recorded without a sub-category) the rest shows as "Unspecified".
export default function SubCategoryBreakdown({ total, subs, className = '' }) {
  const entries = Object.entries(subs || {}).filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;
  const unspecified = total - entries.reduce((sum, [, count]) => sum + count, 0);
  if (unspecified > 0) entries.push(['Unspecified', unspecified]);
  return (
    <ul className={`space-y-0.5 text-xs text-gray-600 ${className}`}>
      {entries.map(([sub, count]) => (
        <li key={sub} className="flex items-center justify-between gap-2">
          <span className="truncate text-left">{sub}</span>
          <span className="flex-shrink-0 font-semibold">{count}</span>
        </li>
      ))}
    </ul>
  );
}
