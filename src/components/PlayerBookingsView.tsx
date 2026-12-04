import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import {
  diffDays,
  evaluateBookingChecks,
  formatDayDate,
  formatFullDate,
  formatShortDate,
  formatTimeRange12h,
  getFreeCancelDeadlineLabel,
  hoursUntilSession,
} from '../utils/rules';
import { ParentChildBanner } from './ParentChildBanner';

interface PlayerBookingsViewProps {
  onNavigate: (tab: string) => void;
}

export function PlayerBookingsView({ onNavigate }: PlayerBookingsViewProps) {
  const {
    state,
    currentAccount,
    activePlayer,
    cancelBooking,
    amendBooking,
  } = useAcademy();

  const [packageTab, setPackageTab] = useState<'active' | 'history'>('active');
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const [movingBookingId, setMovingBookingId] = useState<string | null>(null);
  const [targetSessionId, setTargetSessionId] = useState<string>('');

  const todayStr = state.currentNowIso.slice(0, 10);

  const playerBookings = useMemo(() => {
    if (!activePlayer) return [];
    return state.bookings.filter((b) => b.playerId === activePlayer.id);
  }, [state.bookings, activePlayer]);

  const upcomingBookings = useMemo(() => {
    return playerBookings
      .filter((b) => {
        if (b.status !== 'confirmed') return false;
        const ses = state.sessions.find((s) => s.id === b.sessionId);
        return ses && hoursUntilSession(ses, state.currentNowIso) > -1 && ses.status === 'scheduled';
      })
      .sort((a, b) => {
        const sa = state.sessions.find((s) => s.id === a.sessionId);
        const sb = state.sessions.find((s) => s.id === b.sessionId);
        return `${sa?.date}${sa?.startTime}`.localeCompare(`${sb?.date}${sb?.startTime}`);
      });
  }, [playerBookings, state.sessions, state.currentNowIso]);

  const pastBookings = useMemo(() => {
    const upcomingIds = new Set(upcomingBookings.map((u) => u.id));
    return playerBookings
      .filter((b) => !upcomingIds.has(b.id))
      .sort((a, b) => {
        const sa = state.sessions.find((s) => s.id === a.sessionId);
        const sb = state.sessions.find((s) => s.id === b.sessionId);
        return `${sb?.date ?? ''}`.localeCompare(`${sa?.date ?? ''}`);
      });
  }, [playerBookings, upcomingBookings, state.sessions]);

  const eligibleMoveSessions = useMemo(() => {
    if (!movingBookingId || !activePlayer) return [];
    const oldBooking = state.bookings.find((b) => b.id === movingBookingId);
    if (!oldBooking) return [];

    // Temporarily simulate freeing the credit from oldBooking
    const simulatedState = {
      ...state,
      playerPackages: state.playerPackages.map((p) =>
        p.id === oldBooking.packageId
          ? {
              ...p,
              creditsLeft: p.creditsLeft + 1,
              status: p.status === 'used_up' ? ('active' as const) : p.status,
            }
          : p
      ),
    };

    return state.sessions
      .filter((s) => s.id !== oldBooking.sessionId && s.status === 'scheduled' && s.date >= todayStr)
      .filter((s) => {
        const ev = evaluateBookingChecks(simulatedState, activePlayer.id, s.id, {
          ignoreBookingId: oldBooking.id,
        });
        return ev.eligible;
      })
      .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  }, [movingBookingId, activePlayer, state, todayStr]);

  const myPackages = useMemo(() => {
    if (!activePlayer) return [];
    return state.playerPackages.filter((p) => p.playerId === activePlayer.id);
  }, [state.playerPackages, activePlayer]);

  const activeOrFrozenPackages = myPackages.filter(
    (p) => p.status === 'active' || p.status === 'frozen'
  );
  const historyPackages = myPackages.filter(
    (p) => p.status === 'expired' || p.status === 'used_up'
  );

  if (!activePlayer) return null;

  const activeCancelBooking = cancellingBookingId
    ? upcomingBookings.find((b) => b.id === cancellingBookingId)
    : null;
  const activeCancelSession = activeCancelBooking
    ? state.sessions.find((s) => s.id === activeCancelBooking.sessionId)
    : null;
  const cancelIsInTime = activeCancelSession
    ? hoursUntilSession(activeCancelSession, state.currentNowIso) >= 24
    : true;

  const activeMoveBooking = movingBookingId
    ? upcomingBookings.find((b) => b.id === movingBookingId)
    : null;
  const activeMoveSession = activeMoveBooking
    ? state.sessions.find((s) => s.id === activeMoveBooking.sessionId)
    : null;
  const moveOldInTime = activeMoveSession
    ? hoursUntilSession(activeMoveSession, state.currentNowIso) >= 24
    : false;

  return (
    <div className="space-y-10">
      <ParentChildBanner onGoToProfile={() => onNavigate('profile')} />

      <div>
        <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
          My schedule
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-medium text-[#171514] mt-1">
          Bookings and packages
        </h1>
      </div>

      {/* Upcoming Bookings */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-medium text-[#171514]">Upcoming</h2>

        {upcomingBookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#665E55]">You have no upcoming bookings.</p>
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="px-4 py-2.5 rounded-xl bg-[#F2541B] text-white text-sm font-semibold cursor-pointer self-start"
            >
              Browse sessions
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingBookings.map((bkg) => {
              const ses = state.sessions.find((s) => s.id === bkg.sessionId)!;
              const cls = state.classes.find((c) => c.id === ses.classId)!;
              const venue = state.venues.find((v) => v.id === ses.venueId);
              const hrsLeft = hoursUntilSession(ses, state.currentNowIso);

              return (
                <article
                  key={bkg.id}
                  className="bg-white rounded-2xl border-2 border-[#F2541B] p-5 space-y-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#9A3412]">
                      {formatDayDate(ses.date)} · {formatTimeRange12h(ses.startTime, ses.endTime)} ·{' '}
                      {venue?.name}
                    </div>
                    <h3 className="text-lg font-bold text-[#171514]">{cls.name}</h3>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#DCFCE7] text-[#166534] text-xs font-semibold">
                        Confirmed
                      </span>
                      {bkg.isAssessment && (
                        <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FFF3ED] text-[#9A3412] text-xs font-semibold">
                          Assessment
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCancellingBookingId(null);
                        setMovingBookingId(bkg.id);
                        setTargetSessionId('');
                      }}
                      className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold text-[#171514] cursor-pointer transition-colors"
                    >
                      Move to another session
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMovingBookingId(null);
                        setCancellingBookingId(bkg.id);
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#F5D0BE] bg-[#FFF3ED] hover:bg-[#FFE6D9] text-xs font-semibold text-[#9A3412] cursor-pointer transition-colors"
                    >
                      Cancel booking
                    </button>
                  </div>

                  <p className="text-xs text-[#665E55]">
                    {hrsLeft >= 24
                      ? `Free until ${getFreeCancelDeadlineLabel(ses)}`
                      : 'Under 24 hours before start: cancelling forfeits the credit.'}
                  </p>
                </article>
              );
            })}
          </div>
        )}

        {/* Interactive Cancel / Move Action Panel */}
        {(activeCancelBooking || activeMoveBooking) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {activeCancelBooking && activeCancelSession && (
              <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
                <h3 className="text-xl font-serif font-medium text-[#171514]">
                  {cancelIsInTime ? 'Cancel in time' : 'Late cancel'}
                </h3>
                {cancelIsInTime ? (
                  <p className="text-sm text-[#4F4840]">
                    24 hours or more before start: your credit is returned.
                  </p>
                ) : (
                  <div className="p-3 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-sm text-[#7C2D12]">
                    Less than 24 hours before start: <strong>the credit is lost</strong>.
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      cancelBooking(
                        activeCancelBooking.id,
                        currentAccount?.role === 'parent' ? 'parent' : 'self',
                        currentAccount?.name ?? activePlayer.name
                      );
                      setCancellingBookingId(null);
                    }}
                    className={`flex-1 h-11 px-4 rounded-xl text-sm font-semibold cursor-pointer ${
                      cancelIsInTime
                        ? 'border border-[#171514] bg-white text-[#171514] hover:bg-[#FAF6F0]'
                        : 'bg-[#F2541B] text-white hover:bg-[#D9440F]'
                    }`}
                  >
                    {cancelIsInTime ? 'Cancel, return credit' : 'Cancel and lose credit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancellingBookingId(null)}
                    className="h-11 px-4 rounded-xl border border-[#E6DDD0] text-sm font-medium text-[#665E55] cursor-pointer"
                  >
                    Keep booking
                  </button>
                </div>
              </div>
            )}

            {activeMoveBooking && activeMoveSession && (
              <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
                <h3 className="text-xl font-serif font-medium text-[#171514]">
                  Move booking
                </h3>
                <p className="text-sm text-[#4F4840]">
                  Any session you are eligible for, at least 24 hours before both old and new.
                </p>

                {!moveOldInTime ? (
                  <div className="p-3 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#991B1B]">
                    This booking starts within 24 hours and can no longer be moved.
                  </div>
                ) : eligibleMoveSessions.length === 0 ? (
                  <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DDD0] text-xs text-[#665E55]">
                    No other eligible sessions are currently available to move into.
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                        New session
                      </label>
                      <select
                        value={targetSessionId || eligibleMoveSessions[0]?.id || ''}
                        onChange={(e) => setTargetSessionId(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
                      >
                        {eligibleMoveSessions.map((s) => {
                          const c = state.classes.find((cl) => cl.id === s.classId)!;
                          return (
                            <option key={s.id} value={s.id}>
                              {formatDayDate(s.date)} · {c.name} ({s.startTime})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <p className="text-xs text-[#665E55]">
                      Your old place is released only if the new booking succeeds.
                    </p>
                  </>
                )}

                <div className="flex flex-wrap gap-2">
                  {moveOldInTime && eligibleMoveSessions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = targetSessionId || eligibleMoveSessions[0].id;
                        const res = amendBooking(activeMoveBooking.id, chosen);
                        if (res.ok) setMovingBookingId(null);
                      }}
                      className="flex-1 h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
                    >
                      <span>Confirm move</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMovingBookingId(null)}
                    className="h-11 px-4 rounded-xl border border-[#E6DDD0] text-sm font-medium text-[#665E55] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Past Bookings Table */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-medium text-[#171514]">Past</h2>
        <div className="bg-white rounded-2xl border border-[#E6DDD0] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#E6DDD0] text-[11px] font-semibold uppercase tracking-wider text-[#665E55]">
                <th className="py-3.5 px-5">Date</th>
                <th className="py-3.5 px-5">Session</th>
                <th className="py-3.5 px-5">Booking</th>
                <th className="py-3.5 px-5">Attendance</th>
                <th className="py-3.5 px-5">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DDD0] text-sm">
              {pastBookings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 px-5 text-[#665E55]">
                    No past bookings yet.
                  </td>
                </tr>
              ) : (
                pastBookings.map((bkg) => {
                  const ses = state.sessions.find((s) => s.id === bkg.sessionId);
                  const cls = ses ? state.classes.find((c) => c.id === ses.classId) : null;
                  const att = state.attendance.find((a) => a.bookingId === bkg.id);

                  const bookingLabel =
                    bkg.status === 'cancelled_by_academy'
                      ? `Cancelled by academy${bkg.cancelNote ? ` (${bkg.cancelNote})` : ''}`
                      : bkg.status === 'late_cancelled'
                        ? 'Late-cancelled'
                        : bkg.status === 'cancelled'
                          ? 'Cancelled'
                          : 'Confirmed';

                  const creditLabel =
                    bkg.status === 'cancelled' || bkg.status === 'cancelled_by_academy'
                      ? 'Returned'
                      : 'Used / Lost';

                  return (
                    <tr key={bkg.id}>
                      <td className="py-3.5 px-5 tabular-nums whitespace-nowrap text-[#171514]">
                        {ses ? formatShortDate(ses.date) : '—'}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-[#171514]">
                        {cls?.name ?? 'Session'}
                      </td>
                      <td className="py-3.5 px-5 text-[#4F4840]">{bookingLabel}</td>
                      <td className="py-3.5 px-5">
                        {att ? (
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize ${
                              att.status === 'absent'
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : 'bg-[#DCFCE7] text-[#166534]'
                            }`}
                          >
                            {att.status}
                          </span>
                        ) : (
                          <span className="text-[#665E55]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-[#4F4840]">
                        {bkg.status === 'late_cancelled' || att?.status === 'absent'
                          ? 'Lost'
                          : creditLabel === 'Returned'
                            ? 'Returned'
                            : 'Used'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* My Packages */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">My packages</h2>
          <div className="flex items-center gap-1 p-1 bg-[#EFEAE2] rounded-full border border-[#E6DDD0]">
            <button
              type="button"
              onClick={() => setPackageTab('active')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                packageTab === 'active' ? 'bg-[#171514] text-white' : 'text-[#4F4840]'
              }`}
            >
              Active ({activeOrFrozenPackages.length})
            </button>
            <button
              type="button"
              onClick={() => setPackageTab('history')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                packageTab === 'history' ? 'bg-[#171514] text-white' : 'text-[#4F4840]'
              }`}
            >
              History ({historyPackages.length})
            </button>
          </div>
        </div>

        {packageTab === 'active' ? (
          activeOrFrozenPackages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 flex items-center justify-between gap-4">
              <p className="text-sm text-[#665E55]">No active packages right now.</p>
              <button
                type="button"
                onClick={() => onNavigate('packages')}
                className="px-4 py-2 rounded-xl bg-[#F2541B] text-white text-xs font-semibold cursor-pointer"
              >
                Buy a package
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeOrFrozenPackages.map((pkg) => {
                const daysLeft = diffDays(todayStr, pkg.expiryDate);
                const expiringSoon = pkg.status === 'active' && daysLeft <= 14;
                const tiedCount = state.bookings.filter(
                  (b) =>
                    b.packageId === pkg.id &&
                    b.status === 'confirmed' &&
                    (state.sessions.find((s) => s.id === b.sessionId)?.date ?? '') >= todayStr
                ).length;
                const usedCount = Math.max(0, pkg.totalCredits - pkg.creditsLeft - tiedCount);

                if (expiringSoon) {
                  return (
                    <article
                      key={pkg.id}
                      className="bg-[#171514] text-white rounded-2xl p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-base font-semibold">{pkg.name}</span>
                          <span className="px-2.5 py-0.5 rounded-md bg-[#7C2D12] text-[#FED7AA] text-xs font-semibold">
                            Expires in {Math.max(0, daysLeft)} days
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-5xl font-serif tabular-nums font-medium">
                            {pkg.creditsLeft}
                          </span>
                          <span className="text-sm text-white/75">
                            credits left · {tiedCount} tied to a booking · {usedCount} used
                          </span>
                        </div>
                        <div className="text-xs text-white/70 space-y-1">
                          <div>
                            Purchased {formatFullDate(pkg.purchaseDate)} · First class{' '}
                            {pkg.firstClassDate ? formatFullDate(pkg.firstClassDate) : 'not yet'}
                          </div>
                          <div>
                            Expires <strong className="text-white">{formatFullDate(pkg.expiryDate)}</strong>
                            {pkg.isProvisionalExpiry ? ' (provisional)' : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('packages')}
                        className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span>Renew</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </article>
                  );
                }

                return (
                  <article
                    key={pkg.id}
                    className="bg-white rounded-2xl border border-[#E6DDD0] p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-semibold text-[#171514]">
                          {pkg.name}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize ${
                            pkg.status === 'frozen'
                              ? 'bg-[#EFEAE2] text-[#4F4840]'
                              : 'bg-[#DCFCE7] text-[#166534]'
                          }`}
                        >
                          {pkg.status}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-serif tabular-nums font-medium text-[#171514]">
                          {pkg.creditsLeft}
                        </span>
                        <span className="text-sm text-[#665E55]">
                          credits left · {tiedCount} tied to a booking · {usedCount} used
                        </span>
                      </div>

                      <div className="text-xs text-[#665E55] space-y-1">
                        <div>
                          Purchased {formatFullDate(pkg.purchaseDate)} · First class:{' '}
                          {pkg.firstClassDate ? formatFullDate(pkg.firstClassDate) : 'not yet'}
                        </div>
                        <div>
                          Expires{' '}
                          <strong className="text-[#171514]">
                            {formatFullDate(pkg.expiryDate)}
                          </strong>
                          {pkg.isProvisionalExpiry ? ' (provisional)' : ''}
                        </div>
                        {pkg.status === 'frozen' && (
                          <div className="text-[#9A3412] font-medium pt-1">
                            Frozen {pkg.freezeStartDate ? formatFullDate(pkg.freezeStartDate) : ''} to{' '}
                            {pkg.freezeEndDate ? formatFullDate(pkg.freezeEndDate) : ''}. Cannot be used while frozen.
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {historyPackages.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 text-sm text-[#665E55]">
                No expired or used-up packages yet.
              </div>
            ) : (
              historyPackages.map((pkg) => (
                <article
                  key={pkg.id}
                  className="bg-white rounded-2xl border border-[#E6DDD0] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-[#171514]">{pkg.name}</span>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#EFEAE2] text-[#665E55] text-xs font-semibold">
                      {pkg.status === 'used_up' ? 'Used up' : 'Expired'}
                    </span>
                  </div>
                  <div className="text-xs text-[#665E55]">
                    Purchased {formatFullDate(pkg.purchaseDate)} · Expired{' '}
                    {formatFullDate(pkg.expiryDate)}
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        <p className="text-xs text-[#665E55]">
          Reminder emails go out 14 days and 3 days before expiry (BR-14).
        </p>
      </section>
    </div>
  );
}
