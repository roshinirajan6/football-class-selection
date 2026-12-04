import React, { createContext, useContext, useEffect, useState } from 'react';
import { createInitialAcademyState } from '../data/seed';
import {
  AcademyState,
  Account,
  AttendanceStatus,
  BookedByRole,
  CompetencyLevel,
  CreditType,
  LEVEL_RANK,
  PackageKind,
  PaymentMethod,
  PdpaRequestType,
  PlayerPackage,
  PlayerProfile,
  PlayerStatus,
  SexOption,
} from '../types';
import {
  addDaysToDateStr,
  calculatePackageExpiry,
  checkSessionsOverlap,
  diffDays,
  evaluateBookingChecks,
  formatDayDate,
  formatTime12h,
  getAgeByBirthYear,
  getEligiblePackageForSession,
  hoursSinceSessionEnd,
  hoursUntilSession,
} from '../utils/rules';

const STORAGE_KEY = 'springleaf_phoenix_academy_v1';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface ActionResult {
  ok: boolean;
  message: string;
}

interface AcademyContextValue {
  state: AcademyState;
  currentAccount: Account | null;
  activePlayer: PlayerProfile | null;
  parentChildren: PlayerProfile[];
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastNotice['type'], title: string, message?: string) => void;
  setSelectedChild: (playerId: string) => void;
  switchDemoAccount: (accountId: string) => void;
  loginWithEmail: (
    email: string,
    password: string,
    twoFactorCode?: string
  ) => ActionResult & { needs2FA?: boolean };
  logout: () => void;
  signupAccount: (payload: {
    email: string;
    password: string;
    playerName: string;
    dob: string;
    sex: SexOption;
    phone: string;
    emergencyContact: string;
    photoUrl?: string;
    healthConditions: string;
    proposedLevel?: CompetencyLevel;
    consents: {
      privacyPolicy: boolean;
      riskAcknowledgement: boolean;
      healthDeclaration: boolean;
      parentalConsent: boolean;
      marketing: boolean;
    };
  }) => ActionResult;
  addChildToParent: (payload: {
    playerName: string;
    dob: string;
    sex: SexOption;
    phone: string;
    emergencyContact: string;
    photoUrl?: string;
    healthConditions: string;
    proposedLevel?: CompetencyLevel;
    parentalConsent: boolean;
  }) => ActionResult;
  verifyEmail: (accountId: string) => void;
  resendVerificationEmail: (accountId: string) => void;
  inviteChildTakeover: (playerId: string) => ActionResult;
  bookSession: (
    playerId: string,
    sessionId: string,
    bookedBy: BookedByRole,
    actorName: string,
    bypass24hCutoff?: boolean
  ) => ActionResult;
  cancelBooking: (
    bookingId: string,
    actorRole: BookedByRole,
    actorName: string
  ) => ActionResult;
  amendBooking: (bookingId: string, newSessionId: string) => ActionResult;
  submitPendingPayment: (
    playerId: string,
    packageTypeId: string,
    method: PaymentMethod,
    reference: string
  ) => ActionResult;
  updatePlayerDetails: (
    playerId: string,
    details: { name: string; phone: string; emergencyContact: string; photoUrl?: string },
    actorName?: string
  ) => ActionResult;
  updateHealthNotes: (playerId: string, healthConditions: string, updatedBy: string) => void;
  submitAppeal: (
    playerId: string,
    requestedLevel: CompetencyLevel,
    reason: string
  ) => ActionResult;
  submitFreezeRequest: (payload: {
    playerId: string;
    playerPackageId: string;
    startDate: string;
    endDate: string;
    reason: string;
    medicalCertName: string;
    medicalCertDataUrl?: string;
    requestedBy: string;
  }) => ActionResult;
  toggleMarketingConsent: (playerId: string, accepted: boolean) => void;
  createPdpaRequest: (playerId: string, type: PdpaRequestType, details: string) => void;
  logHealthView: (actorName: string, playerName: string, sessionName: string) => void;
  markAttendance: (
    sessionId: string,
    bookingId: string,
    status: AttendanceStatus,
    markedBy: string,
    isAdminOverride?: boolean
  ) => ActionResult;
  decideAppeal: (
    appealId: string,
    approved: boolean,
    coachNote: string,
    decidedBy: string
  ) => ActionResult;
  decideAssessment: (
    playerId: string,
    approved: boolean,
    note: string,
    decidedBy: string
  ) => ActionResult;
  changePlayerLevel: (
    playerId: string,
    newLevel: CompetencyLevel,
    note: string,
    changedBy: string
  ) => ActionResult;
  cancelSessionForWeather: (
    sessionId: string,
    reason: string,
    actorName: string
  ) => ActionResult;
  saveClass: (payload: {
    id?: string;
    name: string;
    categoryId: string;
    requiredLevel: CompetencyLevel;
    description: string;
    defaultVenueId: string;
    defaultCapacity: number;
    assignedCoachIds: string[];
    actorName: string;
  }) => ActionResult;
  createSessions: (payload: {
    classId: string;
    mode: 'single' | 'weekly';
    firstDate: string;
    repeatUntil?: string;
    startTime: string;
    endTime: string;
    skipDatesRaw?: string;
    venueId: string;
    capacity: number;
    coachOverrideId?: string;
  }) => ActionResult;
  deleteSession: (sessionId: string, actorName: string) => ActionResult;
  addVenue: (name: string, address: string) => ActionResult;
  toggleVenueActive: (venueId: string) => void;
  addCategory: (name: string, description: string, creditType: CreditType) => ActionResult;
  createPackageType: (payload: {
    name: string;
    kind: PackageKind;
    creditType: CreditType;
    credits: number;
    priceSgd: number;
    active: boolean;
  }) => ActionResult;
  recordPayment: (payload: {
    playerId: string;
    packageTypeId: string;
    method: PaymentMethod;
    amountSgd: number;
    reference: string;
    recordedBy: string;
    pendingId?: string;
  }) => ActionResult;
  decideFreezeRequest: (
    requestId: string,
    approved: boolean,
    decidedBy: string
  ) => ActionResult;
  extendPackage: (
    playerPackageId: string,
    newExpiryDate: string,
    reason: string,
    actorName: string
  ) => ActionResult;
  updatePlayerStatus: (
    playerId: string,
    newStatus: PlayerStatus,
    actorName: string
  ) => ActionResult;
  createCoachAccount: (name: string, email: string) => ActionResult;
  toggleCoachStatus: (accountId: string) => void;
  resolvePdpaRequest: (
    requestId: string,
    resolutionNote: string,
    resolvedBy: string
  ) => ActionResult;
  runRetentionCheck: (actorName: string) => ActionResult;
  setSimulatedTime: (iso: string) => void;
  resetDemoData: () => void;
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AcademyState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as AcademyState;
      }
    } catch {
      // ignore storage read error
    }
    return createInitialAcademyState();
  });

  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (type: ToastNotice['type'], title: string, message?: string) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const currentAccount =
    state.accounts.find((a) => a.id === state.currentAccountId) ?? null;

  const parentChildren = currentAccount
    ? state.players.filter((p) => p.accountId === currentAccount.id)
    : [];

  const activePlayer =
    currentAccount && (currentAccount.role === 'player' || currentAccount.role === 'parent')
      ? parentChildren.find((p) => p.id === state.selectedChildId) ??
        parentChildren[0] ??
        null
      : null;

  const setSelectedChild = (playerId: string) => {
    setState((prev) => ({ ...prev, selectedChildId: playerId }));
  };

  const switchDemoAccount = (accountId: string) => {
    setState((prev) => {
      const acc = prev.accounts.find((a) => a.id === accountId);
      const kids = prev.players.filter((p) => p.accountId === accountId);
      return {
        ...prev,
        currentAccountId: acc ? acc.id : null,
        selectedChildId: kids[0]?.id ?? null,
      };
    });
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentAccountId: null, selectedChildId: null }));
  };

  const loginWithEmail = (
    email: string,
    password: string,
    twoFactorCode?: string
  ): ActionResult & { needs2FA?: boolean } => {
    const normalized = email.trim().toLowerCase();
    const acc = state.accounts.find((a) => a.email === normalized);
    if (!acc) {
      return { ok: false, message: 'Invalid email or password.' };
    }
    if (acc.status !== 'active') {
      return { ok: false, message: 'This account is inactive or closed.' };
    }
    if (acc.lockedUntil && new Date(acc.lockedUntil) > new Date()) {
      return {
        ok: false,
        message: 'Too many failed attempts. Please wait 15 minutes before trying again.',
      };
    }
    if (password.length < 1) {
      return { ok: false, message: 'Enter your password.' };
    }

    // Prototype password verification: accepts demo password or any >= 12 char password matching hash suffix
    const expectedDemoPass = acc.passwordHash.split('$').pop();
    const validPass =
      password === expectedDemoPass ||
      acc.passwordHash === `argon2id$user$${password}` ||
      password === 'Springleaf2026!';

    if (!validPass) {
      const nextFails = acc.failedLoginAttempts + 1;
      const locked = nextFails >= 5;
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === acc.id
            ? {
                ...a,
                failedLoginAttempts: nextFails,
                lockedUntil: locked
                  ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
                  : undefined,
              }
            : a
        ),
      }));
      return {
        ok: false,
        message: locked
          ? 'Login locked for 15 minutes after 5 failed attempts.'
          : `Incorrect password (${nextFails}/5 attempts).`,
      };
    }

    if ((acc.role === 'coach' || acc.role === 'admin') && acc.twoFactorEnabled) {
      if (!twoFactorCode || twoFactorCode.trim().length !== 6) {
        return {
          ok: false,
          needs2FA: true,
          message: 'Two-factor authentication code (6 digits) is required for staff.',
        };
      }
    }

    const kids = state.players.filter((p) => p.accountId === acc.id);
    setState((prev) => ({
      ...prev,
      currentAccountId: acc.id,
      selectedChildId: kids[0]?.id ?? null,
      accounts: prev.accounts.map((a) =>
        a.id === acc.id
          ? {
              ...a,
              failedLoginAttempts: 0,
              lockedUntil: undefined,
              lastActivityAt: prev.currentNowIso,
            }
          : a
      ),
    }));
    pushToast('success', `Signed in as ${acc.name}`);
    return { ok: true, message: 'Signed in.' };
  };

  const signupAccount: AcademyContextValue['signupAccount'] = (payload) => {
    const email = payload.email.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return { ok: false, message: 'Enter a valid email address.' };
    }
    if (state.accounts.some((a) => a.email === email)) {
      return { ok: false, message: 'An account with this email already exists.' };
    }
    if (payload.password.length < 12) {
      return { ok: false, message: 'Password must be at least 12 characters.' };
    }
    if (!payload.playerName.trim() || !payload.dob) {
      return { ok: false, message: 'Player name and date of birth are required.' };
    }

    const age = getAgeByBirthYear(payload.dob);
    if (age < 14) {
      return {
        ok: false,
        message: 'Minimum age is 14 (calculated by birth year). Signup refused.',
      };
    }

    const isYouth = age >= 14 && age <= 17;
    if (
      !payload.consents.privacyPolicy ||
      !payload.consents.riskAcknowledgement ||
      !payload.consents.healthDeclaration
    ) {
      return {
        ok: false,
        message: 'Privacy policy, risk acknowledgement, and health declaration are required.',
      };
    }
    if (isYouth && !payload.consents.parentalConsent) {
      return {
        ok: false,
        message: 'Parental consent is required for players aged 14 to 17.',
      };
    }

    const accId = uid('acc');
    const plrId = uid('plr');
    const nowIso = state.currentNowIso;

    const newAccount: Account = {
      id: accId,
      email,
      passwordHash: `argon2id$user$${payload.password}`,
      role: isYouth ? 'parent' : 'player',
      name: isYouth ? `Parent of ${payload.playerName.trim()}` : payload.playerName.trim(),
      emailVerified: false,
      twoFactorEnabled: false,
      status: 'active',
      failedLoginAttempts: 0,
      lastActivityAt: nowIso,
      createdAt: nowIso,
    };

    const newPlayer: PlayerProfile = {
      id: plrId,
      accountId: accId,
      name: payload.playerName.trim(),
      dob: payload.dob,
      sex: payload.sex,
      phone: payload.phone.trim(),
      emergencyContact: payload.emergencyContact.trim(),
      photoUrl: payload.photoUrl,
      healthConditions: payload.healthConditions.trim(),
      competencyLevel: 'Beginner',
      proposedLevel:
        payload.proposedLevel && payload.proposedLevel !== 'Beginner'
          ? payload.proposedLevel
          : undefined,
      status: 'active',
    };

    const consentTypes: Array<{
      doc: 'privacy_policy' | 'risk_acknowledgement' | 'health_declaration' | 'parental_consent' | 'marketing';
      accepted: boolean;
    }> = [
      { doc: 'privacy_policy', accepted: true },
      { doc: 'risk_acknowledgement', accepted: true },
      { doc: 'health_declaration', accepted: true },
      ...(isYouth ? [{ doc: 'parental_consent' as const, accepted: true }] : []),
      ...(payload.consents.marketing
        ? [{ doc: 'marketing' as const, accepted: true }]
        : []),
    ];

    const newConsents = consentTypes.map((c) => ({
      id: uid('con'),
      accountId: accId,
      playerId: plrId,
      documentType: c.doc,
      version: 'v1.0',
      accepted: c.accepted,
      acceptedBy: newAccount.name,
      acceptedAt: nowIso,
      device: navigator.userAgent.includes('Mobile') ? 'Mobile Web' : 'Desktop Web',
    }));

    setState((prev) => ({
      ...prev,
      currentAccountId: accId,
      selectedChildId: plrId,
      accounts: [...prev.accounts, newAccount],
      players: [...prev.players, newPlayer],
      consents: [...prev.consents, ...newConsents],
      healthLogs: payload.healthConditions.trim()
        ? [
            ...prev.healthLogs,
            {
              id: uid('hlog'),
              playerId: plrId,
              conditionText: payload.healthConditions.trim(),
              updatedBy: newAccount.name,
              updatedAt: nowIso,
            },
          ]
        : prev.healthLogs,
      emails: [
        {
          id: uid('eml'),
          toEmail: email,
          subject: 'Verify your Springleaf Phoenix email',
          body: `Hi ${newAccount.name}, please verify ${email} before making your first session booking.`,
          category: 'verification',
          sentAt: nowIso,
        },
        ...prev.emails,
      ],
    }));

    pushToast(
      'info',
      'Account created — verify your email',
      `Verification link sent to ${email}.`
    );
    return { ok: true, message: 'Account created.' };
  };

  const addChildToParent: AcademyContextValue['addChildToParent'] = (payload) => {
    if (!currentAccount) return { ok: false, message: 'Not signed in.' };
    const age = getAgeByBirthYear(payload.dob);
    if (age < 14) {
      return { ok: false, message: 'Minimum age is 14 (by birth year).' };
    }
    if (age <= 17 && !payload.parentalConsent) {
      return { ok: false, message: 'Parental consent is required for ages 14 to 17.' };
    }

    const plrId = uid('plr');
    const nowIso = state.currentNowIso;
    const newChild: PlayerProfile = {
      id: plrId,
      accountId: currentAccount.id,
      name: payload.playerName.trim(),
      dob: payload.dob,
      sex: payload.sex,
      phone: payload.phone.trim(),
      emergencyContact: payload.emergencyContact.trim(),
      photoUrl: payload.photoUrl,
      healthConditions: payload.healthConditions.trim(),
      competencyLevel: 'Beginner',
      proposedLevel:
        payload.proposedLevel && payload.proposedLevel !== 'Beginner'
          ? payload.proposedLevel
          : undefined,
      status: 'active',
    };

    const newConsents = [
      'privacy_policy',
      'risk_acknowledgement',
      'health_declaration',
      ...(age <= 17 ? ['parental_consent'] : []),
    ].map((doc) => ({
      id: uid('con'),
      accountId: currentAccount.id,
      playerId: plrId,
      documentType: doc as 'privacy_policy',
      version: 'v1.0',
      accepted: true,
      acceptedBy: currentAccount.name,
      acceptedAt: nowIso,
      device: 'Web',
    }));

    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === currentAccount.id ? { ...a, role: 'parent' } : a
      ),
      players: [...prev.players, newChild],
      selectedChildId: plrId,
      consents: [...prev.consents, ...newConsents],
    }));

    pushToast('success', `${newChild.name} added to your parent account`);
    return { ok: true, message: 'Child added.' };
  };

  const verifyEmail = (accountId: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId ? { ...a, emailVerified: true } : a
      ),
    }));
    pushToast('success', 'Email verified', 'You can now book sessions.');
  };

  const resendVerificationEmail = (accountId: string) => {
    const acc = state.accounts.find((a) => a.id === accountId);
    if (!acc) return;
    setState((prev) => ({
      ...prev,
      emails: [
        {
          id: uid('eml'),
          toEmail: acc.email,
          subject: 'Verify your Springleaf Phoenix email (Resent)',
          body: `One-time verification link resent to ${acc.email}.`,
          category: 'verification',
          sentAt: prev.currentNowIso,
        },
        ...prev.emails,
      ],
    }));
    pushToast('info', 'Verification link resent', `Sent to ${acc.email}`);
  };

  const inviteChildTakeover = (playerId: string): ActionResult => {
    const plr = state.players.find((p) => p.id === playerId);
    if (!plr) return { ok: false, message: 'Player not found.' };
    if (getAgeByBirthYear(plr.dob) < 18) {
      return { ok: false, message: 'Takeover invitation unlocks when the player turns 18.' };
    }
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, takeoverInvitedAt: prev.currentNowIso } : p
      ),
    }));
    pushToast(
      'success',
      `Takeover invite sent for ${plr.name}`,
      'They can claim their profile with their own email while keeping all history.'
    );
    return { ok: true, message: 'Takeover invite sent.' };
  };

  const bookSession: AcademyContextValue['bookSession'] = (
    playerId,
    sessionId,
    bookedBy,
    actorName,
    bypass24hCutoff = false
  ) => {
    const evalResult = evaluateBookingChecks(state, playerId, sessionId, {
      bypass24hCutoff,
    });
    if (!evalResult.eligible || !evalResult.selectedPackage) {
      const msg =
        evalResult.firstFailedStep?.failMessage ?? 'Booking eligibility check failed.';
      pushToast('error', 'Cannot complete booking', msg);
      return { ok: false, message: msg };
    }

    const pkg = evalResult.selectedPackage;
    const player = state.players.find((p) => p.id === playerId)!;
    const account = state.accounts.find((a) => a.id === player.accountId)!;
    const session = state.sessions.find((s) => s.id === sessionId)!;
    const cls = state.classes.find((c) => c.id === session.classId)!;

    const newBookingId = uid('bkg');
    setState((prev) => {
      const updatedPackages = prev.playerPackages.map((p) =>
        p.id === pkg.id ? { ...p, creditsLeft: Math.max(0, p.creditsLeft - 1) } : p
      );
      const updatedPlayers = prev.players.map((p) =>
        p.id === playerId && evalResult.isAssessmentBooking
          ? { ...p, assessmentUsedSessionId: sessionId }
          : p
      );

      return {
        ...prev,
        playerPackages: updatedPackages,
        players: updatedPlayers,
        bookings: [
          ...prev.bookings,
          {
            id: newBookingId,
            playerId,
            sessionId,
            packageId: pkg.id,
            bookedBy,
            bookedByName: actorName,
            isAssessment: evalResult.isAssessmentBooking,
            status: 'confirmed',
            bookedAt: prev.currentNowIso,
          },
        ],
        emails: [
          {
            id: uid('eml'),
            toEmail: account.email,
            subject: `Booking confirmed: ${cls.name} (${formatDayDate(session.date)})`,
            body: `${player.name} is booked for ${cls.name} on ${formatDayDate(session.date)} at ${formatTime12h(session.startTime)}. 1 credit taken from ${pkg.name}.`,
            category: 'booking',
            sentAt: prev.currentNowIso,
          },
          ...prev.emails,
        ],
        auditLogs:
          bookedBy === 'coach' || bookedBy === 'admin'
            ? [
                {
                  id: uid('aud'),
                  action: 'BOOKED_ON_BEHALF',
                  actor: actorName,
                  target: `${player.name} · ${cls.name}`,
                  details: `Booked ${formatDayDate(session.date)} (${bypass24hCutoff ? 'Walk-in' : 'Standard'}) using ${pkg.name}.`,
                  timestamp: prev.currentNowIso,
                },
                ...prev.auditLogs,
              ]
            : prev.auditLogs,
      };
    });

    pushToast(
      'success',
      `Booked: ${cls.name}`,
      `${formatDayDate(session.date)} · 1 credit used from ${pkg.name}`
    );
    return { ok: true, message: 'Booking confirmed.' };
  };

  const cancelBooking: AcademyContextValue['cancelBooking'] = (
    bookingId,
    actorRole,
    actorName
  ) => {
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking || booking.status !== 'confirmed') {
      return { ok: false, message: 'Booking is not active.' };
    }
    const session = state.sessions.find((s) => s.id === booking.sessionId)!;
    const cls = state.classes.find((c) => c.id === session.classId)!;
    const player = state.players.find((p) => p.id === booking.playerId)!;
    const account = state.accounts.find((a) => a.id === player.accountId)!;

    const hrs = hoursUntilSession(session, state.currentNowIso);
    const inTime = hrs >= 24;

    setState((prev) => {
      const updatedPackages = prev.playerPackages.map((p) => {
        if (p.id !== booking.packageId) return p;
        if (!inTime) return p;
        const nextCredits = p.creditsLeft + 1;
        return {
          ...p,
          creditsLeft: nextCredits,
          status: p.status === 'used_up' ? 'active' : p.status,
        };
      });

      const updatedPlayers = prev.players.map((p) =>
        p.id === player.id &&
        booking.isAssessment &&
        p.assessmentUsedSessionId === session.id
          ? { ...p, assessmentUsedSessionId: undefined }
          : p
      );

      return {
        ...prev,
        playerPackages: updatedPackages,
        players: updatedPlayers,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: inTime ? 'cancelled' : 'late_cancelled',
                cancelledAt: prev.currentNowIso,
                cancelNote: `Cancelled by ${actorName}`,
              }
            : b
        ),
        emails: [
          {
            id: uid('eml'),
            toEmail: account.email,
            subject: `${inTime ? 'Booking cancelled' : 'Late cancellation'}: ${cls.name}`,
            body: inTime
              ? `${player.name}'s booking for ${cls.name} (${formatDayDate(session.date)}) was cancelled in time. Your credit has been returned.`
              : `${player.name}'s booking for ${cls.name} (${formatDayDate(session.date)}) was cancelled under 24 hours before start. The credit was forfeited.`,
            category: 'cancellation',
            sentAt: prev.currentNowIso,
          },
          ...prev.emails,
        ],
        auditLogs:
          actorRole === 'coach' || actorRole === 'admin'
            ? [
                {
                  id: uid('aud'),
                  action: 'CANCELLED_ON_BEHALF',
                  actor: actorName,
                  target: `${player.name} · ${cls.name}`,
                  details: inTime ? 'Cancelled >= 24h; credit returned.' : 'Late cancel < 24h; credit forfeited.',
                  timestamp: prev.currentNowIso,
                },
                ...prev.auditLogs,
              ]
            : prev.auditLogs,
      };
    });

    pushToast(
      inTime ? 'success' : 'info',
      inTime ? 'Booking cancelled — credit returned' : 'Late cancellation — credit lost',
      `${cls.name} on ${formatDayDate(session.date)}`
    );
    return { ok: true, message: 'Cancelled.' };
  };

  const amendBooking: AcademyContextValue['amendBooking'] = (bookingId, newSessionId) => {
    const oldBooking = state.bookings.find((b) => b.id === bookingId);
    if (!oldBooking || oldBooking.status !== 'confirmed') {
      return { ok: false, message: 'Booking cannot be amended.' };
    }
    const oldSession = state.sessions.find((s) => s.id === oldBooking.sessionId)!;
    const newSession = state.sessions.find((s) => s.id === newSessionId);
    if (!newSession) return { ok: false, message: 'New session not found.' };

    if (hoursUntilSession(oldSession, state.currentNowIso) < 24) {
      const msg = 'Cannot amend within 24 hours of the original session.';
      pushToast('error', 'Amend closed', msg);
      return { ok: false, message: msg };
    }
    if (hoursUntilSession(newSession, state.currentNowIso) < 24) {
      const msg = 'Cannot move to a session starting within 24 hours.';
      pushToast('error', 'Amend closed', msg);
      return { ok: false, message: msg };
    }

    const oldClass = state.classes.find((c) => c.id === oldSession.classId)!;
    const newClass = state.classes.find((c) => c.id === newSession.classId)!;
    const oldCat = state.categories.find((c) => c.id === oldClass.categoryId)!;
    const newCat = state.categories.find((c) => c.id === newClass.categoryId)!;

    // Simulate returning old credit temporarily when evaluating new session
    const simulatedState: AcademyState = {
      ...state,
      playerPackages: state.playerPackages.map((p) =>
        p.id === oldBooking.packageId
          ? {
              ...p,
              creditsLeft: p.creditsLeft + 1,
              status: p.status === 'used_up' ? 'active' : p.status,
            }
          : p
      ),
    };

    const evalResult = evaluateBookingChecks(
      simulatedState,
      oldBooking.playerId,
      newSessionId,
      { ignoreBookingId: bookingId }
    );

    if (!evalResult.eligible || !evalResult.selectedPackage) {
      const msg =
        evalResult.firstFailedStep?.failMessage ?? 'Not eligible for the selected session.';
      pushToast('error', 'Cannot move booking', msg);
      return { ok: false, message: msg };
    }

    const targetPkg = evalResult.selectedPackage;
    const player = state.players.find((p) => p.id === oldBooking.playerId)!;
    const account = state.accounts.find((a) => a.id === player.accountId)!;

    setState((prev) => {
      // Atomic release + reserve
      let updatedPackages = prev.playerPackages.map((p) =>
        p.id === oldBooking.packageId
          ? {
              ...p,
              creditsLeft: p.creditsLeft + 1,
              status: p.status === 'used_up' ? 'active' : p.status,
            }
          : p
      );

      const resolvedTargetPkg =
        oldCat.creditType === newCat.creditType
          ? getEligiblePackageForSession(
              updatedPackages.filter((p) => p.playerId === player.id),
              newCat.creditType,
              newSession.date
            ) ?? targetPkg
          : targetPkg;

      updatedPackages = updatedPackages.map((p) =>
        p.id === resolvedTargetPkg.id
          ? { ...p, creditsLeft: Math.max(0, p.creditsLeft - 1) }
          : p
      );

      return {
        ...prev,
        playerPackages: updatedPackages,
        bookings: [
          ...prev.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: 'cancelled' as const,
                  cancelledAt: prev.currentNowIso,
                  cancelNote: `Moved to ${newClass.name} (${formatDayDate(newSession.date)})`,
                }
              : b
          ),
          {
            id: uid('bkg'),
            playerId: player.id,
            sessionId: newSession.id,
            packageId: resolvedTargetPkg.id,
            bookedBy: currentAccount?.role === 'parent' ? 'parent' : 'self',
            bookedByName: currentAccount?.name ?? player.name,
            isAssessment: evalResult.isAssessmentBooking,
            status: 'confirmed',
            bookedAt: prev.currentNowIso,
          },
        ],
        emails: [
          {
            id: uid('eml'),
            toEmail: account.email,
            subject: `Booking moved: ${newClass.name} (${formatDayDate(newSession.date)})`,
            body: `Moved from ${oldClass.name} (${formatDayDate(oldSession.date)}) to ${newClass.name} (${formatDayDate(newSession.date)}, ${formatTime12h(newSession.startTime)}).`,
            category: 'amendment',
            sentAt: prev.currentNowIso,
          },
          ...prev.emails,
        ],
      };
    });

    pushToast(
      'success',
      `Moved to ${newClass.name}`,
      `${formatDayDate(newSession.date)} · ${formatTime12h(newSession.startTime)}`
    );
    return { ok: true, message: 'Booking moved.' };
  };

  const submitPendingPayment = (
    playerId: string,
    packageTypeId: string,
    method: PaymentMethod,
    reference: string
  ): ActionResult => {
    const pkgType = state.packageTypes.find((p) => p.id === packageTypeId);
    if (!pkgType) return { ok: false, message: 'Package not found.' };
    setState((prev) => ({
      ...prev,
      pendingPayments: [
        {
          id: uid('ppay'),
          playerId,
          packageTypeId,
          method,
          amountSgd: pkgType.priceSgd,
          reference: reference.trim() || `SP-${Date.now().toString().slice(-6)}`,
          submittedAt: prev.currentNowIso,
          status: 'pending',
        },
        ...prev.pendingPayments,
      ],
    }));
    pushToast(
      'success',
      'Payment reference submitted',
      'Admin will verify and activate your package shortly.'
    );
    return { ok: true, message: 'Submitted to Admin.' };
  };

  const updatePlayerDetails: AcademyContextValue['updatePlayerDetails'] = (
    playerId,
    details,
    actorName
  ) => {
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              name: details.name.trim() || p.name,
              phone: details.phone.trim(),
              emergencyContact: details.emergencyContact.trim(),
              photoUrl: details.photoUrl ?? p.photoUrl,
            }
          : p
      ),
      auditLogs: actorName
        ? [
            {
              id: uid('aud'),
              action: 'PLAYER_DETAILS_UPDATED',
              actor: actorName,
              target: details.name,
              details: 'Updated profile details or photo.',
              timestamp: prev.currentNowIso,
            },
            ...prev.auditLogs,
          ]
        : prev.auditLogs,
    }));
    pushToast('success', 'Profile saved');
    return { ok: true, message: 'Saved.' };
  };

  const updateHealthNotes = (
    playerId: string,
    healthConditions: string,
    updatedBy: string
  ) => {
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, healthConditions: healthConditions.trim() } : p
      ),
      healthLogs: [
        {
          id: uid('hlog'),
          playerId,
          conditionText: healthConditions.trim() || 'None listed',
          updatedBy,
          updatedAt: prev.currentNowIso,
        },
        ...prev.healthLogs,
      ],
    }));
    pushToast(
      'success',
      'Health notes updated',
      'Coaches of your booked sessions will see the latest version.'
    );
  };

  const submitAppeal = (
    playerId: string,
    requestedLevel: CompetencyLevel,
    reason: string
  ): ActionResult => {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, message: 'Player not found.' };
    if (
      state.appeals.some((a) => a.playerId === playerId && a.status === 'pending')
    ) {
      return { ok: false, message: 'You already have one open appeal.' };
    }
    if (LEVEL_RANK[requestedLevel] <= LEVEL_RANK[player.competencyLevel]) {
      return { ok: false, message: 'Select a level higher than your current level.' };
    }
    if (!reason.trim()) {
      return { ok: false, message: 'Please provide a text reason for your appeal.' };
    }

    setState((prev) => ({
      ...prev,
      appeals: [
        {
          id: uid('apl'),
          playerId,
          currentLevel: player.competencyLevel,
          requestedLevel,
          reason: reason.trim(),
          status: 'pending',
          createdAt: prev.currentNowIso,
        },
        ...prev.appeals,
      ],
    }));
    pushToast('success', 'Appeal submitted', `Requested ${requestedLevel}`);
    return { ok: true, message: 'Appeal submitted.' };
  };

  const submitFreezeRequest: AcademyContextValue['submitFreezeRequest'] = (payload) => {
    if (!payload.startDate || !payload.endDate) {
      return { ok: false, message: 'Enter both freeze start and end dates.' };
    }
    const days = diffDays(payload.startDate, payload.endDate);
    if (days <= 0) {
      return { ok: false, message: 'End date must be after start date.' };
    }
    const pkg = state.playerPackages.find((p) => p.id === payload.playerPackageId);
    if (!pkg) return { ok: false, message: 'Package not found.' };
    if (pkg.freezeDaysTotal + days > 62) {
      return {
        ok: false,
        message: 'Injury freeze is limited to a maximum of 2 months (62 days) per package.',
      };
    }
    if (!payload.medicalCertName) {
      return { ok: false, message: 'A medical certificate file is required.' };
    }

    setState((prev) => ({
      ...prev,
      freezeRequests: [
        {
          id: uid('frz'),
          playerPackageId: payload.playerPackageId,
          playerId: payload.playerId,
          startDate: payload.startDate,
          endDate: payload.endDate,
          reason: payload.reason.trim(),
          medicalCertName: payload.medicalCertName,
          medicalCertDataUrl: payload.medicalCertDataUrl,
          status: 'pending',
          requestedBy: payload.requestedBy,
        },
        ...prev.freezeRequests,
      ],
    }));
    pushToast('success', 'Freeze request submitted', 'Admin will review your medical certificate.');
    return { ok: true, message: 'Freeze request submitted.' };
  };

  const toggleMarketingConsent = (playerId: string, accepted: boolean) => {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;
    setState((prev) => ({
      ...prev,
      consents: [
        ...prev.consents.filter(
          (c) => !(c.playerId === playerId && c.documentType === 'marketing')
        ),
        {
          id: uid('con'),
          accountId: player.accountId,
          playerId,
          documentType: 'marketing',
          version: 'v1.0',
          accepted,
          acceptedBy: currentAccount?.name ?? player.name,
          acceptedAt: prev.currentNowIso,
          device: 'Web',
        },
      ],
    }));
    pushToast('info', accepted ? 'Marketing messages enabled' : 'Marketing messages withdrawn');
  };

  const createPdpaRequest = (
    playerId: string,
    type: PdpaRequestType,
    details: string
  ) => {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;
    setState((prev) => ({
      ...prev,
      pdpaRequests: [
        {
          id: uid('pdpa'),
          accountId: player.accountId,
          playerId,
          type,
          details: details.trim() || `PDPA ${type} request submitted via profile.`,
          status: 'open',
          createdAt: prev.currentNowIso,
        },
        ...prev.pdpaRequests,
      ],
    }));
    pushToast(
      'success',
      `PDPA ${type} request submitted`,
      'Our Data Protection Officer will handle your request.'
    );
  };

  const logHealthView = (actorName: string, playerName: string, sessionName: string) => {
    setState((prev) => ({
      ...prev,
      auditLogs: [
        {
          id: uid('aud'),
          action: 'HEALTH_NOTES_VIEWED',
          actor: actorName,
          target: `${playerName} (${sessionName})`,
          details: 'Viewed player medical/health notes on class roster.',
          timestamp: prev.currentNowIso,
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const markAttendance: AcademyContextValue['markAttendance'] = (
    sessionId,
    bookingId,
    status,
    markedBy,
    isAdminOverride = false
  ) => {
    const session = state.sessions.find((s) => s.id === sessionId);
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!session || !booking) return { ok: false, message: 'Record not found.' };

    const hrsUntil = hoursUntilSession(session, state.currentNowIso);
    const hrsSinceEnd = hoursSinceSessionEnd(session, state.currentNowIso);

    if (!isAdminOverride) {
      if (hrsUntil > 0.5) {
        return {
          ok: false,
          message: 'Manual attendance opens 30 minutes before session start.',
        };
      }
      if (hrsSinceEnd > 48) {
        return {
          ok: false,
          message: 'Attendance editing closed 48 hours after session end. Only Admin can edit now.',
        };
      }
    }

    setState((prev) => {
      const existing = prev.attendance.find((a) => a.bookingId === bookingId);
      const updatedAttendance = existing
        ? prev.attendance.map((a) =>
            a.bookingId === bookingId
              ? { ...a, status, markedBy, markedAt: prev.currentNowIso }
              : a
          )
        : [
            ...prev.attendance,
            {
              id: uid('att'),
              bookingId,
              sessionId,
              playerId: booking.playerId,
              status,
              method: 'manual' as const,
              markedBy,
              markedAt: prev.currentNowIso,
            },
          ];

      // BR-9 & O15: First class date is the first session attended or no-show
      const updatedPackages = prev.playerPackages.map((pkg) => {
        if (pkg.id !== booking.packageId) return pkg;
        const nextFirstDate =
          !pkg.firstClassDate || session.date < pkg.firstClassDate
            ? session.date
            : pkg.firstClassDate;
        const { expiryDate, isProvisionalExpiry } = calculatePackageExpiry(
          pkg.purchaseDate,
          nextFirstDate,
          pkg.kind,
          pkg.freezeDaysTotal
        );
        return {
          ...pkg,
          firstClassDate: nextFirstDate,
          expiryDate,
          isProvisionalExpiry,
        };
      });

      const updatedPlayers = prev.players.map((p) =>
        p.id === booking.playerId && (status === 'present' || status === 'late')
          ? { ...p, lastClassAttendedAt: session.date }
          : p
      );

      return {
        ...prev,
        attendance: updatedAttendance,
        playerPackages: updatedPackages,
        players: updatedPlayers,
        auditLogs: [
          {
            id: uid('aud'),
            action: 'ATTENDANCE_MARKED',
            actor: markedBy,
            target: `Booking ${bookingId}`,
            details: `Marked ${status} for ${formatDayDate(session.date)}.`,
            timestamp: prev.currentNowIso,
          },
          ...prev.auditLogs,
        ],
      };
    });

    return { ok: true, message: `Marked ${status}` };
  };

  // Helper to apply BR-15 level-down auto-cancellation
  const applyLevelChangeToState = (
    prev: AcademyState,
    playerId: string,
    newLevel: CompetencyLevel,
    source: 'appeal' | 'manual' | 'first_class_assessment',
    changedBy: string,
    note: string
  ): AcademyState => {
    const player = prev.players.find((p) => p.id === playerId);
    if (!player) return prev;
    const account = prev.accounts.find((a) => a.id === player.accountId);
    const oldLevel = player.competencyLevel;

    // BR-15: Cancel future confirmed bookings above newLevel
    const cancelledBookingIds: string[] = [];
    const creditsToRefundByPkg: Record<string, number> = {};
    const cancelledSessionNames: string[] = [];

    for (const b of prev.bookings) {
      if (b.playerId !== playerId || b.status !== 'confirmed') continue;
      const ses = prev.sessions.find((s) => s.id === b.sessionId);
      if (!ses || ses.status !== 'scheduled') continue;
      if (hoursUntilSession(ses, prev.currentNowIso) <= 0) continue;
      const cls = prev.classes.find((c) => c.id === ses.classId);
      if (!cls) continue;
      if (LEVEL_RANK[newLevel] < LEVEL_RANK[cls.requiredLevel]) {
        cancelledBookingIds.push(b.id);
        creditsToRefundByPkg[b.packageId] = (creditsToRefundByPkg[b.packageId] ?? 0) + 1;
        cancelledSessionNames.push(`${cls.name} (${formatDayDate(ses.date)})`);
      }
    }

    const updatedPackages = prev.playerPackages.map((pkg) => {
      const refund = creditsToRefundByPkg[pkg.id] ?? 0;
      if (refund === 0) return pkg;
      return {
        ...pkg,
        creditsLeft: pkg.creditsLeft + refund,
        status: pkg.status === 'used_up' ? ('active' as const) : pkg.status,
      };
    });

    const updatedBookings = prev.bookings.map((b) =>
      cancelledBookingIds.includes(b.id)
        ? {
            ...b,
            status: 'cancelled_by_academy' as const,
            cancelledAt: prev.currentNowIso,
            cancelNote: `Auto-cancelled: level changed to ${newLevel} (BR-15)`,
          }
        : b
    );

    const emailBodyExtra =
      cancelledSessionNames.length > 0
        ? ` Future bookings above ${newLevel} were cancelled and credits returned: ${cancelledSessionNames.join(', ')}.`
        : '';

    return {
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, competencyLevel: newLevel } : p
      ),
      playerPackages: updatedPackages,
      bookings: updatedBookings,
      competencyLogs: [
        {
          id: uid('clog'),
          playerId,
          oldLevel,
          newLevel,
          source,
          changedBy,
          note,
          timestamp: prev.currentNowIso,
        },
        ...prev.competencyLogs,
      ],
      emails: account
        ? [
            {
              id: uid('eml'),
              toEmail: account.email,
              subject: `Competency level updated: ${newLevel}`,
              body: `Your competency level was updated from ${oldLevel} to ${newLevel} by ${changedBy}. Note: "${note}".${emailBodyExtra}`,
              category: 'level_change',
              sentAt: prev.currentNowIso,
            },
            ...prev.emails,
          ]
        : prev.emails,
    };
  };

  const decideAppeal = (
    appealId: string,
    approved: boolean,
    coachNote: string,
    decidedBy: string
  ): ActionResult => {
    const appeal = state.appeals.find((a) => a.id === appealId);
    if (!appeal || appeal.status !== 'pending') {
      return { ok: false, message: 'Appeal already decided.' };
    }
    const player = state.players.find((p) => p.id === appeal.playerId)!;
    const account = state.accounts.find((a) => a.id === player.accountId)!;

    setState((prev) => {
      let nextState: AcademyState = {
        ...prev,
        appeals: prev.appeals.map((a) =>
          a.id === appealId
            ? {
                ...a,
                status: approved ? 'approved' : 'rejected',
                coachNote: coachNote.trim() || (approved ? 'Approved.' : 'Not yet ready.'),
                decidedBy,
                decidedAt: prev.currentNowIso,
              }
            : a
        ),
      };
      if (approved) {
        nextState = applyLevelChangeToState(
          nextState,
          appeal.playerId,
          appeal.requestedLevel,
          'appeal',
          decidedBy,
          coachNote.trim() || 'Appeal approved.'
        );
      } else {
        nextState.emails = [
          {
            id: uid('eml'),
            toEmail: account.email,
            subject: `Competency appeal update: ${appeal.requestedLevel}`,
            body: `Your appeal to move from ${appeal.currentLevel} to ${appeal.requestedLevel} was reviewed by ${decidedBy}. Note: "${coachNote.trim() || 'Keep building consistency at your current level.'}".`,
            category: 'appeal',
            sentAt: prev.currentNowIso,
          },
          ...nextState.emails,
        ];
      }
      return nextState;
    });

    pushToast(
      approved ? 'success' : 'info',
      approved ? `Approved ${player.name} → ${appeal.requestedLevel}` : `Appeal rejected for ${player.name}`
    );
    return { ok: true, message: 'Appeal decided.' };
  };

  const decideAssessment = (
    playerId: string,
    approved: boolean,
    note: string,
    decidedBy: string
  ): ActionResult => {
    const player = state.players.find((p) => p.id === playerId);
    if (!player || !player.proposedLevel) {
      return { ok: false, message: 'No pending assessment found.' };
    }
    const proposed = player.proposedLevel;
    const account = state.accounts.find((a) => a.id === player.accountId)!;

    setState((prev) => {
      let nextState: AcademyState = {
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId ? { ...p, proposedLevel: undefined } : p
        ),
      };
      if (approved) {
        nextState = applyLevelChangeToState(
          nextState,
          playerId,
          proposed,
          'first_class_assessment',
          decidedBy,
          note.trim() || `Confirmed ${proposed} after first-class assessment.`
        );
      } else {
        nextState = {
          ...nextState,
          competencyLogs: [
            {
              id: uid('clog'),
              playerId,
              oldLevel: player.competencyLevel,
              newLevel: player.competencyLevel,
              source: 'first_class_assessment',
              changedBy: decidedBy,
              note: note.trim() || `Declined proposed ${proposed}; remains ${player.competencyLevel}.`,
              timestamp: prev.currentNowIso,
            },
            ...nextState.competencyLogs,
          ],
          emails: [
            {
              id: uid('eml'),
              toEmail: account.email,
              subject: `First-class assessment result`,
              body: `After your assessment session, ${decidedBy} kept your level at ${player.competencyLevel}. Note: "${note.trim() || 'Continue building fundamentals before moving up.'}"`,
              category: 'level_change',
              sentAt: prev.currentNowIso,
            },
            ...nextState.emails,
          ],
        };
      }
      return nextState;
    });

    pushToast(
      approved ? 'success' : 'info',
      approved
        ? `Confirmed ${player.name} at ${proposed}`
        : `Declined ${proposed}; ${player.name} remains ${player.competencyLevel}`
    );
    return { ok: true, message: 'Assessment recorded.' };
  };

  const changePlayerLevel = (
    playerId: string,
    newLevel: CompetencyLevel,
    note: string,
    changedBy: string
  ): ActionResult => {
    if (!note.trim()) {
      return { ok: false, message: 'A note sent to the player is required.' };
    }
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, message: 'Player not found.' };

    setState((prev) =>
      applyLevelChangeToState(prev, playerId, newLevel, 'manual', changedBy, note.trim())
    );
    pushToast('success', `${player.name} updated to ${newLevel}`, 'Player notified by email.');
    return { ok: true, message: 'Level updated.' };
  };

  const cancelSessionForWeather = (
    sessionId: string,
    reason: string,
    actorName: string
  ): ActionResult => {
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session) return { ok: false, message: 'Session not found.' };
    const cls = state.classes.find((c) => c.id === session.classId)!;

    setState((prev) => {
      const affectedBookings = prev.bookings.filter(
        (b) => b.sessionId === sessionId && b.status === 'confirmed'
      );
      const refundByPkg: Record<string, number> = {};
      const emailsToSend = affectedBookings.map((b) => {
        refundByPkg[b.packageId] = (refundByPkg[b.packageId] ?? 0) + 1;
        const plr = prev.players.find((p) => p.id === b.playerId)!;
        const acc = prev.accounts.find((a) => a.id === plr.accountId)!;
        return {
          id: uid('eml'),
          toEmail: acc.email,
          subject: `Session cancelled by academy: ${cls.name} (${formatDayDate(session.date)})`,
          body: `${cls.name} on ${formatDayDate(session.date)} at ${formatTime12h(session.startTime)} has been cancelled (${reason || 'weather / venue'}). Your credit has been returned.`,
          category: 'session_cancelled' as const,
          sentAt: prev.currentNowIso,
        };
      });

      return {
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? { ...s, status: 'cancelled', cancelReason: reason || 'Weather / venue' }
            : s
        ),
        bookings: prev.bookings.map((b) =>
          b.sessionId === sessionId && b.status === 'confirmed'
            ? {
                ...b,
                status: 'cancelled_by_academy',
                cancelledAt: prev.currentNowIso,
                cancelNote: reason || 'Weather / venue cancellation',
              }
            : b
        ),
        playerPackages: prev.playerPackages.map((pkg) => {
          const refund = refundByPkg[pkg.id] ?? 0;
          if (!refund) return pkg;
          return {
            ...pkg,
            creditsLeft: pkg.creditsLeft + refund,
            status: pkg.status === 'used_up' ? 'active' : pkg.status,
          };
        }),
        emails: [...emailsToSend, ...prev.emails],
        auditLogs: [
          {
            id: uid('aud'),
            action: 'SESSION_CANCELLED_ACADEMY',
            actor: actorName,
            target: `${cls.name} · ${formatDayDate(session.date)}`,
            details: `Reason: ${reason || 'Weather/venue'}. ${affectedBookings.length} credits returned & emailed.`,
            timestamp: prev.currentNowIso,
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast(
      'info',
      `Session cancelled: ${cls.name}`,
      'All booked players refunded and notified by email.'
    );
    return { ok: true, message: 'Session cancelled.' };
  };

  const saveClass: AcademyContextValue['saveClass'] = (payload) => {
    if (!payload.name.trim()) {
      return { ok: false, message: 'Class name is required.' };
    }
    if (payload.assignedCoachIds.length === 0) {
      return { ok: false, message: 'Assign at least one coach.' };
    }

    setState((prev) => {
      if (!payload.id) {
        const newCls = {
          id: uid('cls'),
          name: payload.name.trim(),
          categoryId: payload.categoryId,
          requiredLevel: payload.requiredLevel,
          description: payload.description.trim(),
          defaultVenueId: payload.defaultVenueId,
          defaultCapacity: Math.max(1, payload.defaultCapacity),
          assignedCoachIds: payload.assignedCoachIds,
        };
        return {
          ...prev,
          classes: [...prev.classes, newCls],
        };
      }

      const oldCls = prev.classes.find((c) => c.id === payload.id);
      const levelRaised =
        oldCls && LEVEL_RANK[payload.requiredLevel] > LEVEL_RANK[oldCls.requiredLevel];

      let updatedBookings = prev.bookings;
      let updatedPackages = prev.playerPackages;
      const newEmails = [...prev.emails];

      if (levelRaised) {
        const classSessionIds = new Set(
          prev.sessions
            .filter(
              (s) =>
                s.classId === payload.id &&
                s.status === 'scheduled' &&
                hoursUntilSession(s, prev.currentNowIso) > 0
            )
            .map((s) => s.id)
        );

        const refundMap: Record<string, number> = {};
        updatedBookings = prev.bookings.map((b) => {
          if (!classSessionIds.has(b.sessionId) || b.status !== 'confirmed') return b;
          const plr = prev.players.find((p) => p.id === b.playerId);
          if (!plr || LEVEL_RANK[plr.competencyLevel] >= LEVEL_RANK[payload.requiredLevel]) {
            return b;
          }
          refundMap[b.packageId] = (refundMap[b.packageId] ?? 0) + 1;
          const acc = prev.accounts.find((a) => a.id === plr.accountId);
          if (acc) {
            newEmails.unshift({
              id: uid('eml'),
              toEmail: acc.email,
              subject: `Booking cancelled: ${payload.name} level updated`,
              body: `${payload.name} now requires ${payload.requiredLevel} level. Your future booking was cancelled and your credit returned.`,
              category: 'cancellation',
              sentAt: prev.currentNowIso,
            });
          }
          return {
            ...b,
            status: 'cancelled_by_academy',
            cancelledAt: prev.currentNowIso,
            cancelNote: `Class level raised to ${payload.requiredLevel} (BR-15)`,
          };
        });

        updatedPackages = prev.playerPackages.map((pkg) => {
          const ref = refundMap[pkg.id] ?? 0;
          if (!ref) return pkg;
          return {
            ...pkg,
            creditsLeft: pkg.creditsLeft + ref,
            status: pkg.status === 'used_up' ? 'active' : pkg.status,
          };
        });
      }

      return {
        ...prev,
        classes: prev.classes.map((c) =>
          c.id === payload.id
            ? {
                ...c,
                name: payload.name.trim(),
                categoryId: payload.categoryId,
                requiredLevel: payload.requiredLevel,
                description: payload.description.trim(),
                defaultVenueId: payload.defaultVenueId,
                defaultCapacity: Math.max(1, payload.defaultCapacity),
                assignedCoachIds: payload.assignedCoachIds,
              }
            : c
        ),
        bookings: updatedBookings,
        playerPackages: updatedPackages,
        emails: newEmails,
      };
    });

    pushToast('success', `Class saved: ${payload.name}`);
    return { ok: true, message: 'Class saved.' };
  };

  const createSessions: AcademyContextValue['createSessions'] = (payload) => {
    const cls = state.classes.find((c) => c.id === payload.classId);
    if (!cls) return { ok: false, message: 'Select a class.' };
    if (!payload.firstDate || !payload.startTime || !payload.endTime) {
      return { ok: false, message: 'Date, start time, and end time are required.' };
    }
    if (payload.startTime >= payload.endTime) {
      return { ok: false, message: 'End time must be after start time.' };
    }

    const skipSet = new Set(
      (payload.skipDatesRaw ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );

    const dates: string[] = [];
    if (payload.mode === 'single') {
      if (!skipSet.has(payload.firstDate)) dates.push(payload.firstDate);
    } else {
      const end = payload.repeatUntil || payload.firstDate;
      if (end < payload.firstDate) {
        return { ok: false, message: 'Repeat until date must be on or after first date.' };
      }
      let cur = payload.firstDate;
      let guard = 0;
      while (cur <= end && guard < 52) {
        if (!skipSet.has(cur)) dates.push(cur);
        cur = addDaysToDateStr(cur, 7);
        guard++;
      }
    }

    if (dates.length === 0) {
      return { ok: false, message: 'No dates generated after applying skip dates.' };
    }

    const coachIds = payload.coachOverrideId
      ? [payload.coachOverrideId]
      : cls.assignedCoachIds;

    // BR-24: Venue clash check
    const venue = state.venues.find((v) => v.id === payload.venueId);
    for (const d of dates) {
      const candidate = {
        id: 'cand',
        classId: cls.id,
        date: d,
        startTime: payload.startTime,
        endTime: payload.endTime,
        venueId: payload.venueId,
        capacity: payload.capacity,
        coachIds,
        status: 'scheduled' as const,
      };
      const clash = state.sessions.find(
        (existing) =>
          existing.status === 'scheduled' &&
          existing.venueId === payload.venueId &&
          checkSessionsOverlap(existing, candidate)
      );
      if (clash) {
        const clashCls = state.classes.find((c) => c.id === clash.classId);
        const msg = `Venue clash: ${venue?.name ?? 'Venue'} is already booked on ${formatDayDate(d)} (${clash.startTime}–${clash.endTime}) for ${clashCls?.name ?? 'another session'}.`;
        pushToast('error', 'Venue clash detected (BR-24)', msg);
        return { ok: false, message: msg };
      }
    }

    const createdSessions = dates.map((d) => ({
      id: uid('ses'),
      classId: cls.id,
      date: d,
      startTime: payload.startTime,
      endTime: payload.endTime,
      venueId: payload.venueId,
      capacity: Math.max(1, payload.capacity),
      coachIds,
      status: 'scheduled' as const,
    }));

    setState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, ...createdSessions],
    }));

    pushToast(
      'success',
      `Created ${createdSessions.length} session${createdSessions.length > 1 ? 's' : ''}`,
      `${cls.name} at ${venue?.name ?? 'Pitch'}`
    );
    return { ok: true, message: `Created ${createdSessions.length} sessions.` };
  };

  const deleteSession = (sessionId: string, actorName: string): ActionResult => {
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session) return { ok: false, message: 'Session not found.' };
    const cls = state.classes.find((c) => c.id === session.classId)!;

    setState((prev) => {
      const hasAnyBookings = prev.bookings.some((b) => b.sessionId === sessionId);
      const confirmed = prev.bookings.filter(
        (b) => b.sessionId === sessionId && b.status === 'confirmed'
      );
      const refundByPkg: Record<string, number> = {};
      const newEmails = confirmed.map((b) => {
        refundByPkg[b.packageId] = (refundByPkg[b.packageId] ?? 0) + 1;
        const plr = prev.players.find((p) => p.id === b.playerId)!;
        const acc = prev.accounts.find((a) => a.id === plr.accountId)!;
        return {
          id: uid('eml'),
          toEmail: acc.email,
          subject: `Session deleted: ${cls.name} (${formatDayDate(session.date)})`,
          body: `${cls.name} on ${formatDayDate(session.date)} was removed by Admin. Your credit has been returned.`,
          category: 'session_cancelled' as const,
          sentAt: prev.currentNowIso,
        };
      });

      return {
        ...prev,
        sessions: hasAnyBookings
          ? prev.sessions.map((s) =>
              s.id === sessionId
                ? { ...s, status: 'cancelled', cancelReason: 'Deleted / archived by Admin' }
                : s
            )
          : prev.sessions.filter((s) => s.id !== sessionId),
        bookings: prev.bookings.map((b) =>
          b.sessionId === sessionId && b.status === 'confirmed'
            ? {
                ...b,
                status: 'cancelled_by_academy',
                cancelledAt: prev.currentNowIso,
                cancelNote: 'Session deleted by Admin',
              }
            : b
        ),
        playerPackages: prev.playerPackages.map((pkg) => {
          const ref = refundByPkg[pkg.id] ?? 0;
          if (!ref) return pkg;
          return {
            ...pkg,
            creditsLeft: pkg.creditsLeft + ref,
            status: pkg.status === 'used_up' ? 'active' : pkg.status,
          };
        }),
        emails: [...newEmails, ...prev.emails],
        auditLogs: [
          {
            id: uid('aud'),
            action: 'SESSION_DELETED',
            actor: actorName,
            target: `${cls.name} · ${formatDayDate(session.date)}`,
            details: hasAnyBookings
              ? `Archived with ${confirmed.length} bookings refunded.`
              : 'Deleted with 0 bookings.',
            timestamp: prev.currentNowIso,
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast('info', 'Session removed', 'Any booked credits were returned and players emailed.');
    return { ok: true, message: 'Session deleted.' };
  };

  const addVenue = (name: string, address: string): ActionResult => {
    if (!name.trim()) return { ok: false, message: 'Venue name is required.' };
    setState((prev) => ({
      ...prev,
      venues: [
        ...prev.venues,
        { id: uid('ven'), name: name.trim(), address: address.trim(), active: true },
      ],
    }));
    pushToast('success', `Venue added: ${name}`);
    return { ok: true, message: 'Venue added.' };
  };

  const toggleVenueActive = (venueId: string) => {
    setState((prev) => ({
      ...prev,
      venues: prev.venues.map((v) =>
        v.id === venueId ? { ...v, active: !v.active } : v
      ),
    }));
  };

  const addCategory = (
    name: string,
    description: string,
    creditType: CreditType
  ): ActionResult => {
    if (!name.trim()) return { ok: false, message: 'Category name is required.' };
    setState((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id: uid('cat'),
          name: name.trim(),
          description: description.trim(),
          creditType,
          active: true,
        },
      ],
    }));
    pushToast('success', `Category added: ${name}`);
    return { ok: true, message: 'Category added.' };
  };

  const createPackageType: AcademyContextValue['createPackageType'] = (payload) => {
    if (!payload.name.trim() || payload.credits < 1 || payload.priceSgd < 0) {
      return { ok: false, message: 'Enter valid package name, credits, and price.' };
    }
    setState((prev) => ({
      ...prev,
      packageTypes: [
        ...prev.packageTypes,
        {
          id: uid('pkgt'),
          name: payload.name.trim(),
          kind: payload.kind,
          creditType: payload.creditType,
          credits: payload.credits,
          priceSgd: payload.priceSgd,
          active: payload.active,
        },
      ],
    }));
    pushToast('success', `Package type saved: ${payload.name}`);
    return { ok: true, message: 'Package type saved.' };
  };

  const recordPayment: AcademyContextValue['recordPayment'] = (payload) => {
    const player = state.players.find((p) => p.id === payload.playerId);
    const pkgType = state.packageTypes.find((pt) => pt.id === payload.packageTypeId);
    if (!player || !pkgType) return { ok: false, message: 'Select a player and package.' };
    const account = state.accounts.find((a) => a.id === player.accountId)!;
    const purchaseDate = state.currentNowIso.slice(0, 10);
    const { expiryDate, isProvisionalExpiry } = calculatePackageExpiry(
      purchaseDate,
      null,
      pkgType.kind,
      0
    );

    const newPlayerPkgId = uid('ppkg');
    const receiptNumber = `SP-REC-${String(state.payments.length + 1).padStart(3, '0')}`;

    const newPlayerPkg: PlayerPackage = {
      id: newPlayerPkgId,
      playerId: player.id,
      packageTypeId: pkgType.id,
      name: pkgType.name,
      kind: pkgType.kind,
      creditType: pkgType.creditType,
      totalCredits: pkgType.credits,
      creditsLeft: pkgType.credits,
      priceSgd: payload.amountSgd,
      purchaseDate,
      firstClassDate: null,
      expiryDate,
      isProvisionalExpiry,
      freezeDaysTotal: 0,
      status: 'active',
    };

    setState((prev) => ({
      ...prev,
      playerPackages: [newPlayerPkg, ...prev.playerPackages],
      payments: [
        {
          id: uid('pay'),
          playerId: player.id,
          playerPackageId: newPlayerPkgId,
          packageTypeId: pkgType.id,
          amountSgd: payload.amountSgd,
          method: payload.method,
          reference: payload.reference.trim() || receiptNumber,
          recordedBy: payload.recordedBy,
          receiptNumber,
          receiptSentAt: purchaseDate,
        },
        ...prev.payments,
      ],
      pendingPayments: payload.pendingId
        ? prev.pendingPayments.map((pp) =>
            pp.id === payload.pendingId ? { ...pp, status: 'recorded' } : pp
          )
        : prev.pendingPayments,
      emails: [
        {
          id: uid('eml'),
          toEmail: account.email,
          subject: `Receipt ${receiptNumber}: ${pkgType.name} activated`,
          body: `Payment of S$${payload.amountSgd} via ${payload.method} (Ref: ${payload.reference || receiptNumber}) recorded. ${pkgType.credits} ${pkgType.creditType} credit(s) are now active until ${expiryDate}.`,
          category: 'receipt',
          sentAt: prev.currentNowIso,
        },
        ...prev.emails,
      ],
      auditLogs: [
        {
          id: uid('aud'),
          action: 'PAYMENT_RECORDED',
          actor: payload.recordedBy,
          target: `${player.name} · ${pkgType.name}`,
          details: `${payload.method} S$${payload.amountSgd}, Receipt ${receiptNumber} emailed.`,
          timestamp: prev.currentNowIso,
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast(
      'success',
      `Payment recorded (${receiptNumber})`,
      `${pkgType.name} activated for ${player.name} and receipt emailed.`
    );
    return { ok: true, message: 'Payment recorded.' };
  };

  const decideFreezeRequest = (
    requestId: string,
    approved: boolean,
    decidedBy: string
  ): ActionResult => {
    const req = state.freezeRequests.find((r) => r.id === requestId);
    if (!req || req.status !== 'pending') {
      return { ok: false, message: 'Freeze request already decided.' };
    }
    const player = state.players.find((p) => p.id === req.playerId)!;
    const account = state.accounts.find((a) => a.id === player.accountId)!;
    const freezeDays = diffDays(req.startDate, req.endDate);

    setState((prev) => ({
      ...prev,
      freezeRequests: prev.freezeRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: approved ? 'approved' : 'declined',
              decidedBy,
              decidedAt: prev.currentNowIso,
            }
          : r
      ),
      playerPackages: approved
        ? prev.playerPackages.map((pkg) => {
            if (pkg.id !== req.playerPackageId) return pkg;
            const nextFreezeDays = pkg.freezeDaysTotal + freezeDays;
            const { expiryDate, isProvisionalExpiry } = calculatePackageExpiry(
              pkg.purchaseDate,
              pkg.firstClassDate,
              pkg.kind,
              nextFreezeDays
            );
            return {
              ...pkg,
              status: 'frozen',
              freezeStartDate: req.startDate,
              freezeEndDate: req.endDate,
              freezeDaysTotal: nextFreezeDays,
              expiryDate,
              isProvisionalExpiry,
            };
          })
        : prev.playerPackages,
      emails: [
        {
          id: uid('eml'),
          toEmail: account.email,
          subject: `Injury freeze ${approved ? 'approved' : 'declined'}`,
          body: approved
            ? `Your injury freeze from ${req.startDate} to ${req.endDate} (${freezeDays} days) was approved. Your package expiry has shifted out accordingly.`
            : `Your injury freeze request (${req.startDate} to ${req.endDate}) was declined by Admin.`,
          category: 'freeze',
          sentAt: prev.currentNowIso,
        },
        ...prev.emails,
      ],
      auditLogs: [
        {
          id: uid('aud'),
          action: approved ? 'FREEZE_APPROVED' : 'FREEZE_DECLINED',
          actor: decidedBy,
          target: player.name,
          details: `${req.startDate} to ${req.endDate} (${freezeDays} days).`,
          timestamp: prev.currentNowIso,
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast(
      approved ? 'success' : 'info',
      approved ? 'Injury freeze approved' : 'Injury freeze declined'
    );
    return { ok: true, message: 'Updated.' };
  };

  const extendPackage = (
    playerPackageId: string,
    newExpiryDate: string,
    reason: string,
    actorName: string
  ): ActionResult => {
    const pkg = state.playerPackages.find((p) => p.id === playerPackageId);
    if (!pkg || !newExpiryDate) {
      return { ok: false, message: 'Select a package and new expiry date.' };
    }
    const player = state.players.find((p) => p.id === pkg.playerId)!;
    const account = state.accounts.find((a) => a.id === player.accountId)!;

    setState((prev) => ({
      ...prev,
      playerPackages: prev.playerPackages.map((p) =>
        p.id === playerPackageId
          ? {
              ...p,
              expiryDate: newExpiryDate,
              status: p.status === 'expired' && p.creditsLeft > 0 ? 'active' : p.status,
            }
          : p
      ),
      emails: [
        {
          id: uid('eml'),
          toEmail: account.email,
          subject: `Package extended: ${pkg.name}`,
          body: `Your ${pkg.name} expiry date was extended to ${newExpiryDate}. Reason: ${reason || 'Admin extension'}.`,
          category: 'freeze',
          sentAt: prev.currentNowIso,
        },
        ...prev.emails,
      ],
      auditLogs: [
        {
          id: uid('aud'),
          action: 'PACKAGE_EXTENDED',
          actor: actorName,
          target: `${player.name} · ${pkg.name}`,
          details: `Extended to ${newExpiryDate}. Reason: ${reason || 'Admin extension'}`,
          timestamp: prev.currentNowIso,
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast('success', 'Package expiry extended', `${player.name} → ${newExpiryDate}`);
    return { ok: true, message: 'Extended.' };
  };

  const updatePlayerStatus = (
    playerId: string,
    newStatus: PlayerStatus,
    actorName: string
  ): ActionResult => {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, message: 'Player not found.' };

    setState((prev) => {
      if (newStatus === 'active') {
        // BR-26: Reinstates frozen credits when unblocked
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, status: 'active' } : p
          ),
          playerPackages: prev.playerPackages.map((pkg) =>
            pkg.playerId === playerId && pkg.previousStatusBeforeBlock
              ? {
                  ...pkg,
                  status: pkg.previousStatusBeforeBlock,
                  previousStatusBeforeBlock: undefined,
                }
              : pkg
          ),
          auditLogs: [
            {
              id: uid('aud'),
              action: 'PLAYER_UNBLOCKED',
              actor: actorName,
              target: player.name,
              details: 'Player reinstated to active; frozen package credits restored (BR-26).',
              timestamp: prev.currentNowIso,
            },
            ...prev.auditLogs,
          ],
        };
      }

      // BR-26: Cancel future bookings & freeze credits
      const futureBookings = prev.bookings.filter((b) => {
        if (b.playerId !== playerId || b.status !== 'confirmed') return false;
        const ses = prev.sessions.find((s) => s.id === b.sessionId);
        return ses && hoursUntilSession(ses, prev.currentNowIso) > 0;
      });
      const refundMap: Record<string, number> = {};
      for (const b of futureBookings) {
        refundMap[b.packageId] = (refundMap[b.packageId] ?? 0) + 1;
      }

      return {
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId ? { ...p, status: newStatus } : p
        ),
        bookings: prev.bookings.map((b) =>
          futureBookings.some((fb) => fb.id === b.id)
            ? {
                ...b,
                status: 'cancelled_by_academy',
                cancelledAt: prev.currentNowIso,
                cancelNote: `Account ${newStatus} (BR-26)`,
              }
            : b
        ),
        playerPackages: prev.playerPackages.map((pkg) => {
          if (pkg.playerId !== playerId) return pkg;
          const ref = refundMap[pkg.id] ?? 0;
          const restoredCredits = pkg.creditsLeft + ref;
          const prevStatus =
            pkg.status === 'used_up' && ref > 0 ? 'active' : pkg.status;
          return {
            ...pkg,
            creditsLeft: restoredCredits,
            previousStatusBeforeBlock:
              prevStatus === 'active' ? 'active' : pkg.previousStatusBeforeBlock,
            status: prevStatus === 'active' ? 'frozen' : prevStatus,
          };
        }),
        auditLogs: [
          {
            id: uid('aud'),
            action: `PLAYER_${newStatus.toUpperCase()}`,
            actor: actorName,
            target: player.name,
            details: `${futureBookings.length} future booking(s) cancelled and package credits frozen (BR-26).`,
            timestamp: prev.currentNowIso,
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast('info', `${player.name} marked ${newStatus}`);
    return { ok: true, message: 'Status updated.' };
  };

  const createCoachAccount = (name: string, email: string): ActionResult => {
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim() || !cleanEmail.includes('@')) {
      return { ok: false, message: 'Coach name and valid email are required.' };
    }
    if (state.accounts.some((a) => a.email === cleanEmail)) {
      return { ok: false, message: 'Email already exists.' };
    }
    setState((prev) => ({
      ...prev,
      accounts: [
        ...prev.accounts,
        {
          id: uid('acc-coach'),
          email: cleanEmail,
          passwordHash: 'argon2id$demo$coach12345678',
          role: 'coach',
          name: name.trim(),
          emailVerified: true,
          twoFactorEnabled: true,
          status: 'active',
          failedLoginAttempts: 0,
          lastActivityAt: prev.currentNowIso,
          createdAt: prev.currentNowIso,
        },
      ],
    }));
    pushToast('success', `Coach account created: ${name}`, 'Two-factor login enabled.');
    return { ok: true, message: 'Coach created.' };
  };

  const toggleCoachStatus = (accountId: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId
          ? { ...a, status: a.status === 'active' ? 'inactive' : 'active' }
          : a
      ),
    }));
  };

  const resolvePdpaRequest = (
    requestId: string,
    resolutionNote: string,
    resolvedBy: string
  ): ActionResult => {
    const req = state.pdpaRequests.find((r) => r.id === requestId);
    if (!req) return { ok: false, message: 'Request not found.' };

    setState((prev) => {
      let updatedPlayers = prev.players;
      let updatedAccounts = prev.accounts;
      if (req.type === 'deletion') {
        // BR-25: Anonymise personal data while keeping payment records
        updatedPlayers = prev.players.map((p) =>
          p.id === req.playerId
            ? {
                ...p,
                name: `Anonymised Player (${p.id.slice(-4)})`,
                phone: 'Redacted',
                emergencyContact: 'Redacted',
                healthConditions: '',
                photoUrl: undefined,
                status: 'closed',
              }
            : p
        );
        updatedAccounts = prev.accounts.map((a) =>
          a.id === req.accountId
            ? { ...a, email: `deleted-${a.id}@anonymised.local`, status: 'closed' }
            : a
        );
      }

      return {
        ...prev,
        players: updatedPlayers,
        accounts: updatedAccounts,
        pdpaRequests: prev.pdpaRequests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: 'completed',
                resolvedBy,
                resolvedAt: prev.currentNowIso,
                resolutionNote: resolutionNote.trim() || 'Handled per PDPA procedure.',
              }
            : r
        ),
        auditLogs: [
          {
            id: uid('aud'),
            action: `PDPA_${req.type.toUpperCase()}_RESOLVED`,
            actor: resolvedBy,
            target: `Request ${requestId}`,
            details: resolutionNote.trim() || 'Completed.',
            timestamp: prev.currentNowIso,
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast('success', 'PDPA request marked completed');
    return { ok: true, message: 'Resolved.' };
  };

  const runRetentionCheck = (actorName: string): ActionResult => {
    const nowDate = state.currentNowIso.slice(0, 10);
    const oneYearAgo = addDaysToDateStr(nowDate, -365);
    let closedCount = 0;

    setState((prev) => {
      const nextPlayers = prev.players.map((plr) => {
        if (plr.status === 'closed') return plr;
        const acc = prev.accounts.find((a) => a.id === plr.accountId);
        const pkgs = prev.playerPackages.filter((pk) => pk.playerId === plr.id);
        const latestActivity = acc?.lastActivityAt.slice(0, 10) ?? '2026-01-01';
        const latestClass = plr.lastClassAttendedAt ?? '2026-01-01';
        const latestExpiry = pkgs.reduce(
          (max, p) => (p.expiryDate > max ? p.expiryDate : max),
          '2026-01-01'
        );
        const latest = [latestActivity, latestClass, latestExpiry].sort().pop()!;
        if (latest < oneYearAgo) {
          closedCount++;
          return {
            ...plr,
            name: `Closed Player (${plr.id.slice(-4)})`,
            phone: 'Redacted',
            emergencyContact: 'Redacted',
            healthConditions: '',
            photoUrl: undefined,
            status: 'closed' as const,
          };
        }
        return plr;
      });

      return {
        ...prev,
        players: nextPlayers,
        auditLogs: [
          {
            id: uid('aud'),
            action: 'RETENTION_JOB_RUN',
            actor: actorName,
            target: 'All accounts (BR-25)',
            details: `Checked 1-year inactivity rule against ${oneYearAgo}. ${closedCount} account(s) anonymised.`,
            timestamp: prev.currentNowIso,
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast(
      'info',
      'Retention check completed',
      `${closedCount} account(s) met the 1-year closure threshold (BR-25).`
    );
    return { ok: true, message: `Closed ${closedCount} inactive accounts.` };
  };

  const setSimulatedTime = (iso: string) => {
    setState((prev) => ({ ...prev, currentNowIso: iso }));
  };

  const resetDemoData = () => {
    const fresh = createInitialAcademyState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    pushToast('info', 'Sample data reset');
  };

  return (
    <AcademyContext.Provider
      value={{
        state,
        currentAccount,
        activePlayer,
        parentChildren,
        toasts,
        dismissToast,
        pushToast,
        setSelectedChild,
        switchDemoAccount,
        loginWithEmail,
        logout,
        signupAccount,
        addChildToParent,
        verifyEmail,
        resendVerificationEmail,
        inviteChildTakeover,
        bookSession,
        cancelBooking,
        amendBooking,
        submitPendingPayment,
        updatePlayerDetails,
        updateHealthNotes,
        submitAppeal,
        submitFreezeRequest,
        toggleMarketingConsent,
        createPdpaRequest,
        logHealthView,
        markAttendance,
        decideAppeal,
        decideAssessment,
        changePlayerLevel,
        cancelSessionForWeather,
        saveClass,
        createSessions,
        deleteSession,
        addVenue,
        toggleVenueActive,
        addCategory,
        createPackageType,
        recordPayment,
        decideFreezeRequest,
        extendPackage,
        updatePlayerStatus,
        createCoachAccount,
        toggleCoachStatus,
        resolvePdpaRequest,
        runRetentionCheck,
        setSimulatedTime,
        resetDemoData,
      }}
    >
      {children}
    </AcademyContext.Provider>
  );
}

export function useAcademy() {
  const ctx = useContext(AcademyContext);
  if (!ctx) throw new Error('useAcademy must be used inside AcademyProvider');
  return ctx;
}
