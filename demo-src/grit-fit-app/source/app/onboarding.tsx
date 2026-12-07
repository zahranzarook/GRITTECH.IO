import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { PrimaryButton } from '../components/PrimaryButton';
import { Icon } from '../components/ui';
import { useStore } from '../hooks/useStore';
import { colors } from '../constants/theme';
const SLIDES = [
  { t: 'Track your movement', b: 'Steps, workouts and heart rate in one beautiful dashboard.', i: 'Footprints', c: colors.amber },
  { t: 'Build stronger habits', b: 'Daily goals, streaks and reminders keep you consistent.', i: 'Flame', c: colors.periwinkle },
  { t: 'Become your best self', b: 'Analytics and achievements show how far you have come.', i: 'Trophy', c: colors.violet },
];
export default function Onboarding() {
  const [n, setN] = useState(0); const r = useRouter(); const { set } = useStore(); const sl = SLIDES[n];
  const finish = () => { set({ seen: true }); r.replace('/auth/welcome' as any); };
  return (
    <LinearGradient colors={[colors.bg, colors.navy]} style={{ flex: 1, padding: 24, paddingTop: 64, justifyContent: 'space-between' }}>
      <Pressable onPress={finish} style={{ alignSelf: 'flex-end' }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Skip</Text></Pressable>
      <View style={{ alignItems: 'center', gap: 20 }}>
        <View style={{ width: 200, height: 200, borderRadius: 100, backgroundColor: colors.glass, borderWidth: 1, borderColor: sl.c, alignItems: 'center', justifyContent: 'center' }}><Icon name={sl.i} color={sl.c} size={84} /></View>
        <Text style={{ color: colors.white, fontSize: 30, fontWeight: '800', textAlign: 'center' }}>{sl.t}</Text>
        <Text style={{ color: colors.muted, fontSize: 16, textAlign: 'center' }}>{sl.b}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>{SLIDES.map((_, k) => <View key={k} style={{ width: k === n ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: k === n ? colors.amber : colors.border }} />)}</View></View>
      <PrimaryButton title={n === 2 ? 'Get Started' : 'Next'} onPress={() => (n === 2 ? finish() : setN(n + 1))} />
    </LinearGradient>);
}
