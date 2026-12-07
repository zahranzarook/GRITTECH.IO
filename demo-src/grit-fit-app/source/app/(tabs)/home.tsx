import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../../components/GlassCard';
import { Well } from '../../components/Well';
import { GhostText } from '../../components/GhostText';
import { PhotoCard } from '../../components/PhotoCard';
import { ProgressRing } from '../../components/ProgressRing';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ActivityChart, HeartRateGraph, HydrationTracker } from '../../components/charts';
import { Screen, Icon, ProfileAvatar, SectionHeader } from '../../components/ui';
import { useStore } from '../../hooks/useStore';
import { colors, type } from '../../constants/theme';
import { demo, workouts } from '../../constants/demoData';
import { LinearGradient } from 'expo-linear-gradient';
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}: ${String(s % 60).padStart(2, '0')}`;
const EX = ['Bench Press', 'Dumbbell Flys', 'Incline Press'];
const Tab = ({ t, on, onPress }: { t: string; on: boolean; onPress: () => void }) => on
  ? <Well radius={16} style={{ paddingVertical: 8, paddingHorizontal: 13 }}><Text style={{ color: colors.rose, fontWeight: '800', fontSize: 13 }}>{t}</Text></Well>
  : <Pressable onPress={onPress} style={{ paddingVertical: 8, paddingHorizontal: 13 }}><Text style={{ color: colors.muted, fontWeight: '700', fontSize: 13 }}>{t}</Text></Pressable>;
const Tube = ({ pct }: { pct: number }) => (<Well radius={17} style={{ width: 34, height: 132, padding: 3, justifyContent: 'flex-end' }}>{pct > 0 && <LinearGradient colors={['#FF4D6D', '#8B5CF6']} style={{ height: `${pct}%`, borderRadius: 14 }} />}</Well>);
export default function Home() {
  const { s, set } = useStore(); const r = useRouter(); const w = workouts[0];
  const [sel, setSel] = useState(4), [gym, setGym] = useState(72), [st, setSt] = useState(30), [rest, setRest] = useState(12), [ex, setEx] = useState(0), [setN, setSetN] = useState(2), [reps, setReps] = useState(8), [tip, setTip] = useState('Articles');
  useEffect(() => { const t = setInterval(() => { setGym(g => g + 1); setSt(x => (x > 0 ? x - 1 : 30)); setRest(x => (x > 0 ? x - 1 : 30)); }, 1000); return () => clearInterval(t); }, []);
  const logRep = () => { if (reps + 1 >= 12) { setReps(0); setSetN(n => Math.min(3, n + 1)); } else setReps(reps + 1); };
  const pct = (i: number) => (i < setN ? 94 : i === setN ? Math.round((reps / 12) * 94) : 0);
  return (
    <Screen tabs>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <ProfileAvatar name={s.name} size={54} />
        <View style={{ flex: 1 }}><Text style={{ color: colors.muted, fontSize: 11 }}>Hey,</Text><Text style={{ color: colors.coral, fontSize: 20, fontWeight: '800' }}>{s.name}</Text></View>
        <Pressable onPress={() => r.push('/notifications' as any)}><Icon name="Bell" size={20} /></Pressable>
        <View style={{ alignItems: 'flex-end' }}><Text style={{ color: colors.muted, fontSize: 11, marginBottom: 4 }}>{new Date().toLocaleDateString('en', { weekday: 'long' })}</Text><GhostText text={new Date().toLocaleDateString('en', { day: '2-digit', month: 'short' }).toUpperCase()} size={19} color={colors.coral} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <GlassCard style={{ flex: 1 }}><GhostText text={fmt(gym)} size={30} color={colors.amber} /><Text style={{ color: colors.muted, marginTop: 10, fontSize: 11.5 }}>Time in Gym</Text></GlassCard>
        <GlassCard style={{ flex: 1 }}><GhostText text="PPL" size={30} color={colors.coral} /><View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 }}><Text style={{ color: colors.white, fontWeight: '800', flex: 1 }}>1  Chest</Text><Icon name="ChevronRight" size={18} color={colors.rose} /></View></GlassCard>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: colors.white, fontSize: 16, fontWeight: '800' }}>Exercises</Text><View style={{ width: 3, height: 22, backgroundColor: colors.rose, borderRadius: 2 }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>{EX.map((e, i) => <Tab key={e} t={e} on={i === ex} onPress={() => { setEx(i); setSetN(1); setReps(0); }} />)}</ScrollView></View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[1, 2, 3].map(i => (<Pressable key={i} onPress={() => { setSetN(i); setReps(0); }} style={{ alignItems: 'center', gap: 8 }}>
          {i === setN ? <LinearGradient colors={['#FFB547', '#FF6A3D']} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.ink, fontWeight: '800' }}>{i}</Text></LinearGradient> : <Well radius={14} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.muted, fontWeight: '800' }}>{i}</Text></Well>}<Tube pct={pct(i)} /></Pressable>))}
        <Well radius={24} style={{ flex: 1, padding: 14 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
            {[['Reps', `${reps} / 12`, colors.white], ['Weight', '12 kg', colors.white], ['Set time', `00: ${String(st).padStart(2, '0')}`, colors.coral], ['Rest time', `00: ${String(rest).padStart(2, '0')}`, colors.coral]].map(([k, v, c]) => <View key={k} style={{ width: '50%' }}><Text style={[type.label, { color: colors.muted, fontSize: 10 }]}>{k}</Text><Text style={{ color: c, fontSize: 18, fontWeight: '800' }}>{v}</Text></View>)}
          </View>
          <View style={{ marginTop: 14 }}><PrimaryButton title="Log rep" onPress={logRep} /></View>
        </Well>
      </View>
      <View><Text style={{ color: colors.white, fontSize: 17, fontWeight: '800', lineHeight: 21 }}>Session{'\n'}Progress</Text><View style={{ width: 96, height: 3, backgroundColor: colors.rose, borderRadius: 2, marginTop: 6 }} /></View>
      <GlassCard><View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        {demo.rings.map((x, i) => <ProgressRing key={x.label} value={x.value} goal={x.goal} color={[colors.amber, colors.periwinkle, colors.violet][i]} label={x.label} size={96} stroke={18} center={String(x.value)} />)}</View></GlassCard>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: colors.white, fontSize: 16, fontWeight: '800' }}>Pro Tips</Text><View style={{ width: 3, height: 22, backgroundColor: colors.rose, borderRadius: 2 }} />{['Articles', 'Videos'].map(t => <Tab key={t} t={t} on={tip === t} onPress={() => setTip(t)} />)}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingVertical: 6, paddingRight: 10 }}>
        <PhotoCard small="Pro Guide" title={'CHEST DAY\nBASICS'} /><PhotoCard small="Lift like" title="a Pro" from="#FF4D6D" to="#6D1C3F" /><PhotoCard small="Core" title="Strong Basics" from="#FFB547" to="#B4372A" /><PhotoCard small="Run" title="Smarter" from="#8B5CF6" to="#5A1E5F" />
      </ScrollView>
      <GlassCard><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="Footprints" size={19} color={colors.amber} /><Text style={[type.label, { color: colors.muted, flex: 1 }]}>Steps</Text><Text style={{ color: colors.amber, fontWeight: '800' }}>{Math.round(demo.steps.value / s.goals.steps * 100)}%</Text></View>
        <Text style={[type.metric, { color: colors.amber, marginTop: 6 }]}>{demo.steps.value.toLocaleString()} <Text style={{ fontSize: 14, color: colors.muted }}>/ {s.goals.steps.toLocaleString()}</Text></Text>
        <Well radius={6} style={{ height: 11, marginVertical: 10, padding: 2 }}><LinearGradient colors={['#FFB547', '#FF6A3D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${Math.min(demo.steps.value / s.goals.steps, 1) * 100}%`, height: '100%', borderRadius: 5 }} /></Well>
        <Text style={{ color: colors.muted }}>{s.units === 'Metric' ? `${demo.steps.km} km` : `${(demo.steps.km * 0.621).toFixed(1)} mi`} · {demo.steps.kcal} kcal</Text></GlassCard>
      <GlassCard><HeartRateGraph bpm={demo.heart.current} /><Text style={{ color: colors.muted }}>Resting {demo.heart.resting} BPM</Text></GlassCard>
      <GlassCard><HydrationTracker litres={s.water} goal={s.goals.water} onAdd={() => set({ water: Math.min(+(s.water + 0.25).toFixed(2), s.goals.water) })} /></GlassCard>
      <GlassCard><SectionHeader t="Weekly activity" /><Text style={{ color: colors.muted, marginVertical: 6 }}>{demo.week[sel].d}: {Math.round(demo.week[sel].v * 6.5)} kcal</Text><ActivityChart data={demo.week} selected={sel} onSelect={setSel} /></GlassCard>
      <GlassCard><Text style={[type.label, { color: colors.violet }]}>AI Coach · demo</Text><Text style={{ color: colors.white, fontWeight: '800', fontSize: 15, marginTop: 4 }}>Add a 10-min mobility session</Text><Text style={{ color: colors.muted, marginTop: 4 }}>Your hips look tight after Tuesday’s run. A short flow tonight boosts tomorrow’s recovery.</Text></GlassCard>
      <GlassCard><Text style={[type.label, { color: colors.coral }]}>Today's workout</Text><Text style={{ color: colors.white, fontSize: 20, fontWeight: '800', marginVertical: 4 }}>{w.title}</Text><Text style={{ color: colors.muted, marginBottom: 12 }}>{w.min} minutes · {w.ex.length} exercises</Text><PrimaryButton title="Start Workout" onPress={() => r.push({ pathname: '/workout/active', params: { id: w.id } } as any)} /></GlassCard>
    </Screen>);
}
