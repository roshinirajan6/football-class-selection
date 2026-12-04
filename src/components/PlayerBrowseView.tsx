import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Check } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CompetencyLevel } from '../types';
import {
  diffDays,
  evaluateBookingChecks,
  formatFullDate,
  formatShortDate,
  formatTimeRange12h,
  formatWeekdayShort,
  getSessionPlacesBooked,
} from '../utils/rules';
import { ParentChildBanner } from './ParentChildBanner';

interface PlayerBrowseViewProps {
  onSelectSession: (sessionId: string) => void;
  onNavigate: (tab: string) => void;
}

export function PlayerBrowseView({
  onSelectSession,
  onNavigate,
}: PlayerBrowseViewProps) {
  const { state, currentAccount, activePlayer } = useAcademy();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [dateRangePreset, setDateRangePreset] = useState<string>('dec2026');
  const [selectedVenueId, setSelectedVenueId] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');

  const todayStr = state.currentNowIso.slice(0, 10);

  const playerPackages = useMemo(() => {
    if (!activePlayer) return [];
    return state.playerPackages.filter((p) => p.playerId === activePlayer.id);
  }, [state.playerPackages, activePlayer]);

  const activeClassCredits = playerPackages
    .filter((p) => p.status === 'active' && p.creditType === 'class' && p.expiryDate >= todayStr)
    .reduce((sum, p) => sum + p.creditsLeft, 0);

  const activeGamesCredits = playerPackages
    .filter((p) => p.status === 'active' && p.creditType === 'games' && p.expiryDate >= todayStr)
    .reduce((sum, p) => sum + p.creditsLeft, 0);

  const soonestPackage = useMemo(() => {
    return [...playerPackages]
      .filter((p) => p.status === 'active' && p.creditsLeft > 0 && p.expiryDate >= todayStr)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
  }, [playerPackages, todayStr]);

  const heldCreditsOnSoonest = useMemo(() => {
    if (!soonestPackage || !activePlayer) return 0;
    return state.bookings.filter(
      (b) =>
        b.playerId === activePlayer.id &&
        b.packageId === soonestPackage.id &&
        b.status === 'confirmed' &&
        (state.sessions.find((s) => s.id === b.sessionId)?.date ?? '') >= todayStr
    ).length;
  }, [soonestPackage, activePlayer, state.bookings, state.sessions, todayStr]);

  const soonestHeldDateLabel = useMemo(() => {
    if (!soonestPackage || !activePlayer) return '';
    const bkg = state.bookings.find(
      (b) =>
        b.playerId === activePlayer.id &&
        b.packageId === soonestPackage.id &&
        b.status === 'confirmed' &&
        (state.sessions.find((s) => s.id === b.sessionId)?.date ?? '') >= todayStr
    );
    if (!bkg) return '';
    const ses = state.sessions.find((s) => s.id === bkg.sessionId);
    return ses ? formatShortDate(ses.date) : '';
  }, [soonestPackage, activePlayer, state.bookings, state.sessions, todayStr]);

  const daysUntilSoonest = soonestPackage
    ? diffDays(todayStr, soonestPackage.expiryDate)
    : null;

  const upcomingSessions = useMemo(() => {
    return state.sessions
      .filter((s) => s.status === 'scheduled' && s.date >= todayStr)
      .filter((s) => {
        const cls = state.classes.find((c) => c.id === s.classId);
        if (!cls) return false;
        if (selectedCategoryId !== 'all' && cls.categoryId !== selectedCategoryId)
          return false;
        if (selectedClassId !== 'all' && cls.id !== selectedClassId) return false;
        if (selectedVenueId !== 'all' && s.venueId !== selectedVenueId) return false;
        if (
          selectedLevel !== 'all' &&
          cls.requiredLevel !== (selectedLevel as CompetencyLevel)
        )
          return false;
        if (dateRangePreset === 'next7') {
          const d = diffDays(todayStr, s.date);
          if (d < 0 || d > 7) return false;
        } else if (dateRangePreset === 'dec2026') {
          if (s.date < '2026-12-05' || s.date > '2026-12-31') return false;
        }
        return true;
      })
      .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  }, [
    state.sessions,
    state.classes,
    todayStr,
    selectedCategoryId,
    selectedClassId,
    selectedVenueId,
    selectedLevel,
    dateRangePreset,
  ]);

  if (!activePlayer) {
    return (
      <div className="bg-white rounded-2xl border border-[#E6DDD0] p-8 text-center">
        <p className="text-sm text-[#665E55]">Select or create a player profile to browse sessions.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <ParentChildBanner onGoToProfile={() => onNavigate('profile')} />

      {/* Email unverified banner */}
      {currentAccount && !currentAccount.emailVerified && (
        <div className="bg-[#FFF3ED] border border-[#F5D0BE] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-[#7C2D12]">
            <strong>Verify your email before booking.</strong> A one-time link was sent to{' '}
            {currentAccount.email}.
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 rounded-xl bg-[#F2541B] text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Go to verification
          </button>
        </div>
      )}

      {/* Hero Section + Dark Credits Summary Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-4">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
            Hello, {activePlayer.name} · {activePlayer.competencyLevel}
            {activePlayer.proposedLevel ? ` (proposed ${activePlayer.proposedLevel})` : ''}
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-serif font-medium leading-[1.05] tracking-tight text-[#171514]">
            Find your next session.
          </h1>
          <p className="text-base text-[#665E55] max-w-xl">
            Check the level and venue, then reserve your place with one credit.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <a
              href="#choose-session"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold transition-colors"
            >
              <span>Browse sessions</span>
              <ArrowDown className="w-4 h-4" />
            </a>
            {activePlayer.status !== 'active' && (
              <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#FEE2E2] text-[#991B1B]">
                Profile status: {activePlayer.status}
              </span>
            )}
          </div>
        </div>

        {/* Dark Credits Card */}
        <div className="lg:col-span-5 bg-[#171514] text-white rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <p className="text-[11px] font-semibold tracking-widest uppercase text-white/60">
              Available credits
            </p>
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-serif tabular-nums font-medium">
                    {activeClassCredits}
                  </span>
                  <span className="text-sm text-white/80">Class</span>
                </div>
                <div className="text-xs text-white/55 mt-0.5">Trainings</div>
              </div>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-serif tabular-nums font-medium">
                    {activeGamesCredits}
                  </span>
                  <span className="text-sm text-white/80">Games</span>
                </div>
                <div className="text-xs text-white/55 mt-0.5">Friendlies and Leagues</div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-3">
            {soonestPackage ? (
              <>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {soonestPackage.name}
                  </div>
                  <div className="text-xs text-white/65 mt-0.5">
                    {heldCreditsOnSoonest > 0
                      ? `${heldCreditsOnSoonest} more held${soonestHeldDateLabel ? ` for ${soonestHeldDateLabel}` : ''}`
                      : 'Ready to book'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {daysUntilSoonest !== null && daysUntilSoonest <= 14 && (
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#7C2D12] text-[#FED7AA] text-[11px] font-semibold">
                      Expires in {daysUntilSoonest} days
                    </span>
                  )}
                  <div className="text-xs text-white/80 mt-1 tabular-nums">
                    {formatFullDate(soonestPackage.expiryDate)}
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full flex items-center justify-between gap-3">
                <span className="text-xs text-white/70">No active credit package</span>
                <button
                  type="button"
                  onClick={() => onNavigate('packages')}
                  className="px-3.5 py-1.5 rounded-lg bg-[#F2541B] text-white text-xs font-semibold cursor-pointer"
                >
                  Buy package
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Choose a session + Filters */}
      <section id="choose-session" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
              Upcoming
            </p>
            <h2 className="text-3xl font-serif font-medium text-[#171514] mt-0.5">
              Choose a session
            </h2>
          </div>

          {/* Category segmented filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-[#171514] text-white'
                  : 'bg-white border border-[#E6DDD0] text-[#4F4840] hover:border-[#171514]/40'
              }`}
            >
              All
            </button>
            {state.categories
              .filter((c) => c.active)
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategoryId === cat.id
                      ? 'bg-[#171514] text-white'
                      : 'bg-white border border-[#E6DDD0] text-[#4F4840] hover:border-[#171514]/40'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
          </div>
        </div>

        {/* 4-column Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1">
              Class
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              <option value="all">All classes</option>
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1">
              Date range
            </label>
            <select
              value={dateRangePreset}
              onChange={(e) => setDateRangePreset(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              <option value="dec2026">5 Dec – 31 Dec 2026</option>
              <option value="next7">Next 7 days</option>
              <option value="all">All upcoming dates</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1">
              Venue
            </label>
            <select
              value={selectedVenueId}
              onChange={(e) => setSelectedVenueId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              <option value="all">All venues</option>
              {state.venues
                .filter((v) => v.active)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1">
              Level
            </label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              <option value="all">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        {/* Session Cards Grid */}
        {upcomingSessions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6DDD0] p-10 text-center space-y-2">
            <p className="text-base font-medium text-[#171514]">
              No sessions match your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('all');
                setSelectedClassId('all');
                setDateRangePreset('all');
                setSelectedVenueId('all');
                setSelectedLevel('all');
              }}
              className="text-xs font-semibold text-[#F2541B] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upcomingSessions.map((ses) => {
              const cls = state.classes.find((c) => c.id === ses.classId)!;
              const cat = state.categories.find((c) => c.id === cls.categoryId)!;
              const venue = state.venues.find((v) => v.id === ses.venueId);
              const coachNames = ses.coachIds
                .map((id) => state.accounts.find((a) => a.id === id)?.name ?? 'Coach')
                .join(', ');
              const bookedCount = getSessionPlacesBooked(state, ses.id);
              const placesLeft = Math.max(0, ses.capacity - bookedCount);
              const fillPct = Math.min(100, Math.round((bookedCount / ses.capacity) * 100));

              const isBookedByPlayer = state.bookings.some(
                (b) =>
                  b.playerId === activePlayer.id &&
                  b.sessionId === ses.id &&
                  b.status === 'confirmed'
              );
              const evaluation = evaluateBookingChecks(state, activePlayer.id, ses.id);
              const firstFail = evaluation.firstFailedStep;

              return (
                <article
                  key={ses.id}
                  className={`bg-white rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isBookedByPlayer
                      ? 'border-2 border-[#F2541B]'
                      : 'border border-[#E6DDD0] hover:border-[#171514]/30'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#665E55]">
                          {formatWeekdayShort(ses.date)}
                        </div>
                        <div className="text-2xl font-serif font-medium text-[#171514] leading-tight">
                          {formatShortDate(ses.date)}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#4F4840] bg-[#FAF6F0] border border-[#E6DDD0] px-2.5 py-1 rounded-lg whitespace-nowrap">
                        {cls.requiredLevel}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-[#9A3412]">
                      {cat.name} · {formatTimeRange12h(ses.startTime, ses.endTime)} · Coach{' '}
                      {coachNames}
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#171514] leading-snug">
                        {cls.name}
                      </h3>
                      <p className="text-xs text-[#665E55] mt-0.5">
                        {venue?.name ?? 'Pitch'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {/* Capacity bar */}
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-1 bg-[#EFEAE2] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#171514] rounded-full"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                      <span className="text-xs text-[#665E55] tabular-nums whitespace-nowrap">
                        {placesLeft} places left
                      </span>
                    </div>

                    {/* Dynamic Action / Lock State */}
                    {isBookedByPlayer ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('bookings')}
                        className="w-full h-11 px-4 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-[#9A3412] text-sm font-semibold flex items-center justify-between cursor-pointer hover:bg-[#FFE6D9] transition-colors"
                      >
                        <span>Booked</span>
                        <Check className="w-4 h-4" />
                      </button>
                    ) : firstFail?.rule === 'BR-6' ? (
                      <button
                        type="button"
                        onClick={() => onSelectSession(ses.id)}
                        className="w-full h-11 px-4 rounded-xl bg-[#EFEAE2] text-[#665E55] text-sm font-medium text-left cursor-pointer hover:bg-[#E6DDD0] transition-colors"
                      >
                        Booking closed
                      </button>
                    ) : firstFail?.rule === 'BR-4' ? (
                      <button
                        type="button"
                        onClick={() => onSelectSession(ses.id)}
                        className="w-full h-11 px-4 rounded-xl bg-[#EFEAE2] text-[#665E55] text-sm font-medium text-left cursor-pointer"
                      >
                        Full
                      </button>
                    ) : firstFail?.rule === 'BR-3' ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[#665E55]">
                          Locked: {cls.requiredLevel} level required
                        </p>
                        <button
                          type="button"
                          onClick={() => onNavigate('profile')}
                          className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-sm font-semibold text-[#171514] flex items-center justify-between cursor-pointer transition-colors"
                        >
                          <span>Appeal my level</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    ) : firstFail?.rule === 'BR-2' ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[#665E55] leading-snug">
                          {firstFail.failMessage}
                        </p>
                        <button
                          type="button"
                          onClick={() => onNavigate('packages')}
                          className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-sm font-semibold text-[#171514] flex items-center justify-between cursor-pointer transition-colors"
                        >
                          <span>Renew package</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectSession(ses.id)}
                        className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-sm font-semibold text-[#171514] flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span>View session</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Simple by design section */}
      <section className="bg-[#EFEAE2]/75 rounded-2xl border border-[#E6DDD0] p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
            Simple by design
          </p>
          <h2 className="text-3xl font-serif font-medium text-[#171514] mt-1">
            One booking. One credit.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-[#E6DDD0] p-5 space-y-1.5">
            <div className="text-lg font-serif font-medium">01 Choose</div>
            <p className="text-sm text-[#665E55]">Sessions at your level or below.</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E6DDD0] p-5 space-y-1.5">
            <div className="text-lg font-serif font-medium">02 Confirm</div>
            <p className="text-sm text-[#665E55]">The package expiring soonest pays.</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E6DDD0] p-5 space-y-1.5">
            <div className="text-lg font-serif font-medium">03 Train</div>
            <p className="text-sm text-[#665E55]">
              Cancel 24 hours or more ahead to get the credit back.
            </p>
          </div>
        </div>

        <div className="bg-[#FFF3ED] border border-[#F5D0BE] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#7C2D12]">
          <strong>Package expiry:</strong> 4 months from purchase or 3 months from your first class, whichever is earlier.
        </div>
      </section>
    </div>
  );
}
