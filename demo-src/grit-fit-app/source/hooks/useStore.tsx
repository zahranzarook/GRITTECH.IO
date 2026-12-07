// Central persisted app state (AsyncStorage). Add fields to DEFAULTS to persist more.
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
export const DEFAULTS = {
  name: 'Alex', goals: { steps: 10000, kcal: 600, exercise: 60, water: 2.5, weekly: 4 },
  water: 1.5, units: 'Metric', notif: true, reminders: true, theme: 'Dark', fitnessGoal: 'Build muscle',
  done: 12, seen: false, signedIn: false, analytics: false, devices: { 'Apple Watch (demo)': false, 'Fitbit (demo)': false, 'Garmin (demo)': false },
};
export type Store = typeof DEFAULTS;
const Ctx = createContext<{ s: Store; set: (p: Partial<Store>) => void; ready: boolean }>({ s: DEFAULTS, set: () => {}, ready: false });
export const useStore = () => useContext(Ctx);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Store>(DEFAULTS); const [ready, setReady] = useState(false);
  useEffect(() => { AsyncStorage.getItem('store').then(v => { if (v) setS({ ...DEFAULTS, ...JSON.parse(v) }); }).finally(() => setReady(true)); }, []);
  const set = (p: Partial<Store>) => setS(prev => { const n = { ...prev, ...p }; AsyncStorage.setItem('store', JSON.stringify(n)); return n; });
  return <Ctx.Provider value={{ s, set, ready }}>{children}</Ctx.Provider>;
}
