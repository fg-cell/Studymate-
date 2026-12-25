import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isConvexConfigured } from '@/config/env';
import { api } from '../../convex/_generated/api';
import type { SubscriptionState } from '@/types';

import { useAuth } from './auth';
import { fetchSubscriptionCloud } from './cloud';
import { getConvex } from './convex';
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
    if (!user || !isConvexConfigured) return;
    const client = getConvex();
    if (!client) return;
    const uid = user.uid;
    let active = true;

    const watch = client.watchQuery(api.subscriptions.getCurrent, {});
    const apply = () => {
      if (!active) return;
      let result: { active: boolean; status: string } | undefined;
      try {
        result = watch.localQueryResult();
      } catch {
        // The server rejected the read. Keep Plus locked.
        setCloud({ uid, active: false, status: 'inactive' });
        return;
      }
      if (!result) return;
      const nextActive = result.active === true;
      const status = typeof result.status === 'string' ? result.status : nextActive ? 'active' : 'inactive';
      setCloud({ uid, active: nextActive, status });
    };

    const unsubscribe = watch.onUpdate(apply);
    apply();

    // Catch an auth or server error so the state leaves the loading state.
    client.query(api.subscriptions.getCurrent, {}).catch(() => {
      if (!active) return;
      setCloud({ uid, active: false, status: 'inactive' });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [user]);

  // Derived from the server snapshot. There is no local path to active = true.
  const serverState: SubscriptionState = useMemo(() => {
    if (!user || !isConvexConfigured) {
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
      source: active ? 'convex' : 'none',
    };
  }, [user, cloud, devFlag]);

  const toggleDevFlag = useCallback(async () => {
    // Local test flag only. It never changes the subscription state.
    const next = !devFlag;
    setDevFlag(next);
    await writeJson(DEV_FLAG_KEY, next);
  }, [devFlag]);

  const refresh = useCallback(async () => {
    if (!user || !isConvexConfigured) return;
    try {
      const result = await fetchSubscriptionCloud();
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
