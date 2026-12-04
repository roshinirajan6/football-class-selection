import React, { useState } from 'react';
import { AlertTriangle, Check, Plus, ArrowRight } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CompetencyLevel, CreditType } from '../types';
import { formatShortDate, getSessionPlacesBooked } from '../utils/rules';

export function AdminScheduleView() {
  const {
    state,
    currentAccount,
    saveClass,
    createSessions,
    deleteSession,
    cancelSessionForWeather,
    addVenue,
    toggleVenueActive,
    addCategory,
  } = useAcademy();

  const [editingClassId, setEditingClassId] = useState<string>(
    state.classes[0]?.id ?? ''
  );
  const [clsName, setClsName] = useState(state.classes[0]?.name ?? '');
  const [clsCategoryId, setClsCategoryId] = useState(
    state.classes[0]?.categoryId ?? state.categories[0]?.id ?? ''
  );
  const [clsLevel, setClsLevel] = useState<CompetencyLevel>(
    state.classes[0]?.requiredLevel ?? 'Intermediate'
  );
  const [clsDesc, setClsDesc] = useState(state.classes[0]?.description ?? '');
  const [clsVenueId, setClsVenueId] = useState(
    state.classes[0]?.defaultVenueId ?? state.venues[0]?.id ?? ''
  );
  const [clsCapacity, setClsCapacity] = useState(
    state.classes[0]?.defaultCapacity ?? 16
  );
  const [clsCoaches, setClsCoaches] = useState<string[]>(
    state.classes[0]?.assignedCoachIds ?? ['acc-coach-daniel']
  );

  // Add sessions form
  const [sessionClassId, setSessionClassId] = useState(state.classes[0]?.id ?? '');
  const [repeatMode, setRepeatMode] = useState<'single' | 'weekly'>('weekly');
  const [firstDate, setFirstDate] = useState('2026-12-19');
  const [repeatUntil, setRepeatUntil] = useState('2027-01-30');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [skipDatesRaw, setSkipDatesRaw] = useState('2026-12-26');
  const [sessionVenueId, setSessionVenueId] = useState(state.venues[0]?.id ?? '');
  const [sessionCapacity, setSessionCapacity] = useState(16);
  const [coachOverrideId, setCoachOverrideId] = useState('');
  const [clashError, setClashError] = useState<string | null>(null);

  // Selected session to delete / cancel
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    state.sessions.find((s) => s.status === 'scheduled')?.id ?? ''
  );

  // Add venue / category inline forms
  const [showAddVenue, setShowAddVenue] = useState(false);
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueAddr, setNewVenueAddr] = useState('');
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatCredit, setNewCatCredit] = useState<CreditType>('class');

  if (!currentAccount) return null;

  const coaches = state.accounts.filter((a) => a.role === 'coach');
  const scheduledSessions = state.sessions
    .filter((s) => s.status === 'scheduled')
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));

  const loadClassIntoForm = (classId: string) => {
    setEditingClassId(classId);
    if (!classId) {
      setClsName('');
      setClsCategoryId(state.categories[0]?.id ?? '');
      setClsLevel('Beginner');
      setClsDesc('');
      setClsVenueId(state.venues[0]?.id ?? '');
      setClsCapacity(16);
      setClsCoaches(coaches[0] ? [coaches[0].id] : []);
      return;
    }
    const c = state.classes.find((cl) => cl.id === classId);
    if (!c) return;
    setClsName(c.name);
    setClsCategoryId(c.categoryId);
    setClsLevel(c.requiredLevel);
    setClsDesc(c.description);
    setClsVenueId(c.defaultVenueId);
    setClsCapacity(c.defaultCapacity);
    setClsCoaches(c.assignedCoachIds);
  };

  const targetSession = state.sessions.find((s) => s.id === selectedSessionId);
  const targetSessionBookings = targetSession
    ? getSessionPlacesBooked(state, targetSession.id)
    : 0;
  const targetSessionClass = targetSession
    ? state.classes.find((c) => c.id === targetSession.classId)
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
            Schedule
          </p>
          <h1 className="text-4xl sm:text-5xl font-serif font-medium text-[#171514] mt-1">
            Classes and sessions
          </h1>
        </div>
        <button
          type="button"
          onClick={() => loadClassIntoForm('')}
          className="h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors"
        >
          <span>New class</span>
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Scheduled Sessions Table */}
      <section className="bg-white rounded-2xl border border-[#E6DDD0] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#E6DDD0] text-[11px] font-semibold uppercase tracking-wider text-[#665E55]">
              <th className="py-3.5 px-5">Session</th>
              <th className="py-3.5 px-5">Class</th>
              <th className="py-3.5 px-5">Level</th>
              <th className="py-3.5 px-5">Venue</th>
              <th className="py-3.5 px-5">Coach</th>
              <th className="py-3.5 px-5">Booked</th>
              <th className="py-3.5 px-5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6DDD0] text-sm">
            {scheduledSessions.map((ses) => {
              const cls = state.classes.find((c) => c.id === ses.classId);
              const venue = state.venues.find((v) => v.id === ses.venueId);
              const coachNames = ses.coachIds
                .map((id) => state.accounts.find((a) => a.id === id)?.name ?? 'Coach')
                .join(', ');
              const booked = getSessionPlacesBooked(state, ses.id);

              return (
                <tr
                  key={ses.id}
                  className={
                    selectedSessionId === ses.id ? 'bg-[#FFF3ED]/50' : 'hover:bg-[#FAF6F0]/60'
                  }
                >
                  <td className="py-3.5 px-5 tabular-nums whitespace-nowrap text-[#171514]">
                    {formatShortDate(ses.date)} {ses.startTime}
                  </td>
                  <td className="py-3.5 px-5 font-medium text-[#171514]">
                    {cls?.name}
                  </td>
                  <td className="py-3.5 px-5 text-[#4F4840]">{cls?.requiredLevel}</td>
                  <td className="py-3.5 px-5 text-[#4F4840]">{venue?.name}</td>
                  <td className="py-3.5 px-5 text-[#4F4840]">{coachNames}</td>
                  <td className="py-3.5 px-5 tabular-nums text-[#171514]">
                    {booked}/{ses.capacity}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => cls && loadClassIntoForm(cls.id)}
                      className="text-xs font-semibold text-[#F2541B] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <span className="mx-1.5 text-[#665E55]">·</span>
                    <button
                      type="button"
                      onClick={() => setSelectedSessionId(ses.id)}
                      className="text-xs font-semibold text-[#9A3412] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Class Editor + Add Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Class Form */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">Class</h2>
            <select
              value={editingClassId}
              onChange={(e) => loadClassIntoForm(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] text-xs font-medium"
            >
              <option value="">+ Create new class</option>
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Edit: {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Name</label>
            <input
              type="text"
              value={clsName}
              onChange={(e) => setClsName(e.target.value)}
              placeholder="First Touch and Passing"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Category</label>
            <select
              value={clsCategoryId}
              onChange={(e) => setClsCategoryId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              {state.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.creditType === 'class' ? 'Class credit' : 'Games credit'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Required level</label>
            <select
              value={clsLevel}
              onChange={(e) => setClsLevel(e.target.value as CompetencyLevel)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Description</label>
            <textarea
              rows={2}
              value={clsDesc}
              onChange={(e) => setClsDesc(e.target.value)}
              className="w-full p-3 rounded-xl border border-[#E6DDD0] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Default venue</label>
              <select
                value={clsVenueId}
                onChange={(e) => setClsVenueId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
              >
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
              <label className="block text-xs font-semibold mb-1.5">Default capacity</label>
              <input
                type="number"
                min={1}
                value={clsCapacity}
                onChange={(e) => setClsCapacity(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Assigned coaches</label>
            <div className="flex flex-wrap gap-2">
              {coaches
                .filter((c) => c.status === 'active')
                .map((coach) => {
                  const checked = clsCoaches.includes(coach.id);
                  return (
                    <button
                      key={coach.id}
                      type="button"
                      onClick={() =>
                        setClsCoaches((prev) =>
                          checked
                            ? prev.filter((id) => id !== coach.id)
                            : [...prev, coach.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#171514] text-white border-[#171514]'
                          : 'bg-white text-[#4F4840] border-[#E6DDD0]'
                      }`}
                    >
                      {coach.name}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
            Raising the level cancels bookings of players now below it, returns credits and emails them (BR-15).
          </div>

          <button
            type="button"
            onClick={() =>
              saveClass({
                id: editingClassId || undefined,
                name: clsName,
                categoryId: clsCategoryId,
                requiredLevel: clsLevel,
                description: clsDesc,
                defaultVenueId: clsVenueId,
                defaultCapacity: clsCapacity,
                assignedCoachIds: clsCoaches,
                actorName: currentAccount.name,
              })
            }
            className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
          >
            <span>Save class</span>
            <Check className="w-4 h-4" />
          </button>
        </section>

        {/* Add Sessions Form */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Add sessions
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRepeatMode('single')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                repeatMode === 'single'
                  ? 'bg-[#171514] text-white border-[#171514]'
                  : 'bg-white border-[#E6DDD0] text-[#4F4840]'
              }`}
            >
              One session
            </button>
            <button
              type="button"
              onClick={() => setRepeatMode('weekly')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                repeatMode === 'weekly'
                  ? 'bg-[#171514] text-white border-[#171514]'
                  : 'bg-white border-[#E6DDD0] text-[#4F4840]'
              }`}
            >
              Weekly repeat
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Class</label>
            <select
              value={sessionClassId}
              onChange={(e) => setSessionClassId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.requiredLevel})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">First date</label>
              <input
                type="date"
                value={firstDate}
                onChange={(e) => setFirstDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
            {repeatMode === 'weekly' && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Repeat until</label>
                <input
                  type="date"
                  value={repeatUntil}
                  onChange={(e) => setRepeatUntil(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Skip dates (e.g. public holidays, YYYY-MM-DD)
            </label>
            <input
              type="text"
              value={skipDatesRaw}
              onChange={(e) => setSkipDatesRaw(e.target.value)}
              placeholder="2026-12-26, 2027-01-01"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Venue</label>
              <select
                value={sessionVenueId}
                onChange={(e) => setSessionVenueId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
              >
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
              <label className="block text-xs font-semibold mb-1.5">Capacity</label>
              <input
                type="number"
                min={1}
                value={sessionCapacity}
                onChange={(e) => setSessionCapacity(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Coach override (optional)
            </label>
            <select
              value={coachOverrideId}
              onChange={(e) => setCoachOverrideId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              <option value="">Use class coaches</option>
              {coaches
                .filter((c) => c.status === 'active')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          {clashError ? (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-xs font-medium text-[#991B1B]">
              {clashError}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
              <strong>Venue clash protection (BR-24):</strong> Two sessions cannot use the same venue at overlapping times.
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setClashError(null);
              const res = createSessions({
                classId: sessionClassId,
                mode: repeatMode,
                firstDate,
                repeatUntil,
                startTime,
                endTime,
                skipDatesRaw,
                venueId: sessionVenueId,
                capacity: sessionCapacity,
                coachOverrideId: coachOverrideId || undefined,
              });
              if (!res.ok) setClashError(res.message);
            }}
            className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
          >
            <span>Create sessions</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>

      {/* Bottom 2-Column: Delete/Cancel Session + Venues & Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Delete or cancel a session
          </h2>

          {targetSession ? (
            <>
              <div className="text-sm font-medium text-[#171514]">
                Selected: {targetSessionClass?.name} ({formatShortDate(targetSession.date)}{' '}
                {targetSession.startTime})
              </div>
              <div className="p-3.5 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12]">
                <strong>This session has {targetSessionBookings} bookings.</strong> They will be cancelled, credits returned and players emailed.
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    deleteSession(targetSession.id, currentAccount.name);
                    setSelectedSessionId('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#F5D0BE] bg-[#FFF3ED] hover:bg-[#FFE6D9] text-xs font-semibold text-[#9A3412] cursor-pointer"
                >
                  Delete session
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSessionId('')}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DDD0] bg-white text-xs font-semibold text-[#171514] cursor-pointer"
                >
                  Keep it
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  cancelSessionForWeather(
                    targetSession.id,
                    'Weather / venue alert',
                    currentAccount.name
                  );
                  setSelectedSessionId('');
                }}
                className="w-full h-11 px-4 rounded-xl border border-[#E6DDD0] bg-white hover:border-[#F2541B] text-xs font-semibold text-[#171514] flex items-center justify-between cursor-pointer"
              >
                <span>Cancel for weather or venue</span>
                <AlertTriangle className="w-4 h-4 text-[#F2541B]" />
              </button>
              <p className="text-xs text-[#665E55]">
                Records with past bookings are archived, not deleted.
              </p>
            </>
          ) : (
            <p className="text-sm text-[#665E55]">
              Click &quot;Delete&quot; on any session in the table above to inspect or remove it.
            </p>
          )}
        </section>

        {/* Venues & Categories */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-6">
          <div className="space-y-3">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">Venues</h2>
            <div className="divide-y divide-[#E6DDD0]">
              {state.venues.map((v) => (
                <div
                  key={v.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#171514]">{v.name}</div>
                    <div className="text-xs text-[#665E55] truncate">{v.address}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleVenueActive(v.id)}
                    className={`px-2.5 py-0.5 rounded-md text-xs font-semibold cursor-pointer ${
                      v.active
                        ? 'bg-[#DCFCE7] text-[#166534]'
                        : 'bg-[#EFEAE2] text-[#665E55]'
                    }`}
                  >
                    {v.active ? 'Active' : 'Inactive'}
                  </button>
                </div>
              ))}
            </div>
            {showAddVenue ? (
              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={newVenueName}
                  onChange={(e) => setNewVenueName(e.target.value)}
                  placeholder="Venue name (e.g. Pitch C)"
                  className="w-full h-10 px-3 rounded-xl border border-[#E6DDD0] text-sm"
                />
                <input
                  type="text"
                  value={newVenueAddr}
                  onChange={(e) => setNewVenueAddr(e.target.value)}
                  placeholder="Address"
                  className="w-full h-10 px-3 rounded-xl border border-[#E6DDD0] text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = addVenue(newVenueName, newVenueAddr);
                      if (res.ok) {
                        setNewVenueName('');
                        setNewVenueAddr('');
                        setShowAddVenue(false);
                      }
                    }}
                    className="flex-1 h-10 rounded-xl bg-[#171514] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save venue
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddVenue(false)}
                    className="h-10 px-3 rounded-xl border border-[#E6DDD0] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddVenue(true)}
                className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold flex items-center justify-between cursor-pointer"
              >
                <span>Add venue</span>
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E6DDD0]">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Categories
            </h2>
            <div className="divide-y divide-[#E6DDD0]">
              {state.categories.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="font-medium text-[#171514]">{c.name}</span>
                  <span className="text-xs text-[#665E55]">
                    {c.creditType === 'class' ? 'Class credit' : 'Games credit'}
                  </span>
                </div>
              ))}
            </div>
            {showAddCat ? (
              <div className="space-y-2 pt-1">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name"
                  className="w-full h-10 px-3 rounded-xl border border-[#E6DDD0] text-sm"
                />
                <select
                  value={newCatCredit}
                  onChange={(e) => setNewCatCredit(e.target.value as CreditType)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
                >
                  <option value="class">Class credit</option>
                  <option value="games">Games credit</option>
                </select>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = addCategory(newCatName, '', newCatCredit);
                      if (res.ok) {
                        setNewCatName('');
                        setShowAddCat(false);
                      }
                    }}
                    className="flex-1 h-10 rounded-xl bg-[#171514] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save category
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddCat(false)}
                    className="h-10 px-3 rounded-xl border border-[#E6DDD0] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddCat(true)}
                className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold flex items-center justify-between cursor-pointer"
              >
                <span>Add category</span>
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
