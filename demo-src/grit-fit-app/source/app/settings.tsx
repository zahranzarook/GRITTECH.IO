import React, { useState } from 'react';
import { View, Text, Switch, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../components/GlassCard';
import { Screen, Row, Segmented, SectionHeader, SecondaryButton } from '../components/ui';
import { useStore } from '../hooks/useStore';
import { colors } from '../constants/theme';
export default function Settings() {
  const { s, set } = useStore(); const r = useRouter(); const [faq, setFaq] = useState(false);
  const sw = (v: boolean, f: (b: boolean) => void) => <Switch value={v} onValueChange={f} trackColor={{ true: colors.amber, false: colors.border }} />;
  return (
    <Screen title="Settings" back>
      <SectionHeader t="Notifications" />
      <Row title="Push notifications" right={sw(s.notif, b => set({ notif: b }))} /><Row title="Daily reminders" right={sw(s.reminders, b => set({ reminders: b }))} />
      <SectionHeader t="Units" /><Segmented options={['Metric', 'Imperial']} value={s.units} onChange={v => set({ units: v })} />
      <SectionHeader t="Theme" /><Segmented options={['Dark', 'Light']} value={s.theme} onChange={v => set({ theme: v })} />
      {s.theme === 'Light' && <Text style={{ color: colors.muted }}>Light palette is a preference hook only — add light tokens in constants/theme.ts.</Text>}
      <Row icon="Target" title="Daily goals" onPress={() => r.push('/goals' as any)} />
      <SectionHeader t="Privacy" /><Row title="Share anonymous analytics" right={sw(s.analytics, b => set({ analytics: b }))} />
      <SectionHeader t="Connected devices (demo toggles — no real pairing)" />
      {Object.entries(s.devices).map(([k, v]) => <Row key={k} title={k} right={sw(v as boolean, b => set({ devices: { ...s.devices, [k]: b } }))} />)}
      <SectionHeader t="Account" /><GlassCard><Text style={{ color: colors.muted }}>Display name</Text><TextInput value={s.name} onChangeText={t => set({ name: t })} style={{ color: colors.white, fontSize: 18, fontWeight: '700' }} /></GlassCard>
      <SectionHeader t="Help & support" /><Row title="How do I connect a wearable?" sub={faq ? 'Wire services/health.ts to HealthKit / Health Connect (see docs).' : 'Tap to expand'} onPress={() => setFaq(!faq)} />
      <SecondaryButton title="Sign out" onPress={() => { set({ signedIn: false }); r.replace('/auth/welcome' as any); }} />
    </Screen>);
}
