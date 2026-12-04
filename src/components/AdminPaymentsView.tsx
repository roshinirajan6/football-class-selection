import React, { useState } from 'react';
import { ArrowRight, Check, ExternalLink, X } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { CreditType, PackageKind, PaymentMethod } from '../types';
import { formatFullDate } from '../utils/rules';

export function AdminPaymentsView() {
  const {
    state,
    currentAccount,
    recordPayment,
    createPackageType,
    decideFreezeRequest,
    extendPackage,
  } = useAcademy();

  // Record payment state
  const [playerId, setPlayerId] = useState(state.players[0]?.id ?? '');
  const [packageTypeId, setPackageTypeId] = useState(
    state.packageTypes[0]?.id ?? ''
  );
  const [method, setMethod] = useState<PaymentMethod>('PayNow');
  const [amount, setAmount] = useState(state.packageTypes[0]?.priceSgd ?? 175);
  const [reference, setReference] = useState('');
  const [selectedPendingId, setSelectedPendingId] = useState<string | undefined>(
    undefined
  );

  // Create package type state
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgKind, setNewPkgKind] = useState<PackageKind>('credits');
  const [newPkgCreditType, setNewPkgCreditType] = useState<CreditType>('class');
  const [newPkgCredits, setNewPkgCredits] = useState(5);
  const [newPkgPrice, setNewPkgPrice] = useState(175);
  const [newPkgActive, setNewPkgActive] = useState(true);

  // Extend package state
  const [extendPkgId, setExtendPkgId] = useState(
    state.playerPackages[0]?.id ?? ''
  );
  const [extendDate, setExtendDate] = useState('2027-01-31');
  const [extendReason, setExtendReason] = useState('');

  // Modals
  const [certModalReqId, setCertModalReqId] = useState<string | null>(null);

  const pendingSubmissions = state.pendingPayments.filter(
    (p) => p.status === 'pending'
  );
  const pendingFreezes = state.freezeRequests.filter(
    (f) => f.status === 'pending'
  );

  if (!currentAccount) return null;

  const activeCertReq = certModalReqId
    ? state.freezeRequests.find((f) => f.id === certModalReqId)
    : null;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
          Money and credits
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-medium text-[#171514] mt-1">
          Payments and packages
        </h1>
      </div>

      {/* Pending player submissions banner */}
      {pendingSubmissions.length > 0 && (
        <div className="bg-[#FFF3ED] border border-[#F5D0BE] rounded-2xl p-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#9A3412]">
            Player-submitted payment references awaiting verification
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingSubmissions.map((sub) => {
              const plr = state.players.find((p) => p.id === sub.playerId);
              const pt = state.packageTypes.find((t) => t.id === sub.packageTypeId);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setPlayerId(sub.playerId);
                    setPackageTypeId(sub.packageTypeId);
                    setMethod(sub.method);
                    setAmount(sub.amountSgd);
                    setReference(sub.reference);
                    setSelectedPendingId(sub.id);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#F2541B] text-xs font-semibold text-[#171514] cursor-pointer"
                >
                  Load: {plr?.name} · {pt?.name} ({sub.method} · {sub.reference})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Top 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Record a payment */}
        <section className="bg-white rounded-2xl border-2 border-[#F2541B] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Record a payment
          </h2>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Player</label>
            <select
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              {state.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.competencyLevel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Package</label>
            <select
              value={packageTypeId}
              onChange={(e) => {
                setPackageTypeId(e.target.value);
                const found = state.packageTypes.find((pt) => pt.id === e.target.value);
                if (found) setAmount(found.priceSgd);
              }}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              {state.packageTypes.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.name} · S${pt.priceSgd}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            {(['PayNow', 'Card'] as PaymentMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                  method === m
                    ? 'bg-[#171514] text-white border-[#171514]'
                    : 'bg-white border-[#E6DDD0] text-[#4F4840]'
                }`}
              >
                {m}
              </button>
            ))}
            <span className="text-xs text-[#665E55]">No cash</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Amount (S$)</label>
              <input
                type="number"
                min={0}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Reference</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="PN-20261204-..."
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm font-mono"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const res = recordPayment({
                playerId,
                packageTypeId,
                method,
                amountSgd: amount,
                reference,
                recordedBy: currentAccount.name,
                pendingId: selectedPendingId,
              });
              if (res.ok) {
                setReference('');
                setSelectedPendingId(undefined);
              }
            }}
            className="w-full h-12 px-5 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
          >
            <span>Record, activate and email receipt</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* Create a package type */}
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Create a package type
          </h2>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Name</label>
            <input
              type="text"
              value={newPkgName}
              onChange={(e) => setNewPkgName(e.target.value)}
              placeholder="e.g. Class 8-credit package"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Kind</label>
              <select
                value={newPkgKind}
                onChange={(e) => setNewPkgKind(e.target.value as PackageKind)}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
              >
                <option value="credits">Credits</option>
                <option value="trial">Trial</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Credit type</label>
              <select
                value={newPkgCreditType}
                onChange={(e) => setNewPkgCreditType(e.target.value as CreditType)}
                className="w-full h-11 px-3 rounded-xl border border-[#E6DDD0] bg-white text-sm"
              >
                <option value="class">Class</option>
                <option value="games">Games</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Credits</label>
              <input
                type="number"
                min={1}
                value={newPkgCredits}
                onChange={(e) => setNewPkgCredits(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Price (S$)</label>
              <input
                type="number"
                min={0}
                value={newPkgPrice}
                onChange={(e) => setNewPkgPrice(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Validity</label>
            <div className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] text-xs text-[#4F4840] flex items-center">
              {newPkgKind === 'trial'
                ? '1 credit, valid 1 month from purchase'
                : 'Earlier of purchase + 4 months or first class + 3 months'}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={newPkgActive}
              onChange={(e) => setNewPkgActive(e.target.checked)}
              className="w-4 h-4 accent-[#F2541B]"
            />
            <span>Active</span>
          </label>

          <button
            type="button"
            onClick={() => {
              const res = createPackageType({
                name: newPkgName,
                kind: newPkgKind,
                creditType: newPkgCreditType,
                credits: newPkgKind === 'trial' ? 1 : newPkgCredits,
                priceSgd: newPkgPrice,
                active: newPkgActive,
              });
              if (res.ok) setNewPkgName('');
            }}
            className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
          >
            <span>Save package type</span>
            <Check className="w-4 h-4" />
          </button>

          <p className="text-xs text-[#665E55]">Trial: 1 credit, valid 1 month.</p>
        </section>
      </div>

      {/* Recent payments */}
      <section className="space-y-3">
        <h2 className="text-2xl font-serif font-medium text-[#171514]">
          Recent payments
        </h2>
        <div className="bg-white rounded-2xl border border-[#E6DDD0] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[#E6DDD0] text-[11px] font-semibold uppercase tracking-wider text-[#665E55]">
                <th className="py-3.5 px-5">Receipt</th>
                <th className="py-3.5 px-5">Player</th>
                <th className="py-3.5 px-5">Method</th>
                <th className="py-3.5 px-5">Amount</th>
                <th className="py-3.5 px-5">Recorded by</th>
                <th className="py-3.5 px-5">Receipt sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DDD0] text-sm">
              {state.payments.map((pay) => {
                const plr = state.players.find((p) => p.id === pay.playerId);
                return (
                  <tr key={pay.id}>
                    <td className="py-3.5 px-5 font-mono text-xs text-[#171514]">
                      {pay.receiptNumber}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-[#171514]">
                      {plr?.name}
                    </td>
                    <td className="py-3.5 px-5 text-[#4F4840]">{pay.method}</td>
                    <td className="py-3.5 px-5 tabular-nums font-medium text-[#171514]">
                      S${pay.amountSgd}
                    </td>
                    <td className="py-3.5 px-5 text-[#4F4840]">{pay.recordedBy}</td>
                    <td className="py-3.5 px-5 tabular-nums text-[#665E55]">
                      {formatFullDate(pay.receiptSentAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[#665E55]">
          No refunds, except where the academy cancels a whole class run.
        </p>
      </section>

      {/* Freeze Requests + Extend Package */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Injury freeze requests
          </h2>

          {pendingFreezes.length === 0 ? (
            <p className="text-sm text-[#665E55]">No pending injury freeze requests.</p>
          ) : (
            <div className="space-y-4">
              {pendingFreezes.map((req) => {
                const plr = state.players.find((p) => p.id === req.playerId);
                const pkg = state.playerPackages.find(
                  (p) => p.id === req.playerPackageId
                );
                return (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 space-y-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#171514]">
                        {plr?.name} · {pkg?.name}
                      </div>
                      <div className="text-xs text-[#665E55] mt-0.5">
                        {formatFullDate(req.startDate)} to {formatFullDate(req.endDate)} ·{' '}
                        {req.reason}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCertModalReqId(req.id)}
                      className="w-full h-10 px-3.5 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-xs font-semibold flex items-center justify-between cursor-pointer"
                    >
                      <span>View medical certificate (Admin only)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>

                    <p className="text-xs text-[#665E55]">
                      Maximum 2 months per package. Expiry moves out by the freeze length.
                    </p>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          decideFreezeRequest(req.id, true, currentAccount.name)
                        }
                        className="px-4 py-2 rounded-xl bg-[#F2541B] text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          decideFreezeRequest(req.id, false, currentAccount.name)
                        }
                        className="px-4 py-2 rounded-xl border border-[#E6DDD0] bg-white text-xs font-semibold cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
          <h2 className="text-2xl font-serif font-medium text-[#171514]">
            Extend a package
          </h2>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Player package</label>
            <select
              value={extendPkgId}
              onChange={(e) => setExtendPkgId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] bg-white text-sm"
            >
              {state.playerPackages.map((pkg) => {
                const plr = state.players.find((p) => p.id === pkg.playerId);
                return (
                  <option key={pkg.id} value={pkg.id}>
                    {plr?.name} · {pkg.name} (exp {pkg.expiryDate})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              New expiry date
            </label>
            <input
              type="date"
              value={extendDate}
              onChange={(e) => setExtendDate(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#E6DDD0] text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Reason</label>
            <textarea
              rows={2}
              value={extendReason}
              onChange={(e) => setExtendReason(e.target.value)}
              placeholder="Extension reason"
              className="w-full p-3 rounded-xl border border-[#E6DDD0] text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              const res = extendPackage(
                extendPkgId,
                extendDate,
                extendReason,
                currentAccount.name
              );
              if (res.ok) setExtendReason('');
            }}
            className="w-full h-11 px-4 rounded-xl bg-[#F2541B] hover:bg-[#D9440F] text-white text-sm font-semibold flex items-center justify-between cursor-pointer"
          >
            <span>Extend</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-[#665E55]">
            Freezes, extensions and payments are logged.
          </p>
        </section>
      </div>

      {/* Admin-only Medical Certificate Modal */}
      {activeCertReq && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-serif font-medium">
                Medical certificate (Admin only)
              </h3>
              <button
                type="button"
                onClick={() => setCertModalReqId(null)}
                className="p-2 rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#E6DDD0] text-sm space-y-2">
              <div className="font-mono text-xs text-[#171514]">
                File: {activeCertReq.medicalCertName}
              </div>
              {activeCertReq.medicalCertDataUrl ? (
                <img
                  src={activeCertReq.medicalCertDataUrl}
                  alt="Uploaded medical certificate"
                  className="max-h-56 rounded-lg border border-[#E6DDD0]"
                />
              ) : (
                <p className="text-xs text-[#665E55]">
                  Certificate on file for {activeCertReq.requestedBy} ({activeCertReq.startDate} to {activeCertReq.endDate}). Hidden from Coaches per PDPA rules.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCertModalReqId(null)}
              className="w-full h-11 rounded-xl bg-[#171514] text-white text-sm font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
