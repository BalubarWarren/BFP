// Every record this suite creates carries the [TEST] marker, so it is easy to spot and remove.
export const TEST_MARK = '[TEST]';
export const TEST_EMAIL_DOMAIN = '@regression.example.invalid';

export const uniq = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export const testLabel = (what: string) => `${TEST_MARK} ${what} ${uniq()}`;

const HOUR = 3600_000;

/** A date and time in Philippine time, `msAgo` before now. */
export function manila(msAgo: number) {
  const iso = new Date(Date.now() - msAgo + 8 * HOUR).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

// 9 hours ago is never later than today's UTC date, the latest date the Spot form accepts,
// and well inside the on-time window, so no Explanation Report is needed.
export const recentFire = () => manila(9 * HOUR);

export type SpotData = {
  date: string;
  time: string;
  category: 'RESIDENTIAL' | 'NON_RESIDENTIAL' | 'NON_STRUCTURAL' | 'TRANSPORT';
  address: string;
  description: string;
  injured: string;
  fatalities: string;
};

export const spotReport = (overrides: Partial<SpotData> = {}): SpotData => ({
  ...recentFire(),
  category: 'RESIDENTIAL',
  address: testLabel('site'),
  description: `${TEST_MARK} regression data, safe to delete`,
  injured: '0',
  fatalities: '0',
  ...overrides,
});

export const SAMPLE_PDF_NAME = 'TEST-sample.pdf';
