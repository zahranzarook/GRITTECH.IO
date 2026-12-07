import React from 'react';
import { View, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { GlassCard } from '../../components/GlassCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen, StatCard, Chip, Row, SectionHeader } from '../../components/ui';
import { colors } from '../../constants/theme';
import { workouts } from '../../constants/demoData';
export default function WorkoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>(); const r = useRouter(); const w = workouts.find(x => x.id === id) || workouts[0];
  return (
    <Screen title={w.title} back>
      <Text style={{ color: colors.muted, lineHeight: 22 }}>{w.desc}</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Level" value={w.level} /><StatCard label="Time" value={`${w.min} min`} /><StatCard label="Kcal" value={`${w.kcal}`} color={colors.rose} /></View>
      <SectionHeader t="Equipment" /><View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{w.equip.map(e => <Chip key={e} t={e} />)}</View>
      <SectionHeader t={`Exercises (${w.ex.length})`} />
      {w.ex.map((e, i) => <Row key={e.n} title={`${i + 1}. ${e.n}`} sub={`${e.sets} sets × ${e.reps} reps`} />)}
      <PrimaryButton title="Start Workout" onPress={() => r.push({ pathname: '/workout/active', params: { id: w.id } } as any)} />
    </Screen>);
}
