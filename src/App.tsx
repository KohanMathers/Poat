import { useEffect } from 'react';
import { api } from './lib/api';
import { match, usePath } from './lib/router';
import { useSession } from './lib/session';
import { AuthPage } from './home/AuthPage';
import { Home } from './home/Home';
import { Editor } from './editor/Editor';
import { SharedView } from './home/SharedView';

export function App() {
  const path = usePath();
  const { user, ready } = useSession();

  useEffect(() => {
    api
      .me()
      .then(({ user, allowSignup }) => useSession.setState({ user, allowSignup, ready: true }))
      .catch(() => useSession.setState({ ready: true }));
  }, []);

  const sharedLink = match('/s/:shareId', path);
  if (sharedLink) return <SharedView shareId={sharedLink.shareId} />;

  if (!ready) return null;
  if (!user) return <AuthPage />;

  const design = match('/design/:id', path);
  if (design) return <Editor key={design.id} id={design.id} />;

  const section = (['projects', 'templates', 'brand'] as const).find((s) => path === `/${s}`);
  return <Home section={section ?? 'home'} />;
}
