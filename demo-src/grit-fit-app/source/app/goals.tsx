import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/ui';
import { useStore } from '../hooks/useStore';
import { colors } from '../constants/theme';
const DEFS: [keyof typeof import('../hooks/useStore').DEFAULTS.goals, string, number, string][] = [['steps', 'Daily steps', 500, ''], ['kcal', 'Calories (kcal)', 50, ''], ['exercise', 'Exercise (min)', 5, ''], ['water', 'Hydration (L)', 0.25, ''], ['weekly', 'Workouts / week', 1, '']];
export default function Goals() {
  const { s, set } = useStore();
  const bump = (k: string, d: number) => set({ goals: { ...s.goals, [k]: Math.max(+(((s.goals as any)[k] as number) + d).toFixed(2), d > 0 ? d : 0) } as any });
  return (
    <Screen title="Goals" back>
      {DEFS.map(([k, label, step]) => (
        <GlassCard key={k}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View><Text style={{ color: colors.muted }}>{label}</Text><Text style={{ color: colors.white, fontSize: 24, fontWeight: '800' }}>{s.goals[k]}</Text></View>
          <View style={{ flexDirection: 'row', gap: 10 }}>{[-step, step].map(d => <Pressable key={d} onPress={() => bump(k, d)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.amber, fontSize: 22 }}>{d < 0 ? '−' : '+'}</Text></Pressable>)}</View></View></GlassCard>))}
    </Screen>);
}
