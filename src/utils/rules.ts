import {
  AcademyState,
  BookingCheckStep,
  BookingEvaluation,
  CompetencyLevel,
  CreditType,
  LEVEL_RANK,
  PlayerPackage,
  PlayerProfile,
  Session,
} from '../types';

export const APP_REFERENCE_NOW_ISO = '2026-12-04T15:30:00+08:00';
export const CURRENT_YEAR = 2026;

export function getAgeByBirthYear(dob: string, referenceYear = CURRENT_YEAR): number {
  const year = parseInt(dob.slice(0, 4), 10);
  if (Number.isNaN(year)) return 0;
  return referenceYear - year;
}

export function addMonthsToDateStr(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const targetMonth = date.getUTCMonth() + months;
  date.setUTCMonth(targetMonth);
  // Clamp month overflow (e.g. Jan 31 + 1 month -> Feb 28)
  if (date.getUTCMonth() !== ((targetMonth % 12) + 12) % 12) {
    date.setUTCDate(0);
  }
  return date.toISOString().slice(0, 10);
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

export function diffDays(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function calculatePackageExpiry(
  purchaseDate: string,
  firstClassDate: string | null,
  kind: 'credits' | 'trial',
  freezeDaysTotal = 0
): { expiryDate: string; isProvisionalExpiry: boolean } {
  if (kind === 'trial') {
    const base = addMonthsToDateStr(purchaseDate, 1);
    return {
      expiryDate: freezeDaysTotal > 0 ? addDaysToDateStr(base, freezeDaysTotal) : base,
      isProvisionalExpiry: false,
    };
  }
  const fourMonthsFromPurchase = addMonthsToDateStr(purchaseDate, 4);
  if (!firstClassDate) {
    return {
      expiryDate:
        freezeDaysTotal > 0
          ? addDaysToDateStr(fourMonthsFromPurchase, freezeDaysTotal)
          : fourMonthsFromPurchase,
      isProvisionalExpiry: true,
    };
  }
  const threeMonthsFromFirst = addMonthsToDateStr(firstClassDate, 3);
  const baseExpiry =
    threeMonthsFromFirst < fourMonthsFromPurchase
      ? threeMonthsFromFirst
      : fourMonthsFromPurchase;
  return {
    expiryDate:
      freezeDaysTotal > 0 ? addDaysToDateStr(baseExpiry, freezeDaysTotal) : baseExpiry,
    isProvisionalExpiry: false,
  };
}

export function getSessionStartMs(session: Session): number {
  return new Date(`${session.date}T${session.startTime}:00+08:00`).getTime();
}

export function getSessionEndMs(session: Session): number {
  return new Date(`${session.date}T${session.endTime}:00+08:00`).getTime();
}

export function hoursUntilSession(session: Session, nowIso: string): number {
  const nowMs = new Date(nowIso).getTime();
  return (getSessionStartMs(session) - nowMs) / (1000 * 60 * 60);
}

export function hoursSinceSessionEnd(session: Session, nowIso: string): number {
  const nowMs = new Date(nowIso).getTime();
  return (nowMs - getSessionEndMs(session)) / (1000 * 60 * 60);
}

export function checkSessionsOverlap(a: Session, b: Session): boolean {
  if (a.date !== b.date) return false;
  return a.startTime < b.endTime && b.startTime < a.endTime;
}

export function getSessionPlacesBooked(state: AcademyState, sessionId: string): number {
  return state.bookings.filter(
    (b) => b.sessionId === sessionId && b.status === 'confirmed'
  ).length;
}

export function getEligiblePackageForSession(
  packages: PlayerPackage[],
  creditType: CreditType,
  sessionDate: string
): PlayerPackage | null {
  const matching = packages
    .filter(
      (pkg) =>
        pkg.status === 'active' &&
        pkg.creditType === creditType &&
        pkg.creditsLeft > 0 &&
        pkg.expiryDate >= sessionDate
    )
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  return matching[0] ?? null;
}

export function hasRequiredConsents(state: AcademyState, player: PlayerProfile): boolean {
  const age = getAgeByBirthYear(player.dob);
  const playerConsents = state.consents.filter(
    (c) => c.playerId === player.id && c.accepted
  );
  const types = new Set(playerConsents.map((c) => c.documentType));
  const baseOk =
    types.has('privacy_policy') &&
    types.has('risk_acknowledgement') &&
    types.has('health_declaration');
  if (!baseOk) return false;
  if (age >= 14 && age <= 17 && !types.has('parental_consent')) return false;
  return true;
}

export function canBookAsAssessment(
  player: PlayerProfile,
  requiredLevel: CompetencyLevel,
  creditType: CreditType
): boolean {
  if (!player.proposedLevel) return false;
  if (player.assessmentUsedSessionId) return false;
  if (creditType !== 'class' && LEVEL_RANK[player.proposedLevel] < LEVEL_RANK[requiredLevel]) {
    return false;
  }
  return LEVEL_RANK[player.proposedLevel] >= LEVEL_RANK[requiredLevel];
}

export function evaluateBookingChecks(
  state: AcademyState,
  playerId: string,
  sessionId: string,
  options: {
    bypass24hCutoff?: boolean;
    ignoreBookingId?: string; // used during Amend
  } = {}
): BookingEvaluation {
  const player = state.players.find((p) => p.id === playerId);
  const account = player
    ? state.accounts.find((a) => a.id === player.accountId)
    : undefined;
  const session = state.sessions.find((s) => s.id === sessionId);
  const cls = session ? state.classes.find((c) => c.id === session.classId) : undefined;
  const category = cls
    ? state.categories.find((cat) => cat.id === cls.categoryId)
    : undefined;

  if (!player || !account || !session || !cls || !category) {
    return {
      eligible: false,
      steps: [],
      selectedPackage: null,
      isAssessmentBooking: false,
      firstFailedStep: null,
    };
  }

  const creditLabel = category.creditType === 'class' ? 'Class' : 'Games';

  // BR-1: Email verified, consents current, account/player active
  const br1Passed =
    account.emailVerified &&
    hasRequiredConsents(state, player) &&
    player.status === 'active' &&
    account.status === 'active';

  const br1: BookingCheckStep = {
    rule: 'BR-1',
    label: 'Email verified, consents current',
    passed: br1Passed,
    failMessage: !account.emailVerified
      ? 'Verify your email or accept the latest consents.'
      : player.status !== 'active'
        ? `Your player profile is currently ${player.status}. Contact the academy.`
        : 'Please accept all required PDPA and safety consents.',
    actionLabel: !account.emailVerified ? 'Verify email' : 'Review consents',
    actionTarget: !account.emailVerified ? 'verify' : 'profile',
  };

  // BR-2: Valid package of right credit type covering session date
  const playerPackages = state.playerPackages.filter((p) => p.playerId === player.id);
  const selectedPackage = getEligiblePackageForSession(
    playerPackages,
    category.creditType,
    session.date
  );
  const hasAnyActiveOfType = playerPackages.some(
    (p) => p.status === 'active' && p.creditType === category.creditType && p.creditsLeft > 0
  );
  const hasFrozenOfType = playerPackages.some(
    (p) => p.status === 'frozen' && p.creditType === category.creditType && p.creditsLeft > 0
  );

  const br2: BookingCheckStep = {
    rule: 'BR-2',
    label: `Valid ${creditLabel} package covering ${formatShortDate(session.date)}`,
    passed: Boolean(selectedPackage),
    failMessage: hasFrozenOfType && !hasAnyActiveOfType
      ? `Your ${creditLabel} package is currently frozen for injury.`
      : hasAnyActiveOfType
        ? `Your ${creditLabel} credits expire before ${formatShortDate(session.date)}.`
        : `You need a valid ${creditLabel} package for this date.`,
    actionLabel: 'Buy or renew',
    actionTarget: 'packages',
  };

  // BR-3: Competency level meets class level (or BR-16 one-time proposed-level assessment)
  const normalLevelOk =
    LEVEL_RANK[player.competencyLevel] >= LEVEL_RANK[cls.requiredLevel];
  const assessmentOk =
    !normalLevelOk && canBookAsAssessment(player, cls.requiredLevel, category.creditType);

  const br3: BookingCheckStep = {
    rule: 'BR-3',
    label: `Level: ${cls.requiredLevel} or higher`,
    passed: normalLevelOk || assessmentOk,
    failMessage: `${cls.requiredLevel} level required.`,
    actionLabel: 'Appeal my level',
    actionTarget: 'appeal',
  };

  // BR-4: Place left & not already booked
  const alreadyBookedThisSession = state.bookings.some(
    (b) =>
      b.id !== options.ignoreBookingId &&
      b.playerId === player.id &&
      b.sessionId === session.id &&
      b.status === 'confirmed'
  );
  const placesBooked = getSessionPlacesBooked(state, session.id);
  const placeAvailable =
    session.status === 'scheduled' &&
    placesBooked < session.capacity &&
    !alreadyBookedThisSession;

  const br4: BookingCheckStep = {
    rule: 'BR-4',
    label: 'Place available',
    passed: placeAvailable,
    failMessage: alreadyBookedThisSession
      ? 'You are already booked into this session.'
      : session.status === 'cancelled'
        ? 'This session was cancelled by the academy.'
        : 'This session is full.',
    actionLabel: alreadyBookedThisSession ? 'View my bookings' : 'Pick another',
    actionTarget: alreadyBookedThisSession ? 'bookings' : 'sessions',
  };

  // BR-5: No overlapping booking
  const conflictingBooking = state.bookings.find((b) => {
    if (b.id === options.ignoreBookingId) return false;
    if (b.playerId !== player.id || b.status !== 'confirmed') return false;
    if (b.sessionId === session.id) return false;
    const other = state.sessions.find((s) => s.id === b.sessionId);
    return other ? checkSessionsOverlap(session, other) : false;
  });
  const conflictingSession = conflictingBooking
    ? state.sessions.find((s) => s.id === conflictingBooking.sessionId)
    : undefined;
  const conflictingClass = conflictingSession
    ? state.classes.find((c) => c.id === conflictingSession.classId)
    : undefined;

  const br5: BookingCheckStep = {
    rule: 'BR-5',
    label: 'No overlapping booking',
    passed: !conflictingBooking,
    failMessage: conflictingSession
      ? `This clashes with ${conflictingClass?.name ?? 'another session'}, ${formatShortDate(conflictingSession.date)}, ${formatTime12h(conflictingSession.startTime)}.`
      : undefined,
    actionLabel: 'View that booking',
    actionTarget: 'bookings',
  };

  // BR-6: At least 24 hours before start
  const hoursLeft = hoursUntilSession(session, state.currentNowIso);
  const br6Passed = options.bypass24hCutoff ? hoursLeft > -1 : hoursLeft >= 24;

  const br6: BookingCheckStep = {
    rule: 'BR-6',
    label: 'At least 24 hours before start',
    passed: br6Passed,
    failMessage: 'Booking closed: the session starts within 24 hours.',
    actionLabel: 'Pick a later session',
    actionTarget: 'sessions',
  };

  const steps = [br1, br2, br3, br4, br5, br6];
  const firstFailedStep = steps.find((s) => !s.passed) ?? null;

  return {
    eligible: firstFailedStep === null,
    steps,
    selectedPackage,
    isAssessmentBooking: assessmentOk,
    firstFailedStep,
  };
}

export function formatShortDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00+08:00`);
  return date.toLocaleDateString('en-SG', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Singapore',
  });
}

export function formatDayDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00+08:00`);
  return date.toLocaleDateString('en-SG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Singapore',
  });
}

export function formatFullDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00+08:00`);
  return date.toLocaleDateString('en-SG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Singapore',
  });
}

export function formatWeekdayShort(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00+08:00`);
  return date.toLocaleDateString('en-SG', {
    weekday: 'short',
    timeZone: 'Asia/Singapore',
  });
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function formatTimeRange12h(start: string, end: string): string {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const sSuffix = sh >= 12 ? 'PM' : 'AM';
  const eSuffix = eh >= 12 ? 'PM' : 'AM';
  const sh12 = sh % 12 === 0 ? 12 : sh % 12;
  const eh12 = eh % 12 === 0 ? 12 : eh % 12;
  const sPart = `${sh12}:${String(sm).padStart(2, '0')}`;
  const ePart = `${eh12}:${String(em).padStart(2, '0')} ${eSuffix}`;
  if (sSuffix === eSuffix) {
    return `${sPart}–${ePart}`;
  }
  return `${sPart} ${sSuffix}–${ePart}`;
}

export function getFreeCancelDeadlineLabel(session: Session): string {
  const startMs = getSessionStartMs(session);
  const deadline = new Date(startMs - 24 * 60 * 60 * 1000);
  return deadline.toLocaleString('en-SG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Singapore',
  });
}

export function isTrialEligible(state: AcademyState, player: PlayerProfile): boolean {
  const normalizedName = player.name.trim().toLowerCase();
  const matchingPlayerIds = state.players
    .filter(
      (p) => p.name.trim().toLowerCase() === normalizedName && p.dob === player.dob
    )
    .map((p) => p.id);

  const hadTrialBefore = state.playerPackages.some(
    (pkg) => matchingPlayerIds.includes(pkg.playerId) && pkg.kind === 'trial'
  );
  const hadAnyPackageOrBooking =
    state.playerPackages.some((pkg) => matchingPlayerIds.includes(pkg.playerId)) ||
    state.bookings.some((b) => matchingPlayerIds.includes(b.playerId));

  return !hadTrialBefore && !hadAnyPackageOrBooking;
}
