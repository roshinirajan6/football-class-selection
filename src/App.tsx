import { useEffect, useState } from 'react';
import { AcademyProvider, useAcademy } from './context/AcademyContext';
import { Layout } from './components/Layout';
import { AuthView } from './components/AuthView';
import { PlayerBrowseView } from './components/PlayerBrowseView';
import { PlayerSessionDetailView } from './components/PlayerSessionDetailView';
import { PlayerBookingsView } from './components/PlayerBookingsView';
import { PlayerPackagesView } from './components/PlayerPackagesView';
import { PlayerProfileView } from './components/PlayerProfileView';
import { CoachClassesView } from './components/CoachClassesView';
import { CoachReviewsView } from './components/CoachReviewsView';
import { AdminScheduleView } from './components/AdminScheduleView';
import { AdminPaymentsView } from './components/AdminPaymentsView';
import { AdminPeopleView } from './components/AdminPeopleView';

function AppShell() {
  const { currentAccount } = useAcademy();
  const [activeTab, setActiveTab] = useState<string>('sessions');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('ses-dec15-ds');
  const [coachSessionId, setCoachSessionId] = useState<string | null>(null);

  // Keep activeTab aligned when switching roles or logging out
  useEffect(() => {
    if (!currentAccount) {
      if (activeTab !== 'signup' && activeTab !== 'login') {
        setActiveTab('signup');
      }
      return;
    }

    if (currentAccount.role === 'coach') {
      if (!['classes', 'class_detail', 'reviews'].includes(activeTab)) {
        setActiveTab('classes');
        setCoachSessionId(null);
      }
    } else if (currentAccount.role === 'admin') {
      if (!['schedule', 'payments', 'people'].includes(activeTab)) {
        setActiveTab('schedule');
      }
    } else {
      if (
        !['sessions', 'session_detail', 'bookings', 'packages', 'profile'].includes(
          activeTab
        )
      ) {
        setActiveTab('sessions');
      }
    }
  }, [currentAccount, activeTab]);

  const navigate = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'classes') setCoachSessionId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout activeTab={activeTab} onNavigate={navigate}>
      {!currentAccount ? (
        <AuthView
          mode={activeTab === 'login' ? 'login' : 'signup'}
          onModeChange={(m) => navigate(m)}
          onAuthenticated={(role) => {
            if (role === 'coach') navigate('classes');
            else if (role === 'admin') navigate('schedule');
            else navigate('sessions');
          }}
        />
      ) : currentAccount.role === 'coach' ? (
        activeTab === 'reviews' ? (
          <CoachReviewsView />
        ) : (
          <CoachClassesView
            selectedSessionId={coachSessionId}
            onSelectSession={(id) => {
              setCoachSessionId(id);
              setActiveTab(id ? 'class_detail' : 'classes');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={navigate}
          />
        )
      ) : currentAccount.role === 'admin' ? (
        activeTab === 'payments' ? (
          <AdminPaymentsView />
        ) : activeTab === 'people' ? (
          <AdminPeopleView />
        ) : (
          <AdminScheduleView />
        )
      ) : activeTab === 'session_detail' ? (
        <PlayerSessionDetailView
          sessionId={selectedSessionId}
          onBack={() => navigate('sessions')}
          onNavigate={navigate}
        />
      ) : activeTab === 'bookings' ? (
        <PlayerBookingsView onNavigate={navigate} />
      ) : activeTab === 'packages' ? (
        <PlayerPackagesView onNavigate={navigate} />
      ) : activeTab === 'profile' ? (
        <PlayerProfileView />
      ) : (
        <PlayerBrowseView
          onSelectSession={(id) => {
            setSelectedSessionId(id);
            navigate('session_detail');
          }}
          onNavigate={navigate}
        />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AcademyProvider>
      <AppShell />
    </AcademyProvider>
  );
}
