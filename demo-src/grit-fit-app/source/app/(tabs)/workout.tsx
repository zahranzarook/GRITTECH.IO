import React from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../../components/GlassCard';
import { ProgressRing } from '../../components/ProgressRing';
import { Screen, StatCard, SectionHeader, WorkoutCard, FloatingActionButton } from '../../components/ui';
import { useStore } from '../../hooks/useStore';
import { colors } from '../../constants/theme';
import { workouts } from '../../constants/demoData';
export default function WorkoutTab() {
  const r = useRouter(); const { s } = useStore();
  return (
    <>
      <Screen title="Workout" tabs>
        <GlassCard accent={colors.amber}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <ProgressRing value={3} goal={s.goals.weekly} color={colors.amber} size={84} center={`3/${s.goals.weekly}`} />
          <View style={{ flex: 1 }}><Text style={{ color: colors.muted, fontSize: 11 }}>TODAY'S PLAN</Text><Text style={{ color: colors.white, fontWeight: '800', fontSize: 18 }}>{workouts[0].title}</Text><Text style={{ color: colors.muted }}>7-day streak · {s.done} total</Text></View></View></GlassCard>
        <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Training" value="4h 20m" /><StatCard label="Burned" value="1,420" color={colors.rose} /><StatCard label="Complete" value="82%" color={colors.amber} /></View>
        <SectionHeader t="Categories" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>{workouts.map(w => <WorkoutCard key={w.id} w={w} onPress={() => r.push(`/workout/${w.id}` as any)} />)}</View>
      </Screen>
      <FloatingActionButton icon="Play" onPress={() => r.push({ pathname: '/workout/active', params: { id: workouts[0].id } } as any)} />
    </>);
}
