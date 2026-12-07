import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { GlassCard } from '../../components/GlassCard';
import { ProgressRing } from '../../components/ProgressRing';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen, SecondaryButton, Icon } from '../../components/ui';
import { useStore } from '../../hooks/useStore';
import { colors } from '../../constants/theme';
import { workouts } from '../../constants/demoData';
const REST = 30;
export default function Active() {
  const { id } = useLocalSearchParams<{ id: string }>(); const r = useRouter(); const { s, set } = useStore();
  const w = workouts.find(x => x.id === id) || workouts[0];
  const [i, setI] = useState(0), [setN, setSetN] = useState(1), [rest, setRest] = useState(0), [paused, setPaused] = useState(false), [secs, setSecs] = useState(0);
  useEffect(() => { const t = setInterval(() => { if (paused) return; setSecs(x => x + 1); setRest(x => (x > 0 ? x - 1 : 0)); }, 1000); return () => clearInterval(t); }, [paused]);
  const ex = w.ex[i];
  const finish = () => { set({ done: s.done + 1 }); r.replace({ pathname: '/workout/complete', params: { id: w.id, secs: String(secs) } } as any); };
  const doneSet = () => { if (setN < ex.sets) { setSetN(setN + 1); setRest(REST); } else if (i < w.ex.length - 1) { setI(i + 1); setSetN(1); setRest(REST); } else finish(); };
  const go = (d: number) => { const n = i + d; if (n >= 0 && n < w.ex.length) { setI(n); setSetN(1); setRest(0); } };
  return (
    <Screen title={w.title} back>
      <Text style={{ color: colors.muted }}>Exercise {i + 1} of {w.ex.length} · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} elapsed</Text>
      <GlassCard accent={w.cat.color} style={{ alignItems: 'center' }}><View style={{ alignItems: 'center', gap: 8 }}><Icon name={w.cat.icon} color={w.cat.color} size={56} /><Text style={{ color: colors.white, fontSize: 26, fontWeight: '800' }}>{ex.n}</Text>
        <Text style={{ color: colors.muted }}>Set {setN}/{ex.sets} · {ex.reps} reps</Text></View></GlassCard>
      <View style={{ alignItems: 'center' }}><ProgressRing value={rest} goal={REST} color={colors.periwinkle} size={170} stroke={12} center={rest > 0 ? `0:${String(rest).padStart(2, '0')}` : 'GO'} /><Text style={{ color: colors.muted, marginTop: 8 }}>{rest > 0 ? 'REST' : 'WORK'}</Text></View>
      <PrimaryButton title={i === w.ex.length - 1 && setN === ex.sets ? 'Finish' : 'Complete Set'} onPress={doneSet} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><SecondaryButton title="Previous" onPress={() => go(-1)} /></View>
        <View style={{ flex: 1 }}><SecondaryButton title={paused ? 'Resume' : 'Pause'} onPress={() => setPaused(!paused)} /></View>
        <View style={{ flex: 1 }}><SecondaryButton title="Next" onPress={() => go(1)} /></View></View>
      <SecondaryButton title="Complete Workout" onPress={finish} />
    </Screen>);
}
