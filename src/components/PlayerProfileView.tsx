import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Plus, X } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CompetencyLevel, LEVEL_RANK, SexOption } from '../types';
import { formatFullDate, getAgeByBirthYear } from '../utils/rules';

export function PlayerProfileView() {
  const {
    state,
    currentAccount,
    activePlayer,
    parentChildren,
    setSelectedChild,
    addChildToParent,
    inviteChildTakeover,
    verifyEmail,
    resendVerificationEmail,
    updatePlayerDetails,
    updateHealthNotes,
    submitAppeal,
    submitFreezeRequest,
    toggleMarketingConsent,
    createPdpaRequest,
  } = useAcademy();

  const [name, setName] = useState(activePlayer?.name ?? '');
  const [phone, setPhone] = useState(activePlayer?.phone ?? '');
  const [emergencyContact, setEmergencyContact] = useState(
    activePlayer?.emergencyContact ?? ''
  );
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(activePlayer?.photoUrl);
  const [healthText, setHealthText] = useState(activePlayer?.healthConditions ?? '');

  // Appeal state
  const availableAppealLevels = (['Beginner', 'Intermediate', 'Advanced'] as CompetencyLevel[]).filter(
    (lvl) => activePlayer && LEVEL_RANK[lvl] > LEVEL_RANK[activePlayer.competencyLevel]
  );
  const [appealLevel, setAppealLevel] = useState<CompetencyLevel>(
    availableAppealLevels[0] ?? 'Advanced'
  );
  const [appealReason, setAppealReason] = useState('');

  // Freeze request state
  const activePackages = state.playerPackages.filter(
    (p) => p.playerId === activePlayer?.id && p.status === 'active'
  );
  const [freezePkgId, setFreezePkgId] = useState(activePackages[0]?.id ?? '');
  const [freezeStart, setFreezeStart] = useState('2026-12-10');
  const [freezeEnd, setFreezeEnd] = useState('2027-01-10');
  const [freezeReason, setFreezeReason] = useState('');
  const [certName, setCertName] = useState('');
  const [certDataUrl, setCertDataUrl] = useState<string | undefined>(undefined);

  // Add child modal
  const [showAddChild, setShowAddChild] = useState(false);
  const [childName, setChildName] = useState('');
  const [childDob, setChildDob] = useState('2011-06-15');
  const [childSex, setChildSex] = useState<SexOption>('Prefer not to say');
  const [childPhone, setChildPhone] = useState('');
  const [childEmergency, setChildEmergency] = useState('');
  const [childHealth, setChildHealth] = useState('');
  const [childProposed, setChildProposed] = useState<CompetencyLevel>('Beginner');
  const [childConsent, setChildConsent] = useState(false);

  useEffect(() => {
    if (!activePlayer) return;
    setName(activePlayer.name);
    setPhone(activePlayer.phone);
    setEmergencyContact(activePlayer.emergencyContact);
    setPhotoUrl(activePlayer.photoUrl);
    setHealthText(activePlayer.healthConditions);
    const higher = (['Beginner', 'Intermediate', 'Advanced'] as CompetencyLevel[]).filter(
      (lvl) => LEVEL_RANK[lvl] > LEVEL_RANK[activePlayer.competencyLevel]
    );
    if (higher[0]) setAppealLevel(higher[0]);
  }, [activePlayer]);

  if (!activePlayer || !currentAccount) return null;

  const initials = activePlayer.name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const playerAppeals = state.appeals.filter((a) => a.playerId === activePlayer.id);
  const openAppeal = playerAppeals.find((a) => a.status === 'pending');
  const latestAppeal = playerAppeals[0];

  const playerFreezes = state.freezeRequests.filter(
    (f) => f.playerId === activePlayer.id
  );
  const marketingConsent = state.consents.find(
    (c) => c.playerId === activePlayer.id && c.documentType === 'marketing'
  )?.accepted;
  const playerConsents = state.consents.filter((c) => c.playerId === activePlayer.id);
  const recentEmails = state.emails
    .filter((e) => e.toEmail === currentAccount.email)
    .slice(0, 4);

  const playerAge = getAgeByBirthYear(activePlayer.dob);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCertChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCertName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCertDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-8">
      {/* Header with Avatar + Name + Level */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={activePlayer.name}
              className="w-16 h-16 rounded-full object-cover border border-[#E6DDD0]"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#EFEAE2] border border-[#E6DDD0] flex items-center justify-center font-semibold text-base text-[#171514]">
              {initials || 'PL'}
            </div>
          )}
          <div>
            <h1 className="text-3xl sm:text-4xl font-serif font-medium text-[#171514]">
              {activePlayer.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="px-2.5 py-0.5 rounded-md bg-[#FFF3ED] text-[#9A3412] text-xs font-semibold">
                {activePlayer.competencyLevel}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#DCFCE7] text-[#166534] text-xs font-semibold capitalize">
                {activePlayer.status}
              </span>
              <span className="text-xs text-[#665E55]">
                Born {activePlayer.dob.slice(0, 4)} (Age {playerAge})
              </span>
            </div>
          </div>
        </div>

        {!currentAccount.emailVerified && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => verifyEmail(currentAccount.id)}
              className="px-4 py-2 rounded-xl bg-[#F2541B] text-white text-xs font-semibold cursor-pointer"
            >
              Verify email now
            </button>
            <button
              type="button"
              onClick={() => resendVerificationEmail(currentAccount.id)}
              className="px-3 py-2 rounded-xl border border-[#E6DDD0] bg-white text-xs font-medium cursor-pointer"
            >
              Resend link
            </button>
          </div>
        )}
      </div>

      {/* Parent account child switcher & 18+ takeover */}
      <div className="bg-white rounded-2xl border border-[#E6DDD0] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#665E55]">
            Parent accounts: choose child
          </span>
          {parentChildren.map((child) => (
            <button
              key={child.id}
              type="button"
              onClick={() => setSelectedChild(child.id)}
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                activePlayer.id === child.id
                  ? 'bg-[#171514] text-white'
                  : 'bg-[#FAF6F0] border border-[#E6DDD0] text-[#171514]'
              }`}
            >
              {child.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowAddChild(true)}
            className="min-h-[36px] px-3 py-1 rounded-full border border-dashed border-[#D6CEC2] text-xs font-medium text-[#4F4840] hover:border-[#171514] flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add child</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {currentAccount.role === 'parent' && playerAge >= 18 ? (
            <button
              type="button"
              onClick={() => inviteChildTakeover(activePlayer.id)}
              className="px-3.5 py-1.5 rounded-xl bg-[#171514] text-white text-xs font-semibold cursor-pointer"
            >
              {activePlayer.takeoverInvitedAt
                ? 'Takeover invite sent'
                : 'Invite 18yo to take over'}
            </button>
          ) : (
            <span className="text-xs text-[#665E55]">
              At 18, the player is invited to take over with their own email, keeping history.
            </span>
          )}
        </div>
      </div>

      {/* 2-Column Main Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Details & photo */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Details and photo
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1.5">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1.5">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1.5">
              Emergency contact
            </label>
            <input
              type="text"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1.5">
              Replace photo (required before first class)
            </label>
            <div className="p-2.5 rounded-xl border border-[#E6DDD0]">
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="text-xs text-[#4F4840] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#E6DDD0] file:bg-[#FAF6F0] file:text-xs file:font-medium file:cursor-pointer"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              updatePlayerDetails(activePlayer.id, {
                name,
                phone,
                emergencyContact,
                photoUrl,
              })
            }
            className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span>Save</span>
            <Check className="w-4 h-4" />
          </button>
        </section>

        {/* Health conditions */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Health conditions
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#171514] mb-1.5">
              Update any time, e.g. a new injury
            </label>
            <textarea
              rows={4}
              value={healthText}
              onChange={(e) => setHealthText(e.target.value)}
              placeholder="No conditions listed"
              className="w-full p-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />
            <p className="text-xs text-[#665E55] mt-1.5">
              Seen only by coaches of your booked sessions and Admin.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateHealthNotes(activePlayer.id, healthText, currentAccount.name)
            }
            className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors"
          >
            <span>Update health notes</span>
            <Check className="w-4 h-4" />
          </button>
        </section>

        {/* Appeal my level */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <div>
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Appeal my level
            </h2>
            <p className="text-xs text-[#665E55] mt-1">
              Current level: {activePlayer.competencyLevel}. One open appeal at a time (text only).
            </p>
          </div>

          {availableAppealLevels.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#E6DDD0] text-xs text-[#4F4840]">
              You are already at the highest competency level (Advanced).
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Requested level
                </label>
                <select
                  value={appealLevel}
                  onChange={(e) => setAppealLevel(e.target.value as CompetencyLevel)}
                  disabled={Boolean(openAppeal)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
                >
                  {availableAppealLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Reason
                </label>
                <textarea
                  rows={3}
                  value={appealReason}
                  onChange={(e) => setAppealReason(e.target.value)}
                  disabled={Boolean(openAppeal)}
                  placeholder="Describe your playing experience or recent progress"
                  className="w-full p-3.5 rounded-xl border border-[#E6DDD0] text-sm"
                />
              </div>
              <button
                type="button"
                disabled={Boolean(openAppeal)}
                onClick={() => {
                  const res = submitAppeal(activePlayer.id, appealLevel, appealReason);
                  if (res.ok) setAppealReason('');
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#F2541B] disabled:opacity-50 hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>{openAppeal ? 'Appeal pending coach review' : 'Submit appeal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {latestAppeal && (
            <div className="p-3.5 rounded-xl bg-[#FFF3ED] border border-[#F5D0BE] text-xs text-[#7C2D12] space-y-1">
              <div>
                <strong>Latest appeal ({latestAppeal.currentLevel} → {latestAppeal.requestedLevel}):</strong>{' '}
                <span className="capitalize">{latestAppeal.status}</span>
              </div>
              {latestAppeal.coachNote && (
                <div>Coach note: &quot;{latestAppeal.coachNote}&quot;</div>
              )}
            </div>
          )}
        </section>

        {/* Freeze a package for injury */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Freeze a package for injury
          </h2>

          {activePackages.length === 0 ? (
            <p className="text-sm text-[#665E55]">
              You have no active packages eligible for freezing.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Package
                </label>
                <select
                  value={freezePkgId || activePackages[0]?.id || ''}
                  onChange={(e) => setFreezePkgId(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
                >
                  {activePackages.map((pk) => (
                    <option key={pk.id} value={pk.id}>
                      {pk.name} ({pk.creditsLeft} left · exp {formatFullDate(pk.expiryDate)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                    Start
                  </label>
                  <input
                    type="date"
                    value={freezeStart}
                    onChange={(e) => setFreezeStart(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                    End
                  </label>
                  <input
                    type="date"
                    value={freezeEnd}
                    onChange={(e) => setFreezeEnd(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Reason
                </label>
                <input
                  type="text"
                  value={freezeReason}
                  onChange={(e) => setFreezeReason(e.target.value)}
                  placeholder="Injury description"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171514] mb-1.5">
                  Medical certificate (required, Admin only)
                </label>
                <div className="p-2.5 rounded-xl border border-[#E6DDD0]">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleCertChange}
                    className="text-xs text-[#4F4840] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#E6DDD0] file:bg-[#FAF6F0] file:text-xs file:font-medium file:cursor-pointer"
                  />
                  {certName && (
                    <div className="text-xs text-[#166534] mt-1">{certName}</div>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#665E55]">
                Up to 2 months per package. Admin approves.
              </p>
              <button
                type="button"
                onClick={() => {
                  const res = submitFreezeRequest({
                    playerId: activePlayer.id,
                    playerPackageId: freezePkgId || activePackages[0].id,
                    startDate: freezeStart,
                    endDate: freezeEnd,
                    reason: freezeReason,
                    medicalCertName: certName || 'Medical_Cert_Upload.pdf',
                    medicalCertDataUrl: certDataUrl,
                    requestedBy: currentAccount.name,
                  });
                  if (res.ok) {
                    setFreezeReason('');
                    setCertName('');
                  }
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Request freeze</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {playerFreezes.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {playerFreezes.map((fr) => (
                <div
                  key={fr.id}
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#E6DDD0] text-xs flex items-center justify-between"
                >
                  <span>
                    {fr.startDate} → {fr.endDate}
                  </span>
                  <span className="font-semibold capitalize">{fr.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Privacy and consent */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <div>
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Privacy and consent
            </h2>
            <p className="text-xs text-[#665E55] mt-1">
              View what you accepted, with version and time.
            </p>
          </div>

          <div className="space-y-1.5 text-xs text-[#4F4840]">
            {playerConsents.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between py-1.5 border-b border-[#E6DDD0]/60 last:border-0"
              >
                <span className="capitalize">
                  {c.documentType.replace(/_/g, ' ')} ({c.version})
                </span>
                <span className="tabular-nums text-[#665E55]">
                  {c.accepted ? `Accepted · ${c.acceptedAt.slice(0, 10)}` : 'Withdrawn'}
                </span>
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#171514] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(marketingConsent)}
              onChange={(e) => toggleMarketingConsent(activePlayer.id, e.target.checked)}
              className="w-4 h-4 accent-[#F2541B]"
            />
            <span>Marketing messages (optional)</span>
          </label>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                createPdpaRequest(
                  activePlayer.id,
                  'access',
                  'Player requested copy/correction of personal data.'
                )
              }
              className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold text-[#171514] flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>Request access or correction</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                createPdpaRequest(
                  activePlayer.id,
                  'deletion',
                  'Player requested withdrawal of consent & account deletion.'
                )
              }
              className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold text-[#171514] flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>Withdraw consent or request deletion</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Notifications */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-serif font-medium text-[#171514]">
              Notifications
            </h2>
            <p className="text-xs text-[#665E55] leading-relaxed">
              Email: bookings, changes, cancellations, appeals, level changes, freeze decisions, receipts and expiry reminders.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            {recentEmails.map((eml) => (
              <div
                key={eml.id}
                className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DDD0] space-y-0.5"
              >
                <div className="text-xs font-semibold text-[#171514]">{eml.subject}</div>
                <div className="text-xs text-[#665E55] line-clamp-2">{eml.body}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Add Child Modal (for Parent Accounts) */}
      {showAddChild && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-serif font-medium">Add another child</h3>
              <button
                type="button"
                onClick={() => setShowAddChild(false)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Child name</label>
                <input
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E6DDD0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Date of birth</label>
                <input
                  type="date"
                  value={childDob}
                  onChange={(e) => setChildDob(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E6DDD0] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">Sex (optional)</label>
                  <select
                    value={childSex}
                    onChange={(e) => setChildSex(e.target.value as SexOption)}
                    className="w-full h-10 px-2 rounded-xl border border-[#E6DDD0] text-sm"
                  >
                    <option value="Prefer not to say">Prefer not to say</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Proposed level</label>
                  <select
                    value={childProposed}
                    onChange={(e) => setChildProposed(e.target.value as CompetencyLevel)}
                    className="w-full h-10 px-2 rounded-xl border border-[#E6DDD0] text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Health conditions</label>
                <input
                  type="text"
                  value={childHealth}
                  onChange={(e) => setChildHealth(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-10 px-3 rounded-xl border border-[#E6DDD0] text-sm"
                />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-[#171514] cursor-pointer">
                <input
                  type="checkbox"
                  checked={childConsent}
                  onChange={(e) => setChildConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#F2541B]"
                />
                <span>
                  As parent/guardian, I give parental consent, health declaration, and risk acknowledgement for this child.
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const res = addChildToParent({
                    playerName: childName,
                    dob: childDob,
                    sex: childSex,
                    phone: childPhone || activePlayer.phone,
                    emergencyContact: childEmergency || activePlayer.emergencyContact,
                    healthConditions: childHealth,
                    proposedLevel: childProposed,
                    parentalConsent: childConsent,
                  });
                  if (res.ok) {
                    setShowAddChild(false);
                    setChildName('');
                    setChildConsent(false);
                  }
                }}
                className="w-full h-11 rounded-xl bg-[#F2541B] text-white text-sm font-semibold cursor-pointer"
              >
                Add child profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
