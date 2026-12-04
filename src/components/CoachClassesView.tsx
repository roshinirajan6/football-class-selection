import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Minus,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { AttendanceStatus } from '../types';
import {
  formatDayDate,
  formatTime12h,
  formatTimeRange12h,
  getSessionPlacesBooked,
  hoursSinceSessionEnd,
  hoursUntilSession,
} from '../utils/rules';

interface CoachClassesViewProps {
  selectedSessionId: string | null;
  onSelectSession: (sessionId: string | null) => void;
  onNavigate: (tab: string) => void;
}

export function CoachClassesView({
  selectedSessionId,
  onSelectSession,
  onNavigate,
}: CoachClassesViewProps) {
  const {
    state,
    currentAccount,
    markAttendance,
    bookSession,
    cancelBooking,
    cancelSessionForWeather,
    logHealthView,
    setSimulatedTime,
  } = useAcademy();

  const [sosPlayerId, setSosPlayerId] = useState<string | null>(null);
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInPlayerId, setWalkInPlayerId] = useState('');
  const [showCancelPlayer, setShowCancelPlayer] = useState(false);
  const [cancelBookingId, setCancelBookingId] = useState('');
  const [showWeatherModal, setShowWeatherModal] = useState(false);
  const [weatherReason, setWeatherReason] = useState(
    'Lightning alert (NEA Category 1)'
  );
  const [viewedHealthIds, setViewedHealthIds] = useState<Record<string, boolean>>({});

  const assignedSessions = useMemo(() => {
    if (!currentAccount) return [];
    const list = state.sessions.filter(
      (s) =>
        s.status === 'scheduled' &&
        (currentAccount.role === 'admin' || s.coachIds.includes(currentAccount.id))
    );
    return list.sort((a, b) =>
      `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)
    );
  }, [state.sessions, currentAccount]);

  const activeSession = selectedSessionId
    ? state.sessions.find((s) => s.id === selectedSessionId)
    : null;

  if (!currentAccount) return null;

  // C2: Class Detail & Attendance View
  if (activeSession) {
    const cls = state.classes.find((c) => c.id === activeSession.classId)!;
    const venue = state.venues.find((v) => v.id === activeSession.venueId);
    const confirmedBookings = state.bookings.filter(
      (b) => b.sessionId === activeSession.id && b.status === 'confirmed'
    );
    const hrsUntil = hoursUntilSession(activeSession, state.currentNowIso);
    const hrsSinceEnd = hoursSinceSessionEnd(activeSession, state.currentNowIso);
    const isAdmin = currentAccount.role === 'admin';
    const windowOpen = isAdmin || (hrsUntil <= 0.5 && hrsSinceEnd <= 48);

    const sosPlayer = sosPlayerId
      ? state.players.find((p) => p.id === sosPlayerId)
      : null;

    const bookedPlayerIds = new Set(confirmedBookings.map((b) => b.playerId));
    const walkInCandidates = state.players.filter(
      (p) => p.status === 'active' && !bookedPlayerIds.has(p.id)
    );

    const attStartLabel = (() => {
      const [h, m] = activeSession.startTime.split(':').map(Number);
      const totalM = h * 60 + m - 30;
      const nh = String(Math.floor(totalM / 60)).padStart(2, '0');
      const nm = String(totalM % 60).padStart(2, '0');
      return formatTime12h(`${nh}:${nm}`);
    })();

    const editEndDateLabel = (() => {
      const endMs = new Date(
        `${activeSession.date}T${activeSession.endTime}:00+08:00`
      ).getTime();
      const deadline = new Date(endMs + 48 * 60 * 60 * 1000);
      return deadline.toLocaleString('en-SG', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Singapore',
      });
    })();

    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectSession(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A3412] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>My classes</span>
          </button>
          <span className="px-3 py-1 rounded-lg bg-[#EFEAE2] text-xs font-semibold text-[#171514]">
            {cls.requiredLevel}
          </span>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
            {formatDayDate(activeSession.date)} · {formatTime12h(activeSession.startTime)} ·{' '}
            {venue?.name}
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-medium text-[#171514] mt-1">
            {cls.name}
          </h1>
          <p className="text-sm text-[#665E55] mt-1">
            {confirmedBookings.length} booked. Attendance opens {attStartLabel}; editable until{' '}
            {editEndDateLabel}.
          </p>
        </div>

        {/* Pitch clock simulation helper when session hasn't reached 30m before start */}
        {!windowOpen && hrsUntil > 0.5 && (
          <div className="bg-[#FFF3ED] border border-[#F5D0BE] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#7C2D12]">
              <strong>Attendance locked until {attStartLabel}</strong> (30 min before start). Need to test taking attendance now?
            </div>
            <button
              type="button"
              onClick={() => {
                const [h, m] = activeSession.startTime.split(':').map(Number);
                const mins = Math.max(0, h * 60 + m - 15);
                const hh = String(Math.floor(mins / 60)).padStart(2, '0');
                const mm = String(mins % 60).padStart(2, '0');
                setSimulatedTime(`${activeSession.date}T${hh}:${mm}:00+08:00`);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#F2541B] text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Simulate pitch time
            </button>
          </div>
        )}

        {/* Roster List */}
        {confirmedBookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6DDD0] p-8 text-center text-sm text-[#665E55]">
            No players currently booked for this session.
          </div>
        ) : (
          <div className="space-y-4">
            {confirmedBookings.map((bkg) => {
              const plr = state.players.find((p) => p.id === bkg.playerId)!;
              const att = state.attendance.find((a) => a.bookingId === bkg.id);
              const initials = plr.name
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              const hasHealth = Boolean(plr.healthConditions.trim());
              const healthRevealed = viewedHealthIds[plr.id];

              return (
                <article
                  key={bkg.id}
                  className="bg-white rounded-2xl border border-[#E6DDD0] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {plr.photoUrl ? (
                        <img
                          src={plr.photoUrl}
                          alt={plr.name}
                          className="w-12 h-12 rounded-full object-cover border border-[#E6DDD0] shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-[#EFEAE2] border border-[#E6DDD0] flex items-center justify-center font-semibold text-sm text-[#171514] shrink-0">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#171514] truncate">
                          {plr.name}
                        </h3>
                        <p className="text-xs text-[#665E55]">
                          {plr.competencyLevel}
                          {plr.proposedLevel
                            ? ` · proposed ${plr.proposedLevel} (assessment)`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSosPlayerId(plr.id)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E6DDD0] bg-white hover:border-[#F2541B] text-xs font-semibold text-[#171514] flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#F2541B]" />
                      <span>SOS call</span>
                    </button>
                  </div>

                  {/* Health note (logged view per PRD §9) */}
                  <div className="text-sm text-[#4F4840]">
                    {hasHealth ? (
                      healthRevealed ? (
                        <div className="px-3 py-2 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
                          <strong>Health:</strong> {plr.healthConditions}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setViewedHealthIds((prev) => ({ ...prev, [plr.id]: true }));
                            logHealthView(currentAccount.name, plr.name, cls.name);
                          }}
                          className="text-xs font-semibold text-[#9A3412] underline cursor-pointer"
                        >
                          Health note on file — tap to view (access logged)
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-[#665E55]">No conditions listed</span>
                    )}
                  </div>

                  {/* Attendance Buttons */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['present', 'late', 'absent'] as AttendanceStatus[]).map(
                      (statusOpt) => {
                        const isSelected = att?.status === statusOpt;
                        return (
                          <button
                            key={statusOpt}
                            type="button"
                            onClick={() =>
                              markAttendance(
                                activeSession.id,
                                bkg.id,
                                statusOpt,
                                currentAccount.name,
                                isAdmin
                              )
                            }
                            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold capitalize border cursor-pointer transition-colors ${
                              isSelected
                                ? statusOpt === 'absent'
                                  ? 'bg-[#991B1B] text-white border-[#991B1B]'
                                  : 'bg-[#171514] text-white border-[#171514]'
                                : 'bg-white border-[#E6DDD0] text-[#171514] hover:border-[#171514]'
                            }`}
                          >
                            {statusOpt}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {plr.proposedLevel && (
                    <div className="pt-1 flex items-center justify-between text-xs border-t border-[#E6DDD0]/70">
                      <span className="text-[#9A3412] font-medium">
                        First-class assessment pending ({plr.proposedLevel})
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('reviews')}
                        className="font-semibold text-[#171514] underline cursor-pointer"
                      >
                        Decide in Reviews →
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <p className="text-xs text-[#665E55]">
          Absent (no-show) loses the credit.
        </p>

        {/* Coach Action Bars */}
        <div className="space-y-3">
          {/* Add walk-in */}
          <div className="bg-white rounded-2xl border border-[#E6DDD0] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowWalkIn((v) => !v)}
              className="w-full h-12 px-5 flex items-center justify-between text-sm font-semibold text-[#171514] cursor-pointer hover:bg-[#FAF6F0]"
            >
              <span>Add walk-in (needs valid package)</span>
              <Plus className="w-4 h-4" />
            </button>
            {showWalkIn && (
              <div className="p-4 border-t border-[#E6DDD0] flex flex-col sm:flex-row gap-2.5">
                <select
                  value={walkInPlayerId || walkInCandidates[0]?.id || ''}
                  onChange={(e) => setWalkInPlayerId(e.target.value)}
                  className="flex-1 h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
                >
                  {walkInCandidates.length === 0 ? (
                    <option value="">No eligible active players left</option>
                  ) : (
                    walkInCandidates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.competencyLevel})
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  disabled={walkInCandidates.length === 0}
                  onClick={() => {
                    const pid = walkInPlayerId || walkInCandidates[0]?.id;
                    if (!pid) return;
                    const res = bookSession(
                      pid,
                      activeSession.id,
                      isAdmin ? 'admin' : 'coach',
                      currentAccount.name,
                      true // Walk-in bypasses 24h cutoff
                    );
                    if (res.ok) setShowWalkIn(false);
                  }}
                  className="h-11 px-5 rounded-xl bg-[#F2541B] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Book walk-in (1 credit)
                </button>
              </div>
            )}
          </div>

          {/* Cancel a player's booking */}
          <div className="bg-white rounded-2xl border border-[#E6DDD0] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCancelPlayer((v) => !v)}
              className="w-full h-12 px-5 flex items-center justify-between text-sm font-semibold text-[#171514] cursor-pointer hover:bg-[#FAF6F0]"
            >
              <span>Cancel a player&apos;s booking</span>
              <Minus className="w-4 h-4" />
            </button>
            {showCancelPlayer && (
              <div className="p-4 border-t border-[#E6DDD0] flex flex-col sm:flex-row gap-2.5">
                <select
                  value={cancelBookingId || confirmedBookings[0]?.id || ''}
                  onChange={(e) => setCancelBookingId(e.target.value)}
                  className="flex-1 h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
                >
                  {confirmedBookings.length === 0 ? (
                    <option value="">No bookings to cancel</option>
                  ) : (
                    confirmedBookings.map((b) => {
                      const p = state.players.find((pl) => pl.id === b.playerId);
                      return (
                        <option key={b.id} value={b.id}>
                          {p?.name}
                        </option>
                      );
                    })
                  )}
                </select>
                <button
                  type="button"
                  disabled={confirmedBookings.length === 0}
                  onClick={() => {
                    const bid = cancelBookingId || confirmedBookings[0]?.id;
                    if (!bid) return;
                    cancelBooking(
                      bid,
                      isAdmin ? 'admin' : 'coach',
                      currentAccount.name
                    );
                    setShowCancelPlayer(false);
                  }}
                  className="h-11 px-5 rounded-xl bg-[#171514] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Confirm cancel
                </button>
              </div>
            )}
          </div>

          {/* Cancel session: weather or venue */}
          <button
            type="button"
            onClick={() => setShowWeatherModal(true)}
            className="w-full h-12 px-5 rounded-2xl bg-[#FFF3ED] border border-[#F5D0BE] hover:bg-[#FFE6D9] text-sm font-semibold text-[#9A3412] flex items-center justify-between cursor-pointer transition-colors"
          >
            <span>Cancel session: weather or venue</span>
            <AlertTriangle className="w-4 h-4" />
          </button>

          <p className="text-xs text-[#665E55]">
            Cancelling returns every credit and emails all players (BR-21).
          </p>
        </div>

        {/* SOS Modal */}
        {sosPlayer && (
          <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-sm p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-serif font-medium">
                  Emergency contact · {sosPlayer.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setSosPlayerId(null)}
                  className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-sm">
                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DDD0]">
                  <div className="text-xs text-[#665E55]">Emergency contact</div>
                  <div className="font-semibold text-[#171514] mt-0.5">
                    {sosPlayer.emergencyContact || 'Not provided'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DDD0]">
                  <div className="text-xs text-[#665E55]">Player phone</div>
                  <div className="font-semibold text-[#171514] mt-0.5">
                    {sosPlayer.phone || 'Not provided'}
                  </div>
                </div>
                {sosPlayer.healthConditions && (
                  <div className="p-3 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
                    <strong>Health:</strong> {sosPlayer.healthConditions}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSosPlayerId(null)}
                className="w-full h-11 rounded-xl bg-[#171514] text-white text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Weather Cancel Confirmation Modal */}
        {showWeatherModal && (
          <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-md p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-serif font-medium">
                  Cancel session for weather or venue
                </h3>
                <button
                  type="button"
                  onClick={() => setShowWeatherModal(false)}
                  className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#4F4840]">
                All {confirmedBookings.length} booked player(s) will receive their credit back and an email notification immediately.
              </p>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Reason</label>
                <input
                  type="text"
                  value={weatherReason}
                  onChange={(e) => setWeatherReason(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    cancelSessionForWeather(
                      activeSession.id,
                      weatherReason,
                      currentAccount.name
                    );
                    setShowWeatherModal(false);
                    onSelectSession(null);
                  }}
                  className="flex-1 h-11 rounded-xl bg-[#F2541B] text-white text-sm font-semibold cursor-pointer"
                >
                  Cancel & refund all
                </button>
                <button
                  type="button"
                  onClick={() => setShowWeatherModal(false)}
                  className="h-11 px-4 rounded-xl border border-[#E6DDD0] text-sm font-medium cursor-pointer"
                >
                  Keep session
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // C1: My Assigned Classes List
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
          Assigned to me
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-medium text-[#171514] mt-1">
          Upcoming sessions
        </h1>
      </div>

      {assignedSessions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E6DDD0] p-8 text-sm text-[#665E55]">
          No upcoming sessions assigned to you right now.
        </div>
      ) : (
        <div className="space-y-4">
          {assignedSessions.map((ses, idx) => {
            const cls = state.classes.find((c) => c.id === ses.classId)!;
            const venue = state.venues.find((v) => v.id === ses.venueId);
            const bookedCount = getSessionPlacesBooked(state, ses.id);
            const fillPct = Math.min(100, Math.round((bookedCount / ses.capacity) * 100));
            const bookedPlayers = state.bookings
              .filter((b) => b.sessionId === ses.id && b.status === 'confirmed')
              .map((b) => state.players.find((p) => p.id === b.playerId))
              .filter(Boolean);

            const hasHealthNote = bookedPlayers.some((p) =>
              Boolean(p?.healthConditions.trim())
            );
            const hasProposal = bookedPlayers.some((p) => Boolean(p?.proposedLevel));
            const isFirst = idx === 0;

            return (
              <article
                key={ses.id}
                className={`bg-white rounded-2xl p-6 space-y-4 ${
                  isFirst ? 'border-2 border-[#F2541B]' : 'border border-[#E6DDD0]'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#9A3412]">
                    {formatDayDate(ses.date)} · {formatTimeRange12h(ses.startTime, ses.endTime)} ·{' '}
                    {venue?.name}
                  </div>
                  <h2 className="text-2xl font-serif font-medium text-[#171514]">
                    {cls.name}
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-[#EFEAE2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#171514] rounded-full"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <span className="text-sm text-[#4F4840] tabular-nums whitespace-nowrap">
                    {bookedCount} of {ses.capacity}
                  </span>
                </div>

                {(hasHealthNote || hasProposal) && (
                  <div className="flex flex-wrap gap-2">
                    {hasHealthNote && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold">
                        Health note
                      </span>
                    )}
                    {hasProposal && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FFF3ED] text-[#9A3412] text-xs font-semibold">
                        Level proposal
                      </span>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onSelectSession(ses.id)}
                  className={`w-full h-12 px-5 rounded-xl text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isFirst
                      ? 'bg-[#F2541B] hover:bg-[#D9440F] text-white'
                      : 'border border-[#171514]/25 bg-white hover:border-[#171514] text-[#171514]'
                  }`}
                >
                  <span>Open class</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
