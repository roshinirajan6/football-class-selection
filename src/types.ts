export type UserRole = 'player' | 'parent' | 'coach' | 'admin';

export type CompetencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export const LEVEL_RANK: Record<CompetencyLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export type CreditType = 'class' | 'games';

export type PlayerStatus = 'active' | 'blocked' | 'archived' | 'closed';

export type AccountStatus = 'active' | 'inactive' | 'closed';

export type SexOption = 'Prefer not to say' | 'Male' | 'Female';

export interface Account {
  id: string;
  email: string; // lowercase unique
  passwordHash: string; // simulated salted hash in prototype
  role: UserRole;
  name: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  status: AccountStatus;
  failedLoginAttempts: number;
  lockedUntil?: string;
  lastActivityAt: string;
  createdAt: string;
}

export interface PlayerProfile {
  id: string;
  accountId: string;
  name: string;
  dob: string; // YYYY-MM-DD
  sex: SexOption;
  phone: string;
  emergencyContact: string;
  photoUrl?: string;
  healthConditions: string;
  competencyLevel: CompetencyLevel;
  proposedLevel?: CompetencyLevel;
  assessmentUsedSessionId?: string;
  status: PlayerStatus;
  takeoverInvitedAt?: string;
  lastClassAttendedAt?: string;
}

export interface HealthUpdateLog {
  id: string;
  playerId: string;
  conditionText: string;
  updatedBy: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  creditType: CreditType;
  active: boolean;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  active: boolean;
}

export interface FootballClass {
  id: string;
  name: string;
  categoryId: string;
  requiredLevel: CompetencyLevel;
  description: string;
  assignedCoachIds: string[];
  defaultVenueId: string;
  defaultCapacity: number;
  archived?: boolean;
}

export type SessionStatus = 'scheduled' | 'cancelled' | 'completed';

export interface Session {
  id: string;
  classId: string;
  date: string; // YYYY-MM-DD (SGT)
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  venueId: string;
  capacity: number;
  coachIds: string[];
  status: SessionStatus;
  cancelReason?: string;
}

export type PackageKind = 'credits' | 'trial';

export interface PackageType {
  id: string;
  name: string;
  kind: PackageKind;
  creditType: CreditType;
  credits: number;
  priceSgd: number;
  active: boolean;
}

export type PlayerPackageStatus = 'active' | 'frozen' | 'expired' | 'used_up';

export interface PlayerPackage {
  id: string;
  playerId: string;
  packageTypeId: string;
  name: string;
  kind: PackageKind;
  creditType: CreditType;
  totalCredits: number;
  creditsLeft: number; // excludes held? No, PRD P4 says "2 credits left · 1 tied to a booking · 2 used" -> creditsLeft is remaining unspent credits, or remaining including held? Let's keep creditsLeft = unbooked credits available to spend, OR creditsRemainingAfterConfirmed = creditsLeft. Let's make creditsLeft = available unbooked credits, and compute tiedToBooking from confirmed future bookings! Wait: in P1: "2 Class, 3 Games, 1 more held for 8 Dec", and in P4: "2 credits left · 1 tied to a booking · 2 used" -> 2 + 1 + 2 = 5! That means `creditsLeft` is AVAILABLE unbooked credits, `tiedToBooking` is confirmed future bookings using this package, and `used` is attended/forfeited bookings! That math (2 + 1 + 2 = 5) is crystal clear!
  priceSgd: number;
  purchaseDate: string; // YYYY-MM-DD
  firstClassDate: string | null; // YYYY-MM-DD (first attended or no-show date)
  expiryDate: string; // YYYY-MM-DD
  isProvisionalExpiry: boolean;
  freezeDaysTotal: number;
  freezeStartDate?: string;
  freezeEndDate?: string;
  status: PlayerPackageStatus;
  previousStatusBeforeBlock?: PlayerPackageStatus;
}

export type FreezeRequestStatus = 'pending' | 'approved' | 'declined';

export interface PackageFreezeRequest {
  id: string;
  playerPackageId: string;
  playerId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  medicalCertName: string;
  medicalCertDataUrl?: string;
  status: FreezeRequestStatus;
  requestedBy: string;
  decidedBy?: string;
  decidedAt?: string;
}

export type PaymentMethod = 'PayNow' | 'Card';

export interface Payment {
  id: string;
  playerId: string;
  playerPackageId: string;
  packageTypeId: string;
  amountSgd: number;
  method: PaymentMethod;
  reference: string;
  recordedBy: string;
  receiptNumber: string;
  receiptSentAt: string;
}

export interface PendingPaymentSubmission {
  id: string;
  playerId: string;
  packageTypeId: string;
  method: PaymentMethod;
  amountSgd: number;
  reference: string;
  submittedAt: string;
  status: 'pending' | 'recorded';
}

export type BookingStatus =
  | 'confirmed'
  | 'cancelled'
  | 'late_cancelled'
  | 'cancelled_by_academy';

export type BookedByRole = 'self' | 'parent' | 'coach' | 'admin';

export interface Booking {
  id: string;
  playerId: string;
  sessionId: string;
  packageId: string;
  bookedBy: BookedByRole;
  bookedByName: string;
  isAssessment: boolean;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt?: string;
  cancelNote?: string;
}

export type AttendanceStatus = 'present' | 'late' | 'absent';

export interface AttendanceRecord {
  id: string;
  bookingId: string;
  sessionId: string;
  playerId: string;
  status: AttendanceStatus;
  method: 'manual' | 'photo';
  markedBy: string;
  verifiedBy?: string;
  markedAt: string;
}

export type AppealStatus = 'pending' | 'approved' | 'rejected';

export interface CompetencyAppeal {
  id: string;
  playerId: string;
  currentLevel: CompetencyLevel;
  requestedLevel: CompetencyLevel;
  reason: string;
  status: AppealStatus;
  decidedBy?: string;
  coachNote?: string;
  createdAt: string;
  decidedAt?: string;
}

export interface CompetencyChangeLog {
  id: string;
  playerId: string;
  oldLevel: CompetencyLevel;
  newLevel: CompetencyLevel;
  source: 'appeal' | 'manual' | 'first_class_assessment';
  changedBy: string;
  note: string;
  timestamp: string;
}

export type ConsentDocType =
  | 'privacy_policy'
  | 'risk_acknowledgement'
  | 'health_declaration'
  | 'parental_consent'
  | 'marketing';

export interface ConsentRecord {
  id: string;
  accountId: string;
  playerId: string;
  documentType: ConsentDocType;
  version: string;
  accepted: boolean;
  acceptedBy: string;
  acceptedAt: string;
  device: string;
}

export type PdpaRequestType = 'access' | 'correction' | 'withdrawal' | 'deletion';

export interface PdpaRequest {
  id: string;
  accountId: string;
  playerId: string;
  type: PdpaRequestType;
  details: string;
  status: 'open' | 'completed';
  createdAt: string;
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNote?: string;
}

export interface EmailNotification {
  id: string;
  toEmail: string;
  subject: string;
  body: string;
  category:
    | 'booking'
    | 'cancellation'
    | 'amendment'
    | 'session_cancelled'
    | 'appeal'
    | 'level_change'
    | 'freeze'
    | 'receipt'
    | 'expiry_reminder'
    | 'verification';
  sentAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  target: string;
  details: string;
  timestamp: string;
}

export interface BookingCheckStep {
  rule: 'BR-1' | 'BR-2' | 'BR-3' | 'BR-4' | 'BR-5' | 'BR-6';
  label: string;
  passed: boolean;
  failMessage?: string;
  actionLabel?: string;
  actionTarget?: 'profile' | 'packages' | 'appeal' | 'sessions' | 'bookings' | 'verify';
}

export interface BookingEvaluation {
  eligible: boolean;
  steps: BookingCheckStep[];
  selectedPackage: PlayerPackage | null;
  isAssessmentBooking: boolean;
  firstFailedStep: BookingCheckStep | null;
}

export interface AcademyState {
  currentNowIso: string; // SGT reference clock
  currentAccountId: string | null;
  selectedChildId: string | null;
  accounts: Account[];
  players: PlayerProfile[];
  healthLogs: HealthUpdateLog[];
  categories: Category[];
  venues: Venue[];
  classes: FootballClass[];
  sessions: Session[];
  packageTypes: PackageType[];
  playerPackages: PlayerPackage[];
  freezeRequests: PackageFreezeRequest[];
  payments: Payment[];
  pendingPayments: PendingPaymentSubmission[];
  bookings: Booking[];
  attendance: AttendanceRecord[];
  appeals: CompetencyAppeal[];
  competencyLogs: CompetencyChangeLog[];
  consents: ConsentRecord[];
  pdpaRequests: PdpaRequest[];
  emails: EmailNotification[];
  auditLogs: AuditLogEntry[];
}
