'use client';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function PeriodSelect({ id, label, value, onChange, children }) {
  return (
    <div>
      <label className="form-label text-xs" htmlFor={id}>{label}</label>
      <select id={id} className="form-input py-1.5 text-sm" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {children}
      </select>
    </div>
  );
}

/**
 * The period pickers for the Monitoring Board's By Month / Semi-Annual / By Year tabs.
 * `period` holds the chosen values and `onChange(key, value)` updates one of them.
 */
export default function BoardPeriodControls({ boardTab, period, onChange, loading }) {
  const currentYear = new Date().getFullYear();
  const yearOptions = [0, 1, 2, 3, 4].map((back) => currentYear - back).map((year) => (
    <option key={year} value={year}>{year}</option>
  ));

  return (
    <div className="flex gap-3 items-end flex-wrap mb-5">
      {boardTab === 'monthly' && (
        <>
          <PeriodSelect id="board-month" label="Month" value={period.month} onChange={(v) => onChange('month', v)}>
            {MONTH_NAMES.map((name, i) => (
              <option key={name} value={i + 1}>{name}</option>
            ))}
          </PeriodSelect>
          <PeriodSelect id="board-month-year" label="Year" value={period.monthYear} onChange={(v) => onChange('monthYear', v)}>
            {yearOptions}
          </PeriodSelect>
        </>
      )}
      {boardTab === 'semiannual' && (
        <>
          <PeriodSelect id="board-half" label="Half" value={period.half} onChange={(v) => onChange('half', v)}>
            <option value={1}>1st Half (January–June)</option>
            <option value={2}>2nd Half (July–December)</option>
          </PeriodSelect>
          <PeriodSelect id="board-half-year" label="Year" value={period.halfYear} onChange={(v) => onChange('halfYear', v)}>
            {yearOptions}
          </PeriodSelect>
        </>
      )}
      {boardTab === 'yearly' && (
        <PeriodSelect id="board-year" label="Year" value={period.year} onChange={(v) => onChange('year', v)}>
          {yearOptions}
        </PeriodSelect>
      )}
      {loading && <span className="text-sm text-gray-500 italic self-end pb-2">Loading…</span>}
    </div>
  );
}
