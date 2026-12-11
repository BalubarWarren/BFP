// One place that describes each role: where it lands after login, what its dashboard is called,
// and which pages it must NOT be able to open. Mirrors ROLE_HOME_PATH / isRouteAllowedForRole in
// bfp-benguet-reporting-system/lib/constants.js. A role change in the app is a change here only.

export type RoleKey = 'investigator' | 'municipalChief' | 'fireMarshal' | 'provincialChief' | 'admin';

export type RoleInfo = {
  label: string;
  /** Prefix of the LOCAL_*_EMAIL / _PASSWORD pair in .env; investigator is the temporary [TEST] account. */
  envPrefix?: string;
  home: string;
  dashboardHeading: string | RegExp;
  /** A section that only appears once the dashboard's data has loaded. */
  dashboardWidget: { role: 'heading' | 'button'; name: string | RegExp };
  /** Pages this role must be bounced away from. */
  blocked: string[];
  /** Where this role reviews incoming reports, and the row button that opens one. */
  review?: { path: string; openButton: string };
};

export const ROLES: Record<RoleKey, RoleInfo> = {
  investigator: {
    label: 'Investigator',
    home: '/municipal',
    dashboardHeading: /^Welcome, /,
    dashboardWidget: { role: 'heading', name: 'Reports' },
    blocked: ['/provincial', '/municipal/chief', '/municipal/marshal', '/admin/users'],
  },
  municipalChief: {
    label: 'Municipal Chief IIS',
    envPrefix: 'LOCAL_MCI',
    home: '/municipal/chief',
    dashboardHeading: 'Municipal Chief IIS Dashboard',
    dashboardWidget: { role: 'button', name: /^Incoming Reports/ },
    blocked: ['/municipal/reports/spot', '/municipal/marshal', '/provincial', '/admin/users'],
    review: { path: '/municipal/chief', openButton: 'Open' },
  },
  fireMarshal: {
    label: 'Municipal Fire Marshal',
    envPrefix: 'LOCAL_MFM',
    home: '/municipal/marshal',
    dashboardHeading: 'Dashboard',
    dashboardWidget: { role: 'button', name: /^Incoming Reports/ },
    blocked: ['/municipal/reports/spot', '/municipal/chief', '/provincial', '/admin/users'],
    review: { path: '/municipal/marshal', openButton: 'Open' },
  },
  provincialChief: {
    label: 'Provincial Chief IIS',
    envPrefix: 'LOCAL_PCI',
    home: '/provincial',
    dashboardHeading: 'Provincial Dashboard',
    dashboardWidget: { role: 'heading', name: 'Fire Incident Monitoring Board' },
    blocked: ['/municipal/reports/spot', '/municipal/chief', '/admin/users'],
    review: { path: '/provincial/reports', openButton: 'Review' },
  },
  admin: {
    label: 'Super Admin',
    envPrefix: 'LOCAL_ADMIN',
    home: '/provincial',
    dashboardHeading: 'Provincial Dashboard',
    dashboardWidget: { role: 'heading', name: 'Fire Incident Monitoring Board' },
    blocked: ['/municipal/reports/spot', '/municipal/chief', '/municipal/marshal'],
  },
};

export const ROLE_KEYS = Object.keys(ROLES) as RoleKey[];
