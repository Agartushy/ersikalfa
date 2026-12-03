import { AudioProvider } from './context/AudioContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { AmbientMediaLayer } from './components/AmbientMediaLayer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { PortalGunNav } from './components/PortalGunNav';
import { SearchModal } from './components/SearchModal';
import { WelcomeGate } from './components/WelcomeGate';
import { HomePage } from './pages/HomePage';
import { AcademyPage } from './pages/AcademyPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { CommunityPage } from './pages/CommunityPage';
import { ExplorePage } from './pages/ExplorePage';
import { CreatorsPage } from './pages/CreatorsPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { HtmlReferencePage } from './pages/HtmlReferencePage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { LibraryPage } from './pages/LibraryPage';
import { CreatorStudioPage } from './pages/CreatorStudioPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { AuthPage } from './pages/AuthPage';
import { AdminPage } from './pages/AdminPage';

function PlatformShell() {
  const { page, navigate } = useAuth();

  const subtleBackdrop = [
    'community',
    'explore',
    'playground',
    'studio',
    'admin',
    'project',
  ].includes(page);

  const renderPage = () => {
    switch (page) {
      case 'home':
        return <HomePage />;
      case 'academy':
        return <AcademyPage />;
      case 'playground':
        return <PlaygroundPage />;
      case 'community':
        return <CommunityPage />;
      case 'explore':
        return <ExplorePage />;
      case 'creators':
        return <CreatorsPage />;
      case 'resources':
        return <ResourcesPage />;
      case 'html-reference':
        return <HtmlReferencePage />;
      case 'ai-assistant':
        return <AiAssistantPage />;
      case 'library':
        return <LibraryPage />;
      case 'studio':
        return <CreatorStudioPage />;
      case 'profile':
        return <ProfilePage />;
      case 'project':
        return <ProjectDetailPage />;
      case 'login':
        return <AuthPage mode="login" />;
      case 'register':
        return <AuthPage mode="register" />;
      case 'forgot-password':
        return <AuthPage mode="forgot" />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#070510] text-[#F3EFFC]">
      <AmbientMediaLayer subtleMode={subtleBackdrop} page={page} />

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1 pb-24">{renderPage()}</main>

        <footer className="border-t border-violet-400/15 bg-[#070510]/85 backdrop-blur-md">
          <div className="max-w-[980px] mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-violet-300/65">
            <span>Grand Line Academy · Dark Anime Coding Academy</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('academy')}
                className="hover:text-pink-300 transition-colors cursor-pointer"
              >
                Academy
              </button>
              <button
                type="button"
                onClick={() => navigate('resources')}
                className="hover:text-cyan-300 transition-colors cursor-pointer"
              >
                Resources
              </button>
              <button
                type="button"
                onClick={() => navigate('playground')}
                className="hover:text-pink-300 transition-colors cursor-pointer"
              >
                Playground
              </button>
              <button
                type="button"
                onClick={() => navigate('community')}
                className="hover:text-cyan-300 transition-colors cursor-pointer"
              >
                Community
              </button>
            </div>
          </div>
        </footer>
      </div>

      <WelcomeGate />
      <AudioPlayerBar />
      <PortalGunNav />
      <SearchModal />
    </div>
  );
}

export function App() {
  return (
    <AudioProvider>
      <AuthProvider>
        <PlatformShell />
      </AuthProvider>
    </AudioProvider>
  );
}

export default App;
