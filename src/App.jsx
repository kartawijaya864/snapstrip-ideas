import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import LandingPage from './components/landing/LandingPage.jsx';
import { ToastProvider } from './hooks/useToast.jsx';

// Editor dimuat hanya saat dibutuhkan -> landing page lebih ringan
const EditorPage = lazy(() => import('./components/editor/EditorPage.jsx'));

const HOME = { page: 'home' };

export default function App() {
  const [route, setRoute] = useState(HOME);

  // tombol Back browser ikut berfungsi
  useEffect(() => {
    const onPop = (event) => setRoute(event.state?.route ?? HOME);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next) => {
    window.history.pushState({ route: next }, '');
    setRoute(next);
    window.scrollTo(0, 0);
  }, []);

  const goHome = useCallback(() => {
    if (window.history.state?.route?.page === 'editor') window.history.back();
    else setRoute(HOME);
    window.scrollTo(0, 0);
  }, []);

  return (
    <ToastProvider>
      {route.page === 'editor' ? (
        <Suspense fallback={<div className="page-loading">Loading editor…</div>}>
          <EditorPage
            key={`${route.memoryId ?? 'new'}-${route.templateId ?? ''}`}
            templateId={route.templateId}
            memoryId={route.memoryId}
            onExit={goHome}
          />
        </Suspense>
      ) : (
        <LandingPage
          onStart={(templateId) => navigate({ page: 'editor', templateId })}
          onOpenMemory={(memoryId) => navigate({ page: 'editor', memoryId })}
        />
      )}
    </ToastProvider>
  );
}
