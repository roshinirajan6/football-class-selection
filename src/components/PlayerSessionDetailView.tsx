import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import {
  evaluateBookingChecks,
  formatDayDate,
  formatShortDate,
  formatTimeRange12h,
  getFreeCancelDeadlineLabel,
  getSessionPlacesBooked,
} from '../utils/rules';
import { ParentChildBanner } from './ParentChildBanner';

interface PlayerSessionDetailViewProps {
  sessionId: string;
  onBack: () => void;
  onNavigate: (tab: string) => void;
}

export function PlayerSessionDetailView({
  sessionId,
  onBack,
  onNavigate,
}: PlayerSessionDetailViewProps) {
  const { state, currentAccount, activePlayer, bookSession } = useAcademy();

  const session = state.sessions.find((s) => s.id === sessionId);
  const cls = session ? state.classes.find((c) => c.id === session.classId) : undefined;
  const cat = cls ? state.categories.find((c) => c.id === cls.categoryId) : undefined;
  const venue = session ? state.venues.find((v) => v.id === session.venueId) : undefined;

  if (!activePlayer || !session || !cls || !cat) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to sessions</span>
        </button>
        <div className="bg-white rounded-2xl border border-[#E6DDD0] p-8 text-sm text-[#665E55]">
          Session not found.
        </div>
      </div>
    );
  }

  const coachNames = session.coachIds
    .map((id) => state.accounts.find((a) => a.id === id)?.name ?? 'Coach')
    .join(', ');
  const booked = getSessionPlacesBooked(state, session.id);
  const placesLeft = Math.max(0, session.capacity - booked);
  const evaluation = evaluateBookingChecks(state, activePlayer.id, session.id);
  const creditLabel = cat.creditType === 'class' ? 'Class' : 'Games';

  const handleConfirm = () => {
    const res = bookSession(
      activePlayer.id,
      session.id,
      currentAccount?.role === 'parent' ? 'parent' : 'self',
      currentAccount?.name ?? activePlayer.name
    );
    if (res.ok) {
      onNavigate('bookings');
    }
  };

  const handleFailAction = (target?: string) => {
    if (target === 'packages') onNavigate('packages');
    else if (target === 'appeal' || target === 'profile' || target === 'verify')
      onNavigate('profile');
    else if (target === 'bookings') onNavigate('bookings');
    else onBack();
  };

  const referenceFailureCards = [
    {
      num: 'Check 1',
      title: 'Verify your email or accept the latest consents.',
      cta: 'Resend link',
      target: 'verify',
    },
    {
      num: 'Check 2',
      title: `You need a valid ${creditLabel} package for this date.`,
      cta: 'Buy or renew',
      target: 'packages',
    },
    {
      num: 'Check 3',
      title: `${cls.requiredLevel} level required.`,
      cta: 'Appeal my level',
      target: 'appeal',
    },
    {
      num: 'Check 4',
      title: 'This session is full.',
      cta: 'Pick another',
      target: 'sessions',
    },
    {
      num: 'Check 5',
      title: 'This clashes with an existing overlapping booking.',
      cta: 'View that booking',
      target: 'bookings',
    },
    {
      num: 'Check 6',
      title: 'Booking closed: the session starts within 24 hours.',
      cta: 'Pick a later session',
      target: 'sessions',
    },
  ];

  return (
    <div className="space-y-8">
      <ParentChildBanner onGoToProfile={() => onNavigate('profile')} />

      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to sessions</span>
      </button>

      {/* Main 2-column summary + checks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Session Booking Card */}
        <section className="lg:col-span-6 bg-white rounded-2xl border-2 border-[#F2541B] p-6 space-y-5">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
              {cat.name} · {cls.requiredLevel}
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif font-medium text-[#171514] mt-1">
              {cls.name}
            </h1>
            <p className="text-base text-[#171514] mt-1.5">
              {formatDayDate(session.date)} ·{' '}
              {formatTimeRange12h(session.startTime, session.endTime)} SGT
            </p>
            <p className="text-xs text-[#665E55] mt-1 tabular-nums">
              {venue?.name ?? 'Pitch'} · Coach {coachNames} · {placesLeft} of{' '}
              {session.capacity} places left
            </p>
            {cls.description && (
              <p className="text-sm text-[#4F4840] mt-3 leading-relaxed">
                {cls.description}
              </p>
            )}
          </div>

          <div className="border-t border-[#E6DDD0] pt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#665E55]">Cost</span>
              <span className="font-semibold text-[#171514]">1 {creditLabel} credit</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#665E55]">Paid from (expires soonest)</span>
              <span className="font-semibold text-[#171514]">
                {evaluation.selectedPackage
                  ? `${evaluation.selectedPackage.name} · ${formatShortDate(evaluation.selectedPackage.expiryDate)}`
                  : 'No eligible package'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#665E55]">{creditLabel} credits after booking</span>
              <span className="font-semibold tabular-nums text-[#171514]">
                {evaluation.selectedPackage
                  ? Math.max(0, evaluation.selectedPackage.creditsLeft - 1)
                  : 0}
              </span>
            </div>
          </div>

          <div className="bg-[#FFF3ED] border border-[#F5D0BE] rounded-xl p-3.5 text-xs text-[#7C2D12] leading-relaxed">
            Free cancellation or move until{' '}
            <strong>{getFreeCancelDeadlineLabel(session)}</strong>. After that the credit is
            lost.
          </div>

          {evaluation.isAssessmentBooking && (
            <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl p-3.5 text-xs text-[#166534] leading-relaxed">
              <strong>First-class assessment:</strong> This session will be flagged for the
              coach to assess your proposed {activePlayer.proposedLevel} level (BR-16).
            </div>
          )}

          {evaluation.eligible ? (
            <button
              type="button"
              onClick={handleConfirm}
              className="w-full h-12 px-5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>Confirm booking</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#991B1B]">
                Stopped at {evaluation.firstFailedStep?.rule}:{' '}
                {evaluation.firstFailedStep?.failMessage}
              </div>
              <button
                type="button"
                onClick={() => handleFailAction(evaluation.firstFailedStep?.actionTarget)}
                className="w-full h-12 px-5 rounded-xl bg-[#171514] hover:bg-[#2A2725] text-white font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>{evaluation.firstFailedStep?.actionLabel ?? 'Back to sessions'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>

        {/* Live 6-step Eligibility Checker */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <div>
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Checks before confirming
            </h2>
            <p className="text-xs text-[#665E55] mt-1">
              Run in order. The first failure stops the booking.
            </p>
          </div>

          <div className="divide-y divide-[#E6DDD0]">
            {evaluation.steps.map((step, idx) => (
              <div
                key={step.rule}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="tabular-nums text-xs font-mono text-[#665E55]">
                    {idx + 1}
                  </span>
                  <span className="text-[#171514] truncate">{step.label}</span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-xs font-semibold shrink-0 ${
                    step.passed
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {step.passed ? 'Pass' : 'Fail'}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* When a check fails reference grid */}
      <section className="space-y-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
            When a check fails
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-medium text-[#171514] mt-0.5">
            One plain message and a next step
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {referenceFailureCards.map((card, i) => {
            const matchingStep = evaluation.steps[i];
            const isCurrentFailure =
              evaluation.firstFailedStep?.rule === matchingStep?.rule;
            return (
              <div
                key={card.num}
                className={`bg-white rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  isCurrentFailure
                    ? 'border-2 border-[#F2541B]'
                    : 'border border-[#E6DDD0]'
                }`}
              >
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FEE2E2] text-[#991B1B] text-[11px] font-semibold">
                    {card.num}
                  </span>
                  <p className="text-sm font-semibold text-[#171514] leading-snug">
                    {isCurrentFailure && matchingStep?.failMessage
                      ? matchingStep.failMessage
                      : card.title}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleFailAction(card.target)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold text-[#171514] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>{card.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="bg-[#FFF3ED] border border-[#F5D0BE] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#7C2D12]">
          <strong>New player assessment:</strong> one session at your proposed level can be booked with a trial or credit. It is marked as an assessment for the coach.
        </div>
      </section>
    </div>
  );
}
