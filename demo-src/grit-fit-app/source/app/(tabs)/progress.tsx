import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { GlassCard } from '../../components/GlassCard';
import { ActivityChart, LineChart } from '../../components/charts';
import { Screen, Segmented, StatCard, SectionHeader, AchievementBadge, Row } from '../../components/ui';
import { colors } from '../../constants/theme';
import { weights, heartTrend, monthlyCalories, achievements, records, demo } from '../../constants/demoData';
export default function Progress() {
  const [tab, setTab] = useState('Weight'); const [sel, setSel] = useState(0);
  const cur = weights[weights.length - 1], start = weights[0];
  return (
    <Screen title="Progress" tabs>
      <Segmented options={['Weight', 'Calories', 'Heart', 'Steps']} value={tab} onChange={setTab} />
      <GlassCard accent={colors.amber}>
        {tab === 'Weight' && <><Text style={{ color: colors.white, fontSize: 34, fontWeight: '800' }}>{cur} kg</Text><Text style={{ color: colors.muted, marginBottom: 8 }}>{(cur - start).toFixed(1)} kg since start · target 75 kg (demo)</Text><LineChart values={weights} /></>}
        {tab === 'Calories' && <><Text style={{ color: colors.muted, marginBottom: 8 }}>Monthly kcal</Text><LineChart values={monthlyCalories} color={colors.rose} /></>}
        {tab === 'Heart' && <><Text style={{ color: colors.muted, marginBottom: 8 }}>Resting HR trend</Text><LineChart values={heartTrend} color={colors.rose} /></>}
        {tab === 'Steps' && <><Text style={{ color: colors.muted, marginBottom: 8 }}>Weekly steps</Text><ActivityChart data={demo.week} selected={sel} onSelect={setSel} /></>}
      </GlassCard>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Start" value={`${start} kg`} /><StatCard label="Current" value={`${cur} kg`} color={colors.amber} /><StatCard label="Target" value="75 kg" color={colors.periwinkle} /></View>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Consistency" value="82%" color={colors.amber} /><StatCard label="Active min" value="264" color={colors.periwinkle} /></View>
      <SectionHeader t="Achievements" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'space-between' }}>{achievements.map(a => <AchievementBadge key={a.t} t={a.t} c={a.c} on={a.on} />)}</View>
      <SectionHeader t="Personal records" />
      {records.map(([k, v]) => <Row key={k} title={k} right={<Text style={{ color: colors.amber, fontWeight: '800' }}>{v}</Text>} />)}
    </Screen>);
}
