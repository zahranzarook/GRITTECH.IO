import React from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../../components/GlassCard';
import { Screen, ProfileAvatar, StatCard, Chip, Row, SectionHeader, Icon } from '../../components/ui';
import { useStore } from '../../hooks/useStore';
import { colors } from '../../constants/theme';
const GOALS = ['Lose weight', 'Build muscle', 'Improve endurance', 'Maintain fitness', 'Improve general health'];
export default function Profile() {
  const { s, set } = useStore(); const r = useRouter(); const imp = s.units !== 'Metric';
  return (
    <Screen title="Profile" tabs>
      <View style={{ alignItems: 'center', gap: 6 }}><ProfileAvatar name={s.name} size={84} /><Text style={{ color: colors.white, fontSize: 24, fontWeight: '800' }}>{s.name}</Text><Text style={{ color: colors.amber }}>GRIT Pro · Intermediate · Member since Jan 2025</Text></View>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Age" value="29" /><StatCard label="Height" value={imp ? `5'10"` : '178 cm'} /><StatCard label="Weight" value={imp ? '173 lb' : '78.6 kg'} /></View>
      <SectionHeader t="Fitness goal" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{GOALS.map(g => <Chip key={g} t={g} on={s.fitnessGoal === g} onPress={() => set({ fitnessGoal: g })} />)}</View>
      <Row icon="Target" title="Daily goals" onPress={() => r.push('/goals' as any)} right={<Icon name="ChevronRight" color={colors.muted} />} />
      <Row icon="Bell" title="Notifications" onPress={() => r.push('/notifications' as any)} right={<Icon name="ChevronRight" color={colors.muted} />} />
      <Row icon="Settings" title="Settings" onPress={() => r.push('/settings' as any)} right={<Icon name="ChevronRight" color={colors.muted} />} />
    </Screen>);
}
