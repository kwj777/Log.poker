import { usePathname } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { AWAY_MS, featureOfPath, setUsageOn, usageFeature, usageIsOn, usageOpened } from './usage';

/** How long after launch before anything is sent: never in the way of the first screen. */
const DELAY_MS = 5000;

/**
 * Counts a launch as an open, and coming back to the app after half an hour
 * away as another. Mounted once, in the root layout.
 */
export function useUsageOpens(): void {
  const awaySince = useRef<number | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => void usageOpened(), DELAY_MS);
    const sub = AppState.addEventListener('change', (state) => {
      const now = Date.now();
      if (state === 'background' || state === 'inactive') {
        if (awaySince.current === null) awaySince.current = now;
        return;
      }
      if (state === 'active') {
        const since = awaySince.current;
        awaySince.current = null;
        if (since !== null && now - since >= AWAY_MS) void usageOpened(now);
      }
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
}

/**
 * Notes which screen is showing, for the weekly row's `features`: the screen
 * by its route, never a session, a hand or anything on it. Mounted once, in
 * the root layout.
 */
export function useUsageScreens(): void {
  const pathname = usePathname();
  useEffect(() => {
    const name = featureOfPath(pathname);
    if (name) void usageFeature(name);
  }, [pathname]);
}

/** The menu's switch: whether usage stats are on, and a way to flip it. */
export function useUsageSwitch(): { on: boolean; toggle: () => void } {
  const [on, setOn] = useState(true);
  useEffect(() => {
    let live = true;
    void usageIsOn().then((value) => { if (live) setOn(value); });
    return () => { live = false; };
  }, []);
  const toggle = useCallback(() => {
    const next = !on;
    setOn(next);
    void setUsageOn(next);
  }, [on]);
  return { on, toggle };
}
