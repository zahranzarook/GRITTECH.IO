import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../../components/GlassCard';
import { ActivityChart } from '../../components/charts';
import { Screen, Segmented, StatCard, Row, Icon, SectionHeader } from '../../components/ui';
import { colors } from '../../constants/theme';
import { ranges, activities } from '../../constants/demoData';
export default function ActivityScreen() {
  const r = useRouter(); const [rg, setRg] = useState('Week'); const [sel, setSel] = useState(0); const d = ranges[rg];
  return (
    <Screen title="Activity" tabs>
      <Segmented options={['Day', 'Week', 'Month']} value={rg} onChange={v => { setRg(v); setSel(0); }} />
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Steps" value={d.steps.toLocaleString()} color={colors.amber} /><StatCard label="Distance" value={`${d.km} km`} /></View>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Active kcal" value={String(d.kcal)} color={colors.rose} /><StatCard label="Exercise" value={`${d.min} min`} color={colors.periwinkle} /><StatCard label="Avg HR" value={`${d.hr}`} /></View>
      <GlassCard><Text style={{ color: colors.muted, marginBottom: 8 }}>{d.label}</Text><ActivityChart data={d.chart} selected={sel} onSelect={setSel} /></GlassCard>
      <SectionHeader t="Timeline" />
      {activities.map(a => <Row key={a.id} icon={a.icon} title={a.type} sub={`${a.time} · ${a.min} min${a.km ? ` · ${a.km} km` : ''} · ${a.kcal} kcal`} right={<Icon name="ChevronRight" color={colors.muted} />} onPress={() => r.push(`/activity/${a.id}` as any)} />)}
    </Screen>);
}
