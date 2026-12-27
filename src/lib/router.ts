import { useCallback, useEffect, useState } from 'react';

export type Route =
  | { page: 'home' }
  | { page: 'academic' }
  | { page: 'interview' }
  | { page: 'papers'; questionId?: string }
  | { page: 'practice' }
  | { page: 'notes' }
  | { page: 'level'; id: string };

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { page: 'home' };
  const [pathPart, queryPart = ''] = clean.split('?');
  const [segment, param] = pathPart.split('/');
  if (segment === 'academic') return { page: 'academic' };
  if (segment === 'interview') return { page: 'interview' };
  if (segment === 'papers') {
    const q = new URLSearchParams(queryPart).get('q')?.trim();
    return q ? { page: 'papers', questionId: q } : { page: 'papers' };
  }
  if (segment === 'practice') return { page: 'practice' };
  if (segment === 'notes') return { page: 'notes' };
  if (segment === 'level' && param) return { page: 'level', id: decodeURIComponent(param) };
  return { page: 'home' };
}

export function routeToHash(route: Route): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'academic':
      return '#/academic';
    case 'interview':
      return '#/interview';
    case 'papers':
      return route.questionId
        ? `#/papers?q=${encodeURIComponent(route.questionId)}`
        : '#/papers';
    case 'practice':
      return '#/practice';
    case 'notes':
      return '#/notes';
    case 'level':
      return `#/level/${encodeURIComponent(route.id)}`;
  }
}

export function useHashRouter() {
  const [route, setRoute] = useState<Route>(() =>
    typeof window !== 'undefined' ? parseHash(window.location.hash) : { page: 'home' }
  );

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: Route) => {
    const target = routeToHash(next);
    if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}
