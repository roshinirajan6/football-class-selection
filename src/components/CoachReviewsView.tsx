import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CompetencyLevel } from '../types';

export function CoachReviewsView() {
  const {
    state,
    currentAccount,
    decideAppeal,
    decideAssessment,
    changePlayerLevel,
  } = useAcademy();

  const [appealNotes, setAppealNotes] = useState<Record<string, string>>({});
  const [assessmentNotes, setAssessmentNotes] = useState<Record<string, string>>({});

  // Direct level change state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState(
    state.players[0]?.id ?? ''
  );
  const [newLevel, setNewLevel] = useState<CompetencyLevel>('Beginner');
  const [directNote, setDirectNote] = useState('');

  if (!currentAccount) return null;

  const pendingAppeals = state.appeals.filter((a) => a.status === 'pending');
  const pendingAssessments = state.players.filter((p) => Boolean(p.proposedLevel));
  const filteredPlayers = state.players.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div>
        <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
          Any coach can decide
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-medium text-[#171514] mt-1">
          Level reviews
        </h1>
      </div>

      {/* Pending Appeals */}
      <section className="space-y-4">
        {pendingAppeals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 text-sm text-[#665E55]">
            No pending competency appeals right now.
          </div>
        ) : (
          pendingAppeals.map((apl) => {
            const plr = state.players.find((p) => p.id === apl.playerId)!;
            return (
              <article
                key={apl.id}
                className="bg-white rounded-2xl border-2 border-[#F2541B] p-6 space-y-4"
              >
                <div className="space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FFF3ED] text-[#9A3412] text-xs font-semibold">
                    Appeal
                  </span>
                  <h2 className="text-lg font-bold text-[#171514]">
                    {plr.name}: {apl.currentLevel} → {apl.requestedLevel}
                  </h2>
                  <p className="text-sm text-[#4F4840] italic">&quot;{apl.reason}&quot;</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                    Note to player
                  </label>
                  <textarea
                    rows={3}
                    value={appealNotes[apl.id] ?? ''}
                    onChange={(e) =>
                      setAppealNotes((prev) => ({ ...prev, [apl.id]: e.target.value }))
                    }
                    placeholder="Feedback sent to the player by email"
                    className="w-full p-3 rounded-xl border border-[#E6DDD0] text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      decideAppeal(
                        apl.id,
                        true,
                        appealNotes[apl.id] ?? '',
                        currentAccount.name
                      )
                    }
                    className="min-h-[44px] px-5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      decideAppeal(
                        apl.id,
                        false,
                        appealNotes[apl.id] ?? '',
                        currentAccount.name
                      )
                    }
                    className="min-h-[44px] px-5 rounded-xl border border-[#E6DDD0] bg-white hover:border-[#171514] text-sm font-semibold text-[#171514] cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* First-class Assessments */}
      <section className="space-y-4">
        {pendingAssessments.map((plr) => (
          <article
            key={plr.id}
            className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4"
          >
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#EFEAE2] text-[#171514] text-xs font-semibold">
                First-class assessment
              </span>
              <h2 className="text-lg font-bold text-[#171514]">
                {plr.name} proposed {plr.proposedLevel}
              </h2>
              <p className="text-xs text-[#665E55]">Decide after the first class.</p>
            </div>

            <input
              type="text"
              value={assessmentNotes[plr.id] ?? ''}
              onChange={(e) =>
                setAssessmentNotes((prev) => ({ ...prev, [plr.id]: e.target.value }))
              }
              placeholder="Optional assessment note for player"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() =>
                  decideAssessment(
                    plr.id,
                    true,
                    assessmentNotes[plr.id] ?? '',
                    currentAccount.name
                  )
                }
                className="min-h-[44px] px-5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold cursor-pointer"
              >
                Confirm level
              </button>
              <button
                type="button"
                onClick={() =>
                  decideAssessment(
                    plr.id,
                    false,
                    assessmentNotes[plr.id] ?? '',
                    currentAccount.name
                  )
                }
                className="min-h-[44px] px-5 rounded-xl border border-[#E6DDD0] bg-white hover:border-[#171514] text-sm font-semibold text-[#171514] cursor-pointer"
              >
                Decline
              </button>
            </div>
          </article>
        ))}
      </section>

      {/* Change a level directly */}
      <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
        <h2 className="text-2xl font-serif font-medium text-[#171514]">
          Change a level directly
        </h2>

        <div>
          <label className="block text-xs font-semibold text-[#171514] mb-1.5">
            Player
          </label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name"
            className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm mb-2"
          />
          <select
            value={selectedPlayerId}
            onChange={(e) => setSelectedPlayerId(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
          >
            {filteredPlayers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (currently {p.competencyLevel})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#171514] mb-1.5">
            New level
          </label>
          <select
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value as CompetencyLevel)}
            className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#171514] mb-1.5">
            Note (sent to player, required)
          </label>
          <textarea
            rows={3}
            value={directNote}
            onChange={(e) => setDirectNote(e.target.value)}
            placeholder="Explain why the level is changing"
            className="w-full p-3.5 rounded-xl border border-[#E6DDD0] text-sm"
          />
        </div>

        <div className="p-3.5 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
          Lowering a level cancels future bookings above it. Credits are returned and the player is emailed (BR-15).
        </div>

        <button
          type="button"
          onClick={() => {
            const res = changePlayerLevel(
              selectedPlayerId,
              newLevel,
              directNote,
              `Coach ${currentAccount.name}`
            );
            if (res.ok) setDirectNote('');
          }}
          className="w-full h-12 px-5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors"
        >
          <span>Save change</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-xs text-[#665E55]">
          Every change is logged: who, when and why.
        </p>
      </section>

      {/* Competency Change Log */}
      <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-3">
        <h3 className="text-lg font-serif font-medium text-[#171514]">
          Competency change log
        </h3>
        <div className="divide-y divide-[#E6DDD0]">
          {state.competencyLogs.map((log) => {
            const plr = state.players.find((p) => p.id === log.playerId);
            return (
              <div key={log.id} className="py-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#171514]">
                    {plr?.name}: {log.oldLevel} → {log.newLevel}
                  </span>
                  <span className="font-mono text-[#665E55] tabular-nums">
                    {log.timestamp.slice(0, 10)}
                  </span>
                </div>
                <div className="text-[#4F4840]">
                  By {log.changedBy} ({log.source.replace(/_/g, ' ')}) · &quot;{log.note}&quot;
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
