import React, { useMemo, useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CompetencyLevel } from '../types';
import { formatDayDate, formatFullDate, formatShortDate } from '../utils/rules';

export function AdminPeopleView() {
  const {
    state,
    currentAccount,
    changePlayerLevel,
    updatePlayerDetails,
    updatePlayerStatus,
    bookSession,
    cancelBooking,
    createCoachAccount,
    toggleCoachStatus,
    decideAppeal,
    resolvePdpaRequest,
    runRetentionCheck,
    logHealthView,
  } = useAcademy();

  const [search, setSearch] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState(
    state.players[0]?.id ?? ''
  );
  const [recordTab, setRecordTab] = useState<
    'profile' | 'packages' | 'bookings' | 'history'
  >('profile');

  // Level editor inside Player Record
  const selectedPlayer = state.players.find((p) => p.id === selectedPlayerId);
  const [setLevelVal, setSetLevelVal] = useState<CompetencyLevel>(
    selectedPlayer?.competencyLevel ?? 'Intermediate'
  );
  const [levelNote, setLevelNote] = useState('');
  const [healthRevealed, setHealthRevealed] = useState(false);

  // Coach creation
  const [newCoachName, setNewCoachName] = useState('');
  const [newCoachEmail, setNewCoachEmail] = useState('');

  // Modals
  const [showBookBehalfModal, setShowBookBehalfModal] = useState(false);
  const [behalfSessionId, setBehalfSessionId] = useState(
    state.sessions.find((s) => s.status === 'scheduled')?.id ?? ''
  );
  const [pdpaModalId, setPdpaModalId] = useState<string | null>(null);
  const [pdpaResolutionNote, setPdpaResolutionNote] = useState('');
  const [showAuditModal, setShowAuditModal] = useState(false);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.players;
    return state.players.filter((p) => {
      const acc = state.accounts.find((a) => a.id === p.accountId);
      return (
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (acc?.email.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.players, state.accounts, search]);

  if (!currentAccount) return null;

  const coaches = state.accounts.filter((a) => a.role === 'coach');
  const pendingAppeals = state.appeals.filter((a) => a.status === 'pending');
  const openPdpa = state.pdpaRequests.filter((r) => r.status === 'open');
  const activePdpaReq = pdpaModalId
    ? state.pdpaRequests.find((r) => r.id === pdpaModalId)
    : null;

  const selectPlayer = (pid: string) => {
    setSelectedPlayerId(pid);
    setHealthRevealed(false);
    const p = state.players.find((pl) => pl.id === pid);
    if (p) setSetLevelVal(p.competencyLevel);
  };

  const handleReplacePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPlayer) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updatePlayerDetails(
          selectedPlayer.id,
          {
            name: selectedPlayer.name,
            phone: selectedPlayer.phone,
            emergencyContact: selectedPlayer.emergencyContact,
            photoUrl: reader.result,
          },
          currentAccount.name
        );
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
          Accounts
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-medium text-[#171514] mt-1">
          Players and coaches
        </h1>
      </div>

      {/* Search Bar */}
      <div>
        <label className="block text-xs font-semibold text-[#171514] mb-1.5">
          Search players
        </label>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name, email or phone"
          className="w-full h-11 px-4 rounded-xl border border-[#E6DDD0] bg-white text-sm focus:outline-none focus:border-[#F2541B]"
        />
      </div>

      {/* Players Table */}
      <section className="bg-white rounded-2xl border border-[#E6DDD0] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#E6DDD0] text-[11px] font-semibold uppercase tracking-wider text-[#665E55]">
              <th className="py-3.5 px-5">Player</th>
              <th className="py-3.5 px-5">Level</th>
              <th className="py-3.5 px-5">Status</th>
              <th className="py-3.5 px-5">Credits (Class / Games)</th>
              <th className="py-3.5 px-5">Open items</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6DDD0] text-sm">
            {filteredPlayers.map((plr) => {
              const pkgs = state.playerPackages.filter((p) => p.playerId === plr.id);
              const clsCredits = pkgs
                .filter((p) => p.status === 'active' && p.creditType === 'class')
                .reduce((s, p) => s + p.creditsLeft, 0);
              const gmsCredits = pkgs
                .filter((p) => p.status === 'active' && p.creditType === 'games')
                .reduce((s, p) => s + p.creditsLeft, 0);
              const allFrozen =
                pkgs.length > 0 && pkgs.every((p) => p.status === 'frozen');

              const openItems: string[] = [];
              if (plr.proposedLevel) openItems.push('Assessment');
              if (
                state.appeals.some(
                  (a) => a.playerId === plr.id && a.status === 'pending'
                )
              ) {
                openItems.push('Appeal');
              }
              if (
                state.freezeRequests.some(
                  (f) => f.playerId === plr.id && f.status === 'pending'
                )
              ) {
                openItems.push('Freeze');
              }

              return (
                <tr
                  key={plr.id}
                  onClick={() => selectPlayer(plr.id)}
                  className={`cursor-pointer transition-colors ${
                    selectedPlayerId === plr.id
                      ? 'bg-[#FFF3ED]/60'
                      : 'hover:bg-[#FAF6F0]/60'
                  }`}
                >
                  <td className="py-3.5 px-5 font-semibold text-[#F2541B] underline">
                    {plr.name}
                  </td>
                  <td className="py-3.5 px-5 text-[#171514]">{plr.competencyLevel}</td>
                  <td className="py-3.5 px-5">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize ${
                        plr.status === 'active'
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : 'bg-[#FEE2E2] text-[#991B1B]'
                      }`}
                    >
                      {plr.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 tabular-nums text-[#171514]">
                    {allFrozen || plr.status !== 'active'
                      ? 'Frozen'
                      : `${clsCredits} / ${gmsCredits}`}
                  </td>
                  <td className="py-3.5 px-5 text-[#4F4840]">
                    {openItems.length > 0 ? openItems.join(', ') : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Player Record Inspector */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-5">
          {selectedPlayer ? (
            <>
              <div className="flex items-center gap-3.5">
                {selectedPlayer.photoUrl ? (
                  <img
                    src={selectedPlayer.photoUrl}
                    alt={selectedPlayer.name}
                    className="w-12 h-12 rounded-full object-cover border border-[#E6DDD0]"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#EFEAE2] border border-[#E6DDD0] flex items-center justify-center font-semibold text-sm text-[#171514]">
                    {selectedPlayer.name
                      .split(' ')
                      .map((s) => s[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-serif font-medium text-[#171514]">
                    {selectedPlayer.name}
                  </h2>
                  <p className="text-xs text-[#665E55]">
                    Player record · {selectedPlayer.status}
                  </p>
                </div>
              </div>

              {/* Record Sub-tabs */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'profile', label: 'Profile' },
                    { id: 'packages', label: 'Packages' },
                    { id: 'bookings', label: 'Bookings' },
                    { id: 'history', label: 'Level history' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRecordTab(t.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                      recordTab === t.id
                        ? 'bg-[#171514] text-white border-[#171514]'
                        : 'bg-white border-[#E6DDD0] text-[#4F4840]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {recordTab === 'profile' && (
                <div className="space-y-4">
                  <div className="text-xs text-[#4F4840]">
                    {selectedPlayer.healthConditions ? (
                      healthRevealed ? (
                        <div className="p-3 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-[#7C2D12]">
                          <strong>Health:</strong> {selectedPlayer.healthConditions} (logged)
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setHealthRevealed(true);
                            logHealthView(
                              currentAccount.name,
                              selectedPlayer.name,
                              'Admin Player Record'
                            );
                          }}
                          className="font-semibold text-[#9A3412] underline cursor-pointer"
                        >
                          Health notes on file — click to view (views are logged)
                        </button>
                      )
                    ) : (
                      <span>Health: None listed (views are logged)</span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Set level
                    </label>
                    <select
                      value={setLevelVal}
                      onChange={(e) =>
                        setSetLevelVal(e.target.value as CompetencyLevel)
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Note to player
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={levelNote}
                        onChange={(e) => setLevelNote(e.target.value)}
                        placeholder="Required note for level change"
                        className="flex-1 h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = changePlayerLevel(
                            selectedPlayer.id,
                            setLevelVal,
                            levelNote,
                            currentAccount.name
                          );
                          if (res.ok) setLevelNote('');
                        }}
                        className="h-11 px-4 rounded-xl bg-[#171514] text-white text-xs font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowBookBehalfModal(true)}
                    className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span>Book or cancel on their behalf</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <label className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold flex items-center justify-between cursor-pointer">
                    <span>Replace photo</span>
                    <ArrowRight className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleReplacePhoto}
                      className="hidden"
                    />
                  </label>

                  <div className="p-3.5 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
                    Close, block or archive cancels future bookings and freezes credits. Unblocking reinstates credits (BR-26).
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {selectedPlayer.status !== 'active' ? (
                      <button
                        type="button"
                        onClick={() =>
                          updatePlayerStatus(
                            selectedPlayer.id,
                            'active',
                            currentAccount.name
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-[#166534] text-white text-xs font-semibold cursor-pointer"
                      >
                        Unblock / Reinstate
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlayerStatus(
                              selectedPlayer.id,
                              'blocked',
                              currentAccount.name
                            )
                          }
                          className="px-4 py-2 rounded-xl border border-[#F5D0BE] bg-[#FFF3ED] text-xs font-semibold text-[#9A3412] cursor-pointer"
                        >
                          Block
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlayerStatus(
                              selectedPlayer.id,
                              'archived',
                              currentAccount.name
                            )
                          }
                          className="px-4 py-2 rounded-xl border border-[#F5D0BE] bg-[#FFF3ED] text-xs font-semibold text-[#9A3412] cursor-pointer"
                        >
                          Archive
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlayerStatus(
                              selectedPlayer.id,
                              'closed',
                              currentAccount.name
                            )
                          }
                          className="px-4 py-2 rounded-xl border border-[#F5D0BE] bg-[#FFF3ED] text-xs font-semibold text-[#9A3412] cursor-pointer"
                        >
                          Close
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {recordTab === 'packages' && (
                <div className="space-y-2.5">
                  {state.playerPackages
                    .filter((pk) => pk.playerId === selectedPlayer.id)
                    .map((pk) => (
                      <div
                        key={pk.id}
                        className="p-3.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-[#171514]">{pk.name}</div>
                          <div className="text-[#665E55] mt-0.5">
                            {pk.creditsLeft}/{pk.totalCredits} left · Exp{' '}
                            {formatFullDate(pk.expiryDate)}
                          </div>
                        </div>
                        <span className="font-semibold capitalize px-2 py-0.5 rounded bg-white border border-[#E6DDD0]">
                          {pk.status}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              {recordTab === 'bookings' && (
                <div className="space-y-2.5">
                  {state.bookings
                    .filter((b) => b.playerId === selectedPlayer.id)
                    .map((b) => {
                      const ses = state.sessions.find((s) => s.id === b.sessionId);
                      const cls = ses
                        ? state.classes.find((c) => c.id === ses.classId)
                        : null;
                      return (
                        <div
                          key={b.id}
                          className="p-3.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-[#171514]">
                              {cls?.name} · {ses ? formatShortDate(ses.date) : ''}
                            </div>
                            <div className="text-[#665E55]">
                              Status: {b.status} · Booked by {b.bookedByName}
                            </div>
                          </div>
                          {b.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() =>
                                cancelBooking(b.id, 'admin', currentAccount.name)
                              }
                              className="px-2.5 py-1 rounded-lg border border-[#F5D0BE] text-[#9A3412] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              {recordTab === 'history' && (
                <div className="space-y-2.5">
                  {state.competencyLogs
                    .filter((l) => l.playerId === selectedPlayer.id)
                    .map((l) => (
                      <div
                        key={l.id}
                        className="p-3 rounded-xl border border-[#E6DDD0] text-xs space-y-0.5"
                      >
                        <div className="font-semibold text-[#171514]">
                          {l.oldLevel} → {l.newLevel} ({l.timestamp.slice(0, 10)})
                        </div>
                        <div className="text-[#665E55]">
                          By {l.changedBy} · &quot;{l.note}&quot;
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[#665E55]">Select a player above.</p>
          )}
        </section>

        {/* Right Stack */}
        <div className="lg:col-span-6 space-y-6">
          {/* Coach accounts */}
          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Coach accounts
            </h2>
            <div className="divide-y divide-[#E6DDD0]">
              {coaches.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-[#171514]">{c.name}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize ${
                        c.status === 'active'
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : 'bg-[#EFEAE2] text-[#665E55]'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCoachStatus(c.id)}
                    className="text-xs font-semibold text-[#9A3412] hover:underline cursor-pointer"
                  >
                    {c.status === 'active' ? 'Deactivate' : 'Reactivate'}
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <input
                type="text"
                value={newCoachName}
                onChange={(e) => setNewCoachName(e.target.value)}
                placeholder="Coach name"
                className="h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
              />
              <input
                type="email"
                value={newCoachEmail}
                onChange={(e) => setNewCoachEmail(e.target.value)}
                placeholder="coach@springleaf.sg"
                className="h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const res = createCoachAccount(newCoachName, newCoachEmail);
                if (res.ok) {
                  setNewCoachName('');
                  setNewCoachEmail('');
                }
              }}
              className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
            >
              <span>Create coach account</span>
              <Plus className="w-4 h-4" />
            </button>
            <p className="text-xs text-[#665E55]">Two-factor login required.</p>
          </section>

          {/* Level appeals */}
          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-3">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Level appeals
            </h2>
            {pendingAppeals.length === 0 ? (
              <p className="text-sm text-[#665E55]">No pending appeals.</p>
            ) : (
              pendingAppeals.map((apl) => {
                const plr = state.players.find((p) => p.id === apl.playerId);
                return (
                  <div key={apl.id} className="space-y-2.5 text-sm">
                    <div className="font-medium text-[#171514]">
                      {plr?.name}: {apl.currentLevel} → {apl.requestedLevel}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          decideAppeal(
                            apl.id,
                            true,
                            'Approved by Admin.',
                            currentAccount.name
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-[#F2541B] text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          decideAppeal(
                            apl.id,
                            false,
                            'Declined by Admin.',
                            currentAccount.name
                          )
                        }
                        className="px-4 py-2 rounded-xl border border-[#E6DDD0] bg-white text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* PDPA data requests */}
          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              PDPA data requests
            </h2>
            <div className="divide-y divide-[#E6DDD0]">
              {state.pdpaRequests.map((req) => {
                const plr = state.players.find((p) => p.id === req.playerId);
                return (
                  <div
                    key={req.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="capitalize">
                      {plr?.name ?? 'Player'} · {req.type}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize ${
                        req.status === 'open'
                          ? 'bg-[#FFF3ED] text-[#9A3412]'
                          : 'bg-[#DCFCE7] text-[#166534]'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                );
              })}
            </div>
            {openPdpa.length > 0 && (
              <button
                type="button"
                onClick={() => setPdpaModalId(openPdpa[0].id)}
                className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold flex items-center justify-between cursor-pointer"
              >
                <span>Handle request</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </section>

          {/* Retention & Audit Log */}
          <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-3">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Retention
            </h2>
            <p className="text-xs text-[#665E55] leading-relaxed">
              Accounts close 1 year after the latest of last class, last activity or last package expiry. Personal data is deleted or anonymised; payment records are kept 5 years (BR-25).
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => runRetentionCheck(currentAccount.name)}
                className="px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] hover:border-[#171514] text-xs font-semibold cursor-pointer"
              >
                Run 1-year retention check
              </button>
              <button
                type="button"
                onClick={() => setShowAuditModal(true)}
                className="px-3.5 py-2 rounded-xl border border-[#E6DDD0] bg-white hover:border-[#171514] text-xs font-semibold cursor-pointer"
              >
                View audit log ({state.auditLogs.length})
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Book on Behalf Modal */}
      {showBookBehalfModal && selectedPlayer && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-serif font-medium">
                Book for {selectedPlayer.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowBookBehalfModal(false)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              value={behalfSessionId}
              onChange={(e) => setBehalfSessionId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              {state.sessions
                .filter((s) => s.status === 'scheduled')
                .map((s) => {
                  const c = state.classes.find((cl) => cl.id === s.classId);
                  return (
                    <option key={s.id} value={s.id}>
                      {formatDayDate(s.date)} · {c?.name} ({s.startTime})
                    </option>
                  );
                })}
            </select>
            <button
              type="button"
              onClick={() => {
                const res = bookSession(
                  selectedPlayer.id,
                  behalfSessionId,
                  'admin',
                  currentAccount.name,
                  true
                );
                if (res.ok) setShowBookBehalfModal(false);
              }}
              className="w-full h-11 rounded-xl bg-[#F2541B] text-white text-sm font-semibold cursor-pointer"
            >
              Confirm Admin booking (uses 1 credit)
            </button>
          </div>
        </div>
      )}

      {/* Handle PDPA Request Modal */}
      {activePdpaReq && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-serif font-medium capitalize">
                Handle PDPA {activePdpaReq.type} request
              </h3>
              <button
                type="button"
                onClick={() => setPdpaModalId(null)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4F4840]">{activePdpaReq.details}</p>
            {activePdpaReq.type === 'deletion' && (
              <div className="p-3 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
                Resolving a deletion request anonymises the player&apos;s personal data while retaining payment records for 5 years (IRAS).
              </div>
            )}
            <textarea
              rows={2}
              value={pdpaResolutionNote}
              onChange={(e) => setPdpaResolutionNote(e.target.value)}
              placeholder="Resolution notes"
              className="w-full p-3 rounded-xl border border-[#E6DDD0] text-sm"
            />
            <button
              type="button"
              onClick={() => {
                resolvePdpaRequest(
                  activePdpaReq.id,
                  pdpaResolutionNote,
                  currentAccount.name
                );
                setPdpaResolutionNote('');
                setPdpaModalId(null);
              }}
              className="w-full h-11 rounded-xl bg-[#F2541B] text-white text-sm font-semibold cursor-pointer"
            >
              Complete &amp; close request
            </button>
          </div>
        </div>
      )}

      {/* Audit Log Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-[#E6DDD0] flex items-center justify-between">
              <h3 className="text-lg font-serif font-medium">
                Security &amp; Operations Audit Log
              </h3>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto divide-y divide-[#E6DDD0]">
              {state.auditLogs.map((aud) => (
                <div key={aud.id} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#171514]">
                      {aud.action}
                    </span>
                    <span className="font-mono text-[#665E55] tabular-nums">
                      {aud.timestamp.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                  <div className="text-[#4F4840]">
                    <strong>{aud.actor}</strong> → {aud.target}
                  </div>
                  <div className="text-[#665E55]">{aud.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
