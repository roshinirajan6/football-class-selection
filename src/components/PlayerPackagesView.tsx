import React, { useState } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { PaymentMethod } from '../types';
import { isTrialEligible } from '../utils/rules';
import { ParentChildBanner } from './ParentChildBanner';

interface PlayerPackagesViewProps {
  onNavigate: (tab: string) => void;
}

export function PlayerPackagesView({ onNavigate }: PlayerPackagesViewProps) {
  const { state, activePlayer, submitPendingPayment, pushToast } = useAcademy();

  const activePackageTypes = state.packageTypes.filter((p) => p.active);
  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    activePackageTypes[0]?.id ?? ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PayNow');
  const [paymentRef, setPaymentRef] = useState<string>(() =>
    `SP-${activePlayer?.name.slice(0, 3).toUpperCase() ?? 'PLY'}-${Math.floor(1000 + Math.random() * 9000)}`
  );

  if (!activePlayer) return null;

  const trialAllowed = isTrialEligible(state, activePlayer);
  const chosenPkg =
    activePackageTypes.find((p) => p.id === selectedPkgId) ?? activePackageTypes[0];

  const handleSubmitReference = () => {
    if (!chosenPkg) return;
    submitPendingPayment(activePlayer.id, chosenPkg.id, paymentMethod, paymentRef);
    setPaymentRef(
      `SP-${activePlayer.name.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`
    );
  };

  return (
    <div className="space-y-10">
      <ParentChildBanner onGoToProfile={() => onNavigate('profile')} />

      <div>
        <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
          Packages
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-medium text-[#171514] mt-1">
          Top up your credits.
        </h1>
        <p className="text-base text-[#665E55] mt-2">
          One session uses one credit, at any level you are eligible for.
        </p>
      </div>

      {/* Package Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {activePackageTypes.map((pkg) => {
          const isSelected = chosenPkg?.id === pkg.id;
          const isTrial = pkg.kind === 'trial';
          const disabledTrial = isTrial && !trialAllowed;

          return (
            <article
              key={pkg.id}
              className={`bg-white rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors ${
                isSelected
                  ? 'border-2 border-[#F2541B]'
                  : 'border border-[#E6DDD0]'
              }`}
            >
              <div className="space-y-3">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                    isTrial
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : pkg.creditType === 'class'
                        ? 'bg-[#FFF3ED] text-[#9A3412]'
                        : 'bg-[#EFEAE2] text-[#4F4840]'
                  }`}
                >
                  {isTrial
                    ? 'New players only'
                    : pkg.creditType === 'class'
                      ? 'Class credits'
                      : 'Games credits'}
                </span>

                <div className="text-4xl font-serif font-medium tabular-nums text-[#171514]">
                  S${pkg.priceSgd}
                </div>

                <div className="text-sm font-bold text-[#171514]">{pkg.name}</div>
                <p className="text-xs text-[#665E55] leading-relaxed">
                  {isTrial
                    ? 'One per person (name and date of birth). Valid 1 month. Any level up to your proposed level.'
                    : pkg.creditType === 'class'
                      ? 'Books Trainings. Valid 4 months from purchase or 3 months from first class.'
                      : 'Books Friendlies and Leagues. Valid 4 months from purchase or 3 months from first class.'}
                </p>
              </div>

              {disabledTrial ? (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#EFEAE2] text-xs text-[#665E55] font-medium">
                  Trial available to new players only (BR-13)
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`w-full h-11 px-4 rounded-xl text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#F2541B] text-white'
                      : 'border border-[#171514]/25 bg-white hover:border-[#171514] text-[#171514]'
                  }`}
                >
                  <span>{isSelected ? 'Selected' : isTrial ? 'Choose trial' : 'Choose'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </article>
          );
        })}
      </div>

      {/* Payment Section */}
      <section className="bg-[#EFEAE2]/75 rounded-2xl border border-[#E6DDD0] p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-semibold tracking-wider uppercase text-[#9A3412]">
            Payment · {chosenPkg ? `${chosenPkg.name} (S$${chosenPkg.priceSgd})` : ''}
          </p>
          <h2 className="text-3xl font-serif font-medium text-[#171514] mt-1">
            PayNow or credit card. No cash.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* PayNow QR */}
          <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-serif font-medium">PayNow QR</h3>
              <span className="text-xs font-mono text-[#665E55]">UEN 202412345K</span>
            </div>

            <div className="flex items-center gap-5">
              {/* Crisp inline SVG QR pattern */}
              <div className="w-32 h-32 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] p-2.5 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full text-[#171514]" aria-label="PayNow QR Code">
                  <rect x="6" y="6" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="13" y="13" width="12" height="12" fill="currentColor" />
                  <rect x="68" y="6" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="75" y="13" width="12" height="12" fill="currentColor" />
                  <rect x="6" y="68" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="13" y="75" width="12" height="12" fill="currentColor" />
                  <rect x="42" y="10" width="8" height="8" fill="currentColor" />
                  <rect x="42" y="26" width="14" height="8" fill="currentColor" />
                  <rect x="10" y="44" width="16" height="8" fill="currentColor" />
                  <rect x="36" y="42" width="18" height="18" fill="#F2541B" />
                  <rect x="64" y="42" width="10" height="10" fill="currentColor" />
                  <rect x="80" y="44" width="12" height="16" fill="currentColor" />
                  <rect x="42" y="68" width="12" height="12" fill="currentColor" />
                  <rect x="64" y="68" width="24" height="8" fill="currentColor" />
                  <rect x="68" y="82" width="18" height="10" fill="currentColor" />
                </svg>
              </div>
              <div className="space-y-2 text-xs text-[#4F4840]">
                <div>
                  Amount: <strong className="text-[#171514] tabular-nums">S${chosenPkg?.priceSgd ?? 0}</strong>
                </div>
                <div>
                  Reference:{' '}
                  <strong className="font-mono text-[#171514]">{paymentRef}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('PayNow');
                    handleSubmitReference();
                  }}
                  className="mt-1 px-3.5 py-2 rounded-xl bg-[#171514] text-white text-xs font-semibold cursor-pointer"
                >
                  I&apos;ve paid by PayNow →
                </button>
              </div>
            </div>
          </div>

          {/* Card Payment Link */}
          <div className="bg-white rounded-2xl border border-[#E6DDD0] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-xl font-serif font-medium">Card payment link</h3>
              <p className="text-sm text-[#665E55]">
                Opens the academy&apos;s payment link outside the app (MVP).
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod('Card');
                pushToast(
                  'info',
                  'External card checkout opened',
                  `Reference ${paymentRef} submitted to Admin queue once paid.`
                );
                handleSubmitReference();
              }}
              className="w-full h-11 px-4 rounded-xl border border-[#171514]/25 bg-white hover:border-[#171514] text-sm font-semibold text-[#171514] flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>Open card link</span>
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3-step Flow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-[#E6DDD0] p-5 space-y-1">
            <div className="text-lg font-serif font-medium">01 Pay</div>
            <p className="text-xs text-[#665E55]">Use the QR or card link.</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E6DDD0] p-5 space-y-1">
            <div className="text-lg font-serif font-medium">02 Admin records</div>
            <p className="text-xs text-[#665E55]">Your package is activated.</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E6DDD0] p-5 space-y-1">
            <div className="text-lg font-serif font-medium">03 Receipt</div>
            <p className="text-xs text-[#665E55]">Emailed to you automatically.</p>
          </div>
        </div>

        <div className="bg-[#FFF3ED] border border-[#F5D0BE] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#7C2D12]">
          <strong>No refunds once purchased</strong>, except where the academy cancels a whole class run. Unused credits are lost at expiry unless frozen or extended.
        </div>
      </section>
    </div>
  );
}
