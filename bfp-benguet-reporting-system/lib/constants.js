// Fire categories and sub-categories
export const GENERAL_CATEGORIES = {
  RESIDENTIAL: 'RESIDENTIAL',
  NON_RESIDENTIAL: 'NON_RESIDENTIAL',
  NON_STRUCTURAL: 'NON_STRUCTURAL',
  TRANSPORT: 'TRANSPORT',
};

// Shared categorical palette for charts (Recharts bars, legends) so every
// chart on the dashboard colors Residential/Non-Residential/Non-Structural/
// Transport the same way instead of each chart picking its own hex codes.
export const CATEGORY_CHART_COLORS = {
  // Brighter than the brand navy so the bars stay visible on the dark theme too.
  Residential: '#2563eb',
  'Non-Residential': '#c0392b',
  'Non-Structural': '#e67e22',
  Transport: '#27ae60',
};

export const SUB_CATEGORIES = {
  RESIDENTIAL: [
    'Apartment Building',
    'Condominiums',
    'Dormitory',
    'Hotel',
    'Lodging and Rooming Houses',
    'Single and Two Family Dwelling',
  ],
  NON_RESIDENTIAL: [
    'Assembly',
    'Business',
    'Day Care',
    'Detention and Correctional',
    'Educational',
    'Health Care',
    'Industrial',
    'Mercantile',
    'Mixed Occupancies',
    'Residential Board and Care',
    'Special Structures',
    'Storage',
  ],
  NON_STRUCTURAL: [
    'Agricultural Land',
    'Ambulant Vendor',
    'Electrical Pole',
    'Forest',
    'Grass',
    'Rubbish',
  ],
  TRANSPORT: [
    'Aircraft',
    'Automobile',
    'Bus',
    'Heavy Equipment',
    'Jeepney',
    'Locomotive',
    'Motorcycle',
    'Ship / Water Vessel',
    'Tricycle',
    'Truck',
  ],
};

export const REPORT_TYPES = {
  DAILY: 'DAILY',
  MDFIR: 'MDFIR',
  SPOT_INVESTIGATION: 'SPOT_INVESTIGATION',
  PROGRESS_INVESTIGATION: 'PROGRESS_INVESTIGATION',
  FINAL_INVESTIGATION: 'FINAL_INVESTIGATION',
};

export const REPORT_STATUS = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  APPROVED: 'APPROVED', // Approved by a reviewer; investigator forwards to the next level unless this was the final (Provincial Chief IIS) approval
  RETURNED: 'RETURNED',
};

export const INCIDENT_STATUS = {
  ONGOING: 'ONGOING',
  CONTROLLED: 'CONTROLLED',
  EXTINGUISHED: 'EXTINGUISHED',
};

export const ROLES = {
  MARSHAL: 'MARSHAL',
  MUNICIPAL_FIRE_MARSHAL: 'MUNICIPAL_FIRE_MARSHAL',
  INVESTIGATOR: 'INVESTIGATOR',
  MUNICIPAL_CHIEF_IIS: 'MUNICIPAL_CHIEF_IIS',
  MUNICIPAL_CHIEF_OPERATION: 'MUNICIPAL_CHIEF_OPERATION',
  CHIEF_INVESTIGATOR_IIS: 'CHIEF_INVESTIGATOR_IIS',
  PROVINCIAL_CHIEF_IIS: 'PROVINCIAL_CHIEF_IIS',
  PROVINCIAL_CHIEF_INVESTIGATOR: 'PROVINCIAL_CHIEF_INVESTIGATOR',
  REGION_IIS: 'REGION_IIS',
  REGIONAL_CHIEF_OPERATION: 'REGIONAL_CHIEF_OPERATION',
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  PIO: 'PIO',
};

// Role-based permissions and functions
export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: {
    description: 'System administrator with full access',
    level: 120,
    permissions: [
      'CREATE_REPORT',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'VIEW_ALL_REPORTS',
      'MANAGE_USERS',
      'MANAGE_MUNICIPALITIES',
      'VIEW_STATISTICS',
      'EXPORT_DATA',
      'MANAGE_INCIDENTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  MARSHAL: {
    description: 'Legacy Provincial role (kept for compatibility)',
    level: 55,
    permissions: [
      'CREATE_REPORT',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'VIEW_ALL_REPORTS',
      'VIEW_STATISTICS',
      'EXPORT_DATA',
      'MANAGE_INCIDENTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  MUNICIPAL_FIRE_MARSHAL: {
    description: 'Municipal Fire Marshal - final municipal reviewer before provincial routing',
    level: 40,
    permissions: [
      'CREATE_REPORT',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'VIEW_MUNICIPALITY_REPORTS',
      'VIEW_STATISTICS',
      'MANAGE_INCIDENTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  MUNICIPAL_CHIEF_IIS: {
    description: 'Municipal Chief IIS - reviews investigator submissions and requests corrections',
    level: 30,
    permissions: [
      'CREATE_REPORT',
      'VIEW_MUNICIPALITY_REPORTS',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'ADD_COMMENTS',
      'REQUEST_REVISIONS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  MUNICIPAL_CHIEF_OPERATION: {
    description: 'Municipal Chief Operation - receives municipal investigation reports',
    level: 35,
    permissions: [
      'VIEW_MUNICIPALITY_REPORTS',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'ADD_COMMENTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  PROVINCIAL_CHIEF_IIS: {
    description: 'Provincial Chief IIS - provincial reviewer for municipal endorsed reports',
    level: 100,
    permissions: [
      'CREATE_REPORT',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'VIEW_ALL_REPORTS',
      'MANAGE_USERS',
      'MANAGE_MUNICIPALITIES',
      'VIEW_STATISTICS',
      'EXPORT_DATA',
      'MANAGE_INCIDENTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  INVESTIGATOR: {
    description: 'Creates fire investigation reports',
    level: 10,
    permissions: [
      'CREATE_REPORT',
      'VIEW_OWN_REPORTS',
      'VIEW_MUNICIPALITY_REPORTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  CHIEF_INVESTIGATOR_IIS: {
    description: 'Legacy/alternate IIS role for compatibility',
    level: 30,
    permissions: [
      'CREATE_REPORT',
      'VIEW_ALL_REPORTS',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'ADD_COMMENTS',
      'REQUEST_REVISIONS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  ADMIN: {
    description: 'System Admin — full report tracking and workflow visibility',
    level: 115,
    permissions: [
      'VIEW_ALL_REPORTS',
      'TRACK_REPORT_WORKFLOW',
      'VIEW_STATISTICS',
      'MANAGE_USERS',
      'EXPORT_DATA',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  PROVINCIAL_CHIEF_INVESTIGATOR: {
    description: 'Reviews investigation reports at the provincial level',
    level: 50,
    permissions: [
      'CREATE_REPORT',
      'VIEW_ALL_REPORTS',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'ADD_COMMENTS',
      'VIEW_STATISTICS',
      'GENERATE_REPORTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  REGION_IIS: {
    description: 'Reviews reports at the regional level',
    level: 55,
    permissions: [
      'VIEW_ALL_REPORTS',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'ADD_COMMENTS',
      'VIEW_STATISTICS',
      'GENERATE_REPORTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  REGIONAL_CHIEF_OPERATION: {
    description: 'Reviews and monitors operational reports regionally',
    level: 60,
    permissions: [
      'CREATE_REPORT',
      'VIEW_ALL_REPORTS',
      'REVIEW_REPORT',
      'APPROVE_REPORT',
      'REJECT_REPORT',
      'ADD_COMMENTS',
      'MONITOR_INCIDENTS',
      'VIEW_STATISTICS',
      'GENERATE_REPORTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
  PIO: {
    description: 'Public Information Officer - accesses approved reports and statistics for dissemination',
    level: 25,
    permissions: [
      'VIEW_APPROVED_REPORTS',
      'VIEW_STATISTICS',
      'EXPORT_DATA',
      'GENERATE_PUBLIC_REPORTS',
      'RECEIVE_NOTIFICATIONS',
    ],
  },
};

// Benguet Municipalities
export const MUNICIPALITIES = [
  { name: 'Atok', code: 'ATOK' },
  { name: 'Bakun', code: 'BAKUN' },
  { name: 'Bokod', code: 'BOKOD' },
  { name: 'Buguias', code: 'BUGUIAS' },
  { name: 'Itogon', code: 'ITOGON' },
  { name: 'Kabayan', code: 'KABAYAN' },
  { name: 'Kapangan', code: 'KAPANGAN' },
  { name: 'Kibungan', code: 'KIBUNGAN' },
  { name: 'La Trinidad', code: 'LT' },
  { name: 'Mankayan', code: 'MANKAYAN' },
  { name: 'Sablan', code: 'SABLAN' },
  { name: 'Tuba', code: 'TUBA' },
  { name: 'Tublay', code: 'TUBLAY' },
];

export const NOTIFICATION_TYPES = {
  REPORT_SUBMITTED: 'REPORT_SUBMITTED',
  REPORT_APPROVED: 'REPORT_APPROVED',
  REPORT_RETURNED: 'REPORT_RETURNED',
  REPORT_OVERDUE: 'REPORT_OVERDUE',
  REPORT_TEXT_BLAST: 'REPORT_TEXT_BLAST',
  // To the investigator who sent a text blast: whether it was sent, and whether its emails got
  // out. In-app only — see IN_APP_ONLY_NOTIFICATION_TYPES.
  TEXT_BLAST_STATUS: 'TEXT_BLAST_STATUS',
  REPORT_SPOT_OVERDUE: 'REPORT_SPOT_OVERDUE',
  REPORT_PROGRESS_OVERDUE: 'REPORT_PROGRESS_OVERDUE',
  REPORT_DEADLINE_WARNING: 'REPORT_DEADLINE_WARNING',
  DIRECTIVE_RECEIVED: 'DIRECTIVE_RECEIVED',
  DIRECTIVE_UPDATED: 'DIRECTIVE_UPDATED',
  // To admins: someone without an (active) account asked for access from the login page.
  ACCESS_REQUEST: 'ACCESS_REQUEST',
  // To the Fire Marshal: an investigator marked themselves on leave/unavailable/called in.
  DUTY_STATUS_CHANGED: 'DUTY_STATUS_CHANGED',
  // To the Municipal Chief IIS: an investigator asks to reopen a finalized Final report, or to
  // add a co-investigator (lib/report-requests.js). And back to the investigator(s): the decision.
  REPORT_REQUEST: 'REPORT_REQUEST',
  REPORT_REQUEST_DECIDED: 'REPORT_REQUEST_DECIDED',
};

// Window event a page fires after an action that creates notifications for the current user, so
// the header bell (components/common/Header.jsx) refreshes at once instead of on its next poll.
export const NOTIFICATIONS_CHANGED_EVENT = 'firetrack:notifications-changed';

// Notification types lib/prisma.js does not also send as an email.
export const IN_APP_ONLY_NOTIFICATION_TYPES = [NOTIFICATION_TYPES.TEXT_BLAST_STATUS];

// Messages and report assignments a Municipal Fire Marshal sends to the investigators of their
// own municipality (see /api/directives and /municipal/marshal/team).
export const DIRECTIVE_KINDS = {
  MESSAGE: 'MESSAGE',
  ASSIGNMENT: 'ASSIGNMENT',
};

export const DIRECTIVE_STATUS = {
  PENDING: 'PENDING',
  ACKNOWLEDGED: 'ACKNOWLEDGED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

// The report forms a Fire Marshal can assign, mapped to the form that starts each one. Only the
// reports that open a case: the Progress and Final reports follow from the Spot report.
export const ASSIGNABLE_REPORT_TYPES = {
  SPOT_INVESTIGATION: { label: 'Spot Investigation', path: '/municipal/reports/spot' },
  MDFIR: { label: 'MDFIR', path: '/municipal/reports/mdfir' },
};

// Labels for every report type an assignment may name (older assignments included).
export const ASSIGNMENT_LABELS = {
  SPOT_INVESTIGATION: 'Spot Investigation',
  MDFIR: 'MDFIR',
  PROGRESS_INVESTIGATION: 'Progress Investigation',
  FINAL_INVESTIGATION: 'Final Investigation',
};

// An investigator counts as "online" if their dashboard checked in within this window. The header
// polls notifications every 30s while the tab is visible, and that poll bumps lastSeenAt.
export const ONLINE_WINDOW_MS = 2 * 60 * 1000;

// Follow-up SLA windows for the Spot -> Progress/Final case workflow.
// See lib/check-overdue-reports.js for how these are applied.
// Report periods. The Spot report is due within 24 hours of the fire. The Progress report is due
// 7 to 15 days after the Spot report's final approval (delayed after 15); the Final report 30 to
// 45 days after the Progress report's (or the Spot report's, when Progress was skipped).
export const DEADLINES = {
  SPOT_OVERDUE_HOURS: 24,
  PROGRESS_DUE_DAYS: 7,
  PROGRESS_OVERDUE_DAYS: 15,
  FINAL_WARNING_DAYS: 30,
  FINAL_OVERDUE_DAYS: 45,
};

// The dashboard each role lands on after login (or after refreshing on a route it doesn't own)
// Roles allowed to load the dashboard data (monitoring board + analytics). Every role whose home
// is /provincial must be in here — otherwise its own landing page 403s on load. Investigators are
// the only role without dashboard access.
export const DASHBOARD_VIEWER_ROLES = Object.values(ROLES).filter((role) => role !== ROLES.INVESTIGATOR);

export const ROLE_HOME_PATH = {
  MARSHAL: '/provincial',
  PROVINCIAL_CHIEF_IIS: '/provincial',
  INVESTIGATOR: '/municipal',
  MUNICIPAL_CHIEF_IIS: '/municipal/chief',
  MUNICIPAL_CHIEF_OPERATION: '/municipal/chief',
  MUNICIPAL_FIRE_MARSHAL: '/municipal/marshal',
  CHIEF_INVESTIGATOR_IIS: '/provincial',
  PROVINCIAL_CHIEF_INVESTIGATOR: '/provincial',
  REGION_IIS: '/provincial',
  REGIONAL_CHIEF_OPERATION: '/provincial',
  PIO: '/provincial',
  ADMIN: '/provincial',
  SUPER_ADMIN: '/provincial',
};

// The shared Reports archive of finally-approved reports. Unlike every other dashboard section
// this one is not owned by a single tier, so it lives at its own top-level path and is opened to
// the three roles below. lib/report-access.js imports this same list to enforce it server-side,
// so a role added here gets the nav link, the route, and the API in one edit.
export const APPROVED_REPORTS_PATH = '/reports';

export const APPROVED_REPORTS_ROLES = [
  ROLES.PROVINCIAL_CHIEF_IIS,
  ROLES.MUNICIPAL_FIRE_MARSHAL,
  ROLES.MUNICIPAL_CHIEF_IIS,
];

export const canViewApprovedReports = (role) => APPROVED_REPORTS_ROLES.includes(role);

// Report Archive (/archive): finished reports — every report that cleared final approval.
// Read-only. Investigators see their own, municipal reviewers their municipality's, provincial
// reviewers and admins all of them (GET /api/reports?view=approved). Earlier versions of revised
// reports are shown inside each report under Revision history (lib/archive.js). Reviewer roles mirror lib/report-access.js (which imports this file,
// so it can't be imported here).
export const ARCHIVE_PATH = '/archive';

export const ARCHIVE_ROLES = [
  ROLES.INVESTIGATOR,
  ROLES.MUNICIPAL_CHIEF_IIS,
  ROLES.MUNICIPAL_CHIEF_OPERATION,
  ROLES.MUNICIPAL_FIRE_MARSHAL,
  ROLES.PROVINCIAL_CHIEF_IIS,
  ROLES.MARSHAL,
  ROLES.CHIEF_INVESTIGATOR_IIS,
  ROLES.ADMIN,
  ROLES.SUPER_ADMIN,
];

export const canViewArchive = (role) => ARCHIVE_ROLES.includes(role);

// Whether a given pathname belongs to the dashboard section a role is allowed to view.
// Used to bounce a signed-in user back to their own dashboard if the URL they're on
// (e.g. left over from a previous session in the same browser) belongs to a different role.
export function isRouteAllowedForRole(role, pathname) {
  // The shared archive is reachable from several tiers at once, so it's checked ahead of the
  // per-tier prefixes rather than repeated inside each of their cases.
  if (pathname.startsWith(APPROVED_REPORTS_PATH)) {
    return canViewApprovedReports(role);
  }
  if (pathname.startsWith(ARCHIVE_PATH)) {
    return canViewArchive(role);
  }

  switch (role) {
    case 'INVESTIGATOR':
      return pathname === '/municipal' || pathname.startsWith('/municipal/reports');
    case 'MUNICIPAL_CHIEF_IIS':
    case 'MUNICIPAL_CHIEF_OPERATION':
      return pathname.startsWith('/municipal/chief');
    case 'MUNICIPAL_FIRE_MARSHAL':
      return pathname.startsWith('/municipal/marshal');
    case 'ADMIN':
    case 'SUPER_ADMIN':
      return pathname.startsWith('/provincial') || pathname.startsWith('/admin');
    case 'MARSHAL':
    case 'PROVINCIAL_CHIEF_IIS':
    case 'CHIEF_INVESTIGATOR_IIS':
    case 'PROVINCIAL_CHIEF_INVESTIGATOR':
    case 'REGION_IIS':
    case 'REGIONAL_CHIEF_OPERATION':
    case 'PIO':
      return pathname.startsWith('/provincial');
    default:
      return false;
  }
}

// BFP ranks (RA 9263 as amended by RA 11589), lowest to highest, grouped the way the rank
// dropdown (components/common/RankSelect.jsx) shows them. The full title is what gets stored.
export const BFP_RANK_GROUPS = [
  {
    label: 'Fire Officers',
    ranks: [
      { value: 'Fire Officer I', abbr: 'FO1' },
      { value: 'Fire Officer II', abbr: 'FO2' },
      { value: 'Fire Officer III', abbr: 'FO3' },
      { value: 'Senior Fire Officer I', abbr: 'SFO1' },
      { value: 'Senior Fire Officer II', abbr: 'SFO2' },
      { value: 'Senior Fire Officer III', abbr: 'SFO3' },
      { value: 'Senior Fire Officer IV', abbr: 'SFO4' },
    ],
  },
  {
    label: 'Commissioned Officers',
    ranks: [
      { value: 'Fire Inspector', abbr: 'FINSP' },
      { value: 'Fire Senior Inspector', abbr: 'FSINSP' },
      { value: 'Fire Chief Inspector', abbr: 'FCINSP' },
      { value: 'Fire Superintendent', abbr: 'FSUPT' },
      { value: 'Fire Senior Superintendent', abbr: 'FSSUPT' },
      { value: 'Fire Chief Superintendent', abbr: 'FCSUPT' },
      { value: 'Fire Director', abbr: 'FDIR' },
    ],
  },
  {
    label: 'Others',
    ranks: [
      { value: 'Non-Uniformed Personnel', abbr: 'NUP' },
      { value: 'Administrator', abbr: '' },
    ],
  },
];

export const BFP_RANKS = BFP_RANK_GROUPS.flatMap((group) => group.ranks.map((rank) => rank.value));

// Supporting documents an investigator can attach to a Spot/Progress/Final report next to the
// report itself (attachments tagged kind: 'SUPPORTING' with one of these as docType).
export const SUPPORTING_DOC_TYPES = [
  'Fire Incident Certificate',
  'Specimen / Laboratory Result',
  'Chemical Analysis',
  'Electrical Analysis',
  'Fire Debris Analysis',
  'Gas or Fuel Analysis',
  'Explosive Residue Examination',
  'Sketch / Diagram',
  'Photograph',
  'Explanation Report',
  'Other Supporting Document',
];

// Attachments are one JSON list per report: the report file(s) themselves have no kind; EMS
// reports are kind 'EMS'; supporting documents kind 'SUPPORTING' (+ docType).
export const isMainAttachment = (attachment) => !attachment?.kind;

// Max files on one report (report files + EMS + supporting documents).
export const MAX_REPORT_ATTACHMENTS = 20;

// Reduces a client-supplied attachment's kind/docType to the known values.
export const attachmentKindFields = (attachment) => {
  if (attachment?.kind === 'EMS') return { kind: 'EMS' };
  // The signed Explanation Report (PDF) for a late submission.
  if (attachment?.kind === 'EXPLANATION') return { kind: 'EXPLANATION' };
  if (attachment?.kind === 'SUPPORTING') {
    return {
      kind: 'SUPPORTING',
      docType: SUPPORTING_DOC_TYPES.includes(attachment.docType) ? attachment.docType : 'Other Supporting Document',
    };
  }
  return {};
};

