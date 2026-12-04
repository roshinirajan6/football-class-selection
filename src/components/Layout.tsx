import React, { useState } from 'react';
import {
  Calendar,
  CreditCard,
  Inbox,
  LogOut,
  RotateCcw,
  ShieldCheck,
  User,
  Users,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  ClipboardCheck,
  Award,
  Download,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';

export type PlayerTab = 'sessions' | 'session_detail' | 'bookings' | 'packages' | 'profile';
export type CoachTab = 'classes' | 'class_detail' | 'reviews';
export type AdminTab = 'schedule' | 'payments' | 'people';

interface LayoutProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  children: React.ReactNode;
}

export function Layout({ activeTab, onNavigate, children }: LayoutProps) {
  const {
    state,
    currentAccount,
    activePlayer,
    toasts,
    dismissToast,
    switchDemoAccount,
    logout,
    resetDemoData,
  } = useAcademy();

  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showInboxModal, setShowInboxModal] = useState(false);

  const role = currentAccount?.role;
  const isPlayerOrParent = role === 'player' || role === 'parent';
  const isCoach = role === 'coach';
  const isAdmin = role === 'admin';

  const navItems = isPlayerOrParent
    ? [
        { id: 'sessions', label: 'Sessions', icon: Calendar },
        { id: 'bookings', label: 'My bookings', icon: ClipboardCheck },
        { id: 'packages', label: 'Packages', icon: CreditCard },
        { id: 'profile', label: 'Profile', icon: User },
      ]
    : isCoach
      ? [
          { id: 'classes', label: 'Classes', icon: Calendar },
          { id: 'reviews', label: 'Reviews', icon: Award },
        ]
      : isAdmin
        ? [
            { id: 'schedule', label: 'Schedule', icon: Calendar },
            { id: 'payments', label: 'Payments', icon: CreditCard },
            { id: 'people', label: 'People', icon: Users },
          ]
        : [
            { id: 'signup', label: 'Sign up', icon: User },
            { id: 'login', label: 'Log in', icon: ShieldCheck },
          ];

  const subtitle = isAdmin
    ? 'Admin'
    : isCoach
      ? `Coach ${currentAccount?.name}`
      : isPlayerOrParent
        ? activePlayer
          ? `${activePlayer.name} · ${currentAccount?.role === 'parent' ? 'Parent account' : 'Training bookings'}`
          : 'Training bookings'
        : 'Training bookings';

  const accountEmails = currentAccount
    ? state.emails.filter((e) => e.toEmail === currentAccount.email)
    : state.emails.slice(0, 8);

  const demoAccounts = [
    { id: 'acc-eliss', label: 'Eliss', roleTag: 'Adult Player' },
    { id: 'acc-parent-meiling', label: 'Mei-Ling', roleTag: 'Parent (2 kids)' },
    { id: 'acc-p2', label: 'Player Two', roleTag: 'Assessment' },
    { id: 'acc-coach-daniel', label: 'Coach Daniel', roleTag: 'Coach' },
    { id: 'acc-coach-mei', label: 'Coach Mei', roleTag: 'Coach' },
    { id: 'acc-admin', label: 'Shermon', roleTag: 'Admin' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#171514]">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#E6DDD0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Mark */}
          <button
            type="button"
            onClick={() => {
              if (isPlayerOrParent) onNavigate('sessions');
              else if (isCoach) onNavigate('classes');
              else if (isAdmin) onNavigate('schedule');
              else onNavigate('signup');
            }}
            className="flex items-center gap-3 text-left shrink-0 focus-visible:outline-2 focus-visible:outline-[#F2541B] rounded-lg"
          >
            <span className="w-9 h-9 rounded-lg bg-[#F2541B] text-white font-semibold text-sm flex items-center justify-center shrink-0">
              SP
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-semibold text-[15px] tracking-tight text-[#171514] whitespace-nowrap">
                Springleaf Phoenix
              </span>
              <span className="text-xs text-[#665E55] whitespace-nowrap truncate max-w-[170px] sm:max-w-[240px]">
                {subtitle}
              </span>
            </span>
          </button>

          {/* Zone 2: Segmented Navigation (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center p-1 bg-[#EFEAE2] rounded-full border border-[#E6DDD0]"
          >
            {navItems.map((item) => {
              const isActive =
                activeTab === item.id ||
                (activeTab === 'session_detail' && item.id === 'sessions') ||
                (activeTab === 'class_detail' && item.id === 'classes');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`px-4 py-1.5 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#171514] text-white'
                      : 'text-[#4F4840] hover:text-[#171514]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account / Role Switch & Inbox */}
          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setShowInboxModal(true)}
              className="min-h-[40px] px-3 py-1.5 rounded-full border border-[#E6DDD0] bg-white hover:bg-[#F3EDE4] text-xs font-medium text-[#171514] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              title="View email notifications log"
            >
              <Inbox className="w-3.5 h-3.5 text-[#665E55]" />
              <span className="hidden sm:inline">Emails</span>
              <span className="tabular-nums text-[#665E55]">({accountEmails.length})</span>
            </button>

            {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
              <a
                href="/springleaf-phoenix.html"
                download="springleaf-phoenix.html"
                className="min-h-[40px] px-3 py-1.5 rounded-full border border-[#E6DDD0] bg-white hover:border-[#F2541B] text-xs font-medium text-[#171514] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                title="Download standalone single-file HTML app"
              >
                <Download className="w-3.5 h-3.5 text-[#F2541B]" />
                <span className="hidden sm:inline">Download HTML</span>
              </a>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowRoleMenu((v) => !v)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white border border-[#E6DDD0] hover:border-[#171514]/40 text-xs font-medium text-[#171514] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {currentAccount ? 'Switch role' : 'Demo roles'}
              </button>

              {showRoleMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowRoleMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#E6DDD0] shadow-lg p-2 z-50">
                    <div className="px-3 py-1.5 text-xs font-medium text-[#665E55]">
                      Switch prototype account
                    </div>
                    <div className="space-y-0.5">
                      {demoAccounts.map((acc) => {
                        const selected = currentAccount?.id === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              switchDemoAccount(acc.id);
                              setShowRoleMenu(false);
                              if (acc.roleTag === 'Coach') onNavigate('classes');
                              else if (acc.roleTag === 'Admin') onNavigate('schedule');
                              else onNavigate('sessions');
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-left text-sm rounded-xl transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#171514] text-white'
                                : 'hover:bg-[#FAF6F0] text-[#171514]'
                            }`}
                          >
                            <span className="font-medium truncate">{acc.label}</span>
                            <span
                              className={`text-xs ${
                                selected ? 'text-white/75' : 'text-[#665E55]'
                              }`}
                            >
                              {acc.roleTag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="my-1.5 border-t border-[#E6DDD0]" />
                    {currentAccount && (
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setShowRoleMenu(false);
                          onNavigate('login');
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#4F4840] hover:bg-[#FAF6F0] rounded-xl cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log out (Signup / Login view)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setShowRoleMenu(false);
                        onNavigate('sessions');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#9A3412] hover:bg-[#FFF3ED] rounded-xl cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset sample data</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6DDD0]"
      >
        <div
          className="grid items-center h-16 px-1"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              (activeTab === 'session_detail' && item.id === 'sessions') ||
              (activeTab === 'class_detail' && item.id === 'classes');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-[#F2541B]' : 'text-[#665E55]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.8} />
                <span className="truncate max-w-full px-1">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Email Notification Log Modal */}
      {showInboxModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E6DDD0] w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-[#E6DDD0] flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-base text-[#171514]">
                  Email notifications log
                </h3>
                <p className="text-xs text-[#665E55]">
                  MVP sends email for bookings, cancellations, receipts, appeals, and expiry reminders.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInboxModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[#FAF6F0] cursor-pointer"
                aria-label="Close email log"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {accountEmails.length === 0 ? (
                <p className="text-sm text-[#665E55]">No emails sent yet for this account.</p>
              ) : (
                accountEmails.map((eml) => (
                  <div
                    key={eml.id}
                    className="p-4 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0]/60 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#665E55]">
                      <span>To: {eml.toEmail}</span>
                      <span className="tabular-nums font-mono">
                        {eml.sentAt.slice(0, 16).replace('T', ' ')} SGT
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[#171514]">{eml.subject}</div>
                    <p className="text-sm text-[#4F4840] leading-relaxed">{eml.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-[#171514] text-white rounded-xl p-3.5 shadow-lg border border-white/10 flex items-start gap-3"
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" />
            ) : t.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-[#FB923C] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{t.title}</div>
              {t.message && (
                <div className="text-xs text-white/75 mt-0.5 leading-snug">{t.message}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-white/60 hover:text-white p-1 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
