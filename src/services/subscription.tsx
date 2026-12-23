import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';

import { isFirebaseConfigured } from '@/config/env';
import type { SubscriptionState } from '@/types';

import { useAuth } from './auth';
import { fetchSubscriptionCloud } from './cloud';
import { getFirebase } from './firebase';
import { globalKey, readJson, writeJson } from './localStore';

type SubscriptionContextValue = {
  state: SubscriptionState;
  isPlus: boolean;
  toggleDevFlag: () => Promise<void>;
  refresh: () => Promise<void>;
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

const DEV_FLAG_KEY = globalKey('dev-paywall-flag');

type CloudSubscription = {
  uid: string | null;
  active: boolean;
  status: string;
};

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cloud, setCloud] = useState<CloudSubscription>({ uid: null, active: false, status: 'inactive' });
  const [devFlag, setDevFlag] = useState(false);

  useEffect(() => {
    readJson<boolean>(DEV_FLAG_KEY, false)
      .then((stored) => setDevFlag(stored === true))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user || !isFirebaseConfigured) return;
    const fb = getFirebase();
    if (!fb) return;
    const uid = user.uid;

    const unsubscribe = onSnapshot(
      doc(fb.db, 'users', uid, 'subscription', 'current'),
      (snap) => {
        const data = snap.exists() ? (snap.data() as Record<string, unknown>) : {};
        const active = data.active === true;
        const status = typeof data.status === 'string' ? data.status : active ? 'active' : 'inactive';
        setCloud({ uid, active, status });
      },
      () => {
        // Rules may be undeployed. Signed-out/inactive is the safe default.
        setCloud({ uid, active: false, status: 'inactive' });
      }
    );
    return unsubscribe;
  }, [user]);

  // Derived from the server snapshot. There is no local path to active = true.
  const serverState: SubscriptionState = useMemo(() => {
    if (!user || !isFirebaseConfigured) {
      return {
        loading: false,
        active: false,
        status: 'inactive',
        plan: 'Free',
        devFlag,
        source: 'none',
      };
    }
    const loaded = cloud.uid === user.uid;
    const active = loaded && cloud.active;
    return {
      loading: !loaded,
      active,
      status: loaded ? cloud.status : 'inactive',
      plan: active ? 'Plus' : 'Free',
      devFlag,
      source: active ? 'firestore' : 'none',
    };
  }, [user, cloud, devFlag]);

  const toggleDevFlag = useCallback(async () => {
    // Local test flag only. It never changes the subscription state.
    const next = !devFlag;
    setDevFlag(next);
    await writeJson(DEV_FLAG_KEY, next);
  }, [devFlag]);

  const refresh = useCallback(async () => {
    if (!user || !isFirebaseConfigured) return;
    try {
      const result = await fetchSubscriptionCloud(user.uid);
      setCloud({ uid: user.uid, active: result.active, status: result.status });
    } catch {
      // Keep the current known state if the refresh fails.
    }
  }, [user]);

  const value = useMemo<SubscriptionContextValue>(
    () => ({ state: serverState, isPlus: serverState.active, toggleDevFlag, refresh }),
    [serverState, toggleDevFlag, refresh]
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}

export function useSubscription(): SubscriptionContextValue {
  const context = useContext(SubscriptionContext);
  if (!context) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return context;
}
