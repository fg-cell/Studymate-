import { ConvexProviderWithAuth } from 'convex/react';
import { useCallback, useMemo, type ReactNode } from 'react';

import { useAuth } from './auth';
import { getConvex } from './convex';
import { getFirebase } from './firebase';

/**
 * Bridges Firebase Auth (free Spark plan) to Convex.
 * Firebase ID tokens are verified by Convex with Google public keys.
 */
function useFirebaseConvexAuth() {
  const { user, initializing } = useAuth();
  const uid = user?.uid ?? null;

  const fetchAccessToken = useCallback(
    async ({ forceRefreshToken }: { forceRefreshToken: boolean }): Promise<string | null> => {
      const fb = getFirebase();
      const current = fb?.auth.currentUser;
      if (!current) return null;
      try {
        return await current.getIdToken(forceRefreshToken);
      } catch {
        return null;
      }
    },
    // Recreate the fetcher when the signed-in user changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uid]
  );

  return useMemo(
    () => ({
      isLoading: initializing,
      isAuthenticated: Boolean(uid),
      fetchAccessToken,
    }),
    [initializing, uid, fetchAccessToken]
  );
}

/**
 * Wraps children in ConvexProviderWithAuth when Convex is configured.
 * Without a Convex URL the app still runs on local storage only.
 */
export function ConvexBackendProvider({ children }: { children: ReactNode }) {
  const client = getConvex();
  if (!client) return <>{children}</>;
  return (
    <ConvexProviderWithAuth client={client} useAuth={useFirebaseConvexAuth}>
      {children}
    </ConvexProviderWithAuth>
  );
}
