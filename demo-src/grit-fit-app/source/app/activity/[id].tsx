import React from 'react';
import { View, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { GlassCard } from '../../components/GlassCard';
import { LineChart } from '../../components/charts';
import { Screen, StatCard, Icon } from '../../components/ui';
import { colors } from '../../constants/theme';
import { activities } from '../../constants/demoData';
export default function ActivityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>(); const a = activities.find(x => x.id === id) || activities[0];
  const hr = [92, 110, 128, a.hr - 6, a.hr, a.hr + 8, a.hr + 2, a.hr - 10, 118, 104];
  return (
    <Screen title={a.type} back>
      <GlassCard accent={colors.amber}><Icon name={a.icon} color={colors.amber} size={32} /><Text style={{ color: colors.white, fontSize: 30, fontWeight: '800', marginTop: 8 }}>{a.min} min</Text><Text style={{ color: colors.muted }}>Completed at {a.time} · demo data</Text></GlassCard>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Calories" value={`${a.kcal}`} color={colors.rose} /><StatCard label="Distance" value={a.km ? `${a.km} km` : '-'} /></View>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Pace" value={a.pace} color={colors.periwinkle} /><StatCard label="Avg HR" value={`${a.hr}`} /></View>
      <GlassCard><Text style={{ color: colors.muted, marginBottom: 6 }}>Heart rate (demo)</Text><LineChart values={hr} color={colors.rose} /></GlassCard>
    </Screen>);
}
