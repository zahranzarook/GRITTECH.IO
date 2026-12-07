// Shared UI: Screen, SectionHeader, Segmented, StatCard, Row, Chip, ProfileAvatar, FloatingActionButton, AchievementBadge, WorkoutCard, SecondaryButton, Icon
import React from 'react';
import { ScrollView, View, Text, Pressable, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as L from 'lucide-react-native';
import { colors, type, gradients } from '../constants/theme';
import { GlassCard } from './GlassCard';
import { Well } from './Well';
const raised = { backgroundColor: '#272A30', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 5, height: 6 }, elevation: 6 } as const;
export const Icon = ({ name, color = colors.white, size = 22 }: { name: string; color?: string; size?: number }) => { const I = (L as any)[name] || L.Activity; return <I color={color} size={size} />; };
export function Screen({ title, back, right, children, tabs }: { title?: string; back?: boolean; right?: React.ReactNode; children: React.ReactNode; tabs?: boolean }) {
  const r = useRouter();
  return (
    <LinearGradient colors={['#24272D', '#17181C']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 60, paddingBottom: tabs ? 140 : 48, gap: 16 }}>
        {(title || back) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {back && <Pressable onPress={() => r.back()} style={[raised, { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }]}><Icon name="ChevronLeft" size={20} /></Pressable>}
            <Text style={{ color: colors.white, fontSize: 26, fontWeight: '800', flex: 1 }}>{title}</Text>{right}
          </View>)}
        {children}
      </ScrollView>
    </LinearGradient>);
}
export const SectionHeader = ({ t, action, onAction }: { t: string; action?: string; onAction?: () => void }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
    <Text style={{ color: colors.white, fontSize: 18, fontWeight: '800' }}>{t}</Text>
    {action && <Pressable onPress={onAction}><Text style={{ color: colors.coral, fontWeight: '700' }}>{action}</Text></Pressable>}
  </View>);
export function Segmented({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <Well radius={22} style={{ flexDirection: 'row', padding: 4 }}>
      {options.map(o => o === value ? (
        <Pressable key={o} onPress={() => onChange(o)} style={{ flex: 1, borderRadius: 18, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 5, shadowOffset: { width: 0, height: 4 }, elevation: 4 }}>
          <LinearGradient colors={[...gradients.primary]} style={{ paddingVertical: 9, borderRadius: 18, alignItems: 'center' }}><Text style={{ color: colors.ink, fontWeight: '800' }}>{o}</Text></LinearGradient></Pressable>
      ) : (<Pressable key={o} onPress={() => onChange(o)} style={{ flex: 1, paddingVertical: 9, alignItems: 'center' }}><Text style={{ color: colors.muted, fontWeight: '700' }}>{o}</Text></Pressable>))}
    </Well>);
}
export const StatCard = ({ label, value, color = colors.white, style }: { label: string; value: string; color?: string; style?: ViewStyle }) => (
  <GlassCard style={{ flex: 1, ...style }}><Text style={[type.label, { color: colors.muted }]}>{label}</Text><Text style={{ color, fontSize: 21, fontWeight: '800', marginTop: 4 }}>{value}</Text></GlassCard>);
export const Row = ({ title, sub, right, onPress, icon }: { title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; icon?: string }) => (
  <Pressable onPress={onPress}><GlassCard><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    {icon && <Well radius={13} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={colors.amber} size={20} /></Well>}
    <View style={{ flex: 1 }}><Text style={{ color: colors.white, fontWeight: '700' }}>{title}</Text>{sub ? <Text style={{ color: colors.muted, marginTop: 2 }}>{sub}</Text> : null}</View>{right}
  </View></GlassCard></Pressable>);
export const Chip = ({ t, on, onPress }: { t: string; on?: boolean; onPress?: () => void }) => (
  <Pressable onPress={onPress}>{on ? <Well radius={20} style={{ paddingVertical: 10, paddingHorizontal: 15 }}><Text style={{ color: colors.coral, fontWeight: '700' }}>{t}</Text></Well> : <View style={[raised, { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20 }]}><Text style={{ color: colors.white, fontWeight: '600' }}>{t}</Text></View>}</Pressable>);
export const ProfileAvatar = ({ name, size = 44 }: { name: string; size?: number }) => (
  <LinearGradient colors={['#FFB547', '#FF6A3D', '#E8408F']} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 4, height: 5 }, elevation: 6 }}>
    <Text style={{ color: colors.ink, fontWeight: '800', fontSize: size / 2.3 }}>{name.slice(0, 1).toUpperCase()}</Text></LinearGradient>);
export const FloatingActionButton = ({ icon, onPress }: { icon: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={{ position: 'absolute', right: 24, bottom: 112, width: 58, height: 58, borderRadius: 29, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: { width: 0, height: 9 }, elevation: 10 }}><LinearGradient colors={[...gradients.primary]} style={{ flex: 1, borderRadius: 29, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.4)' }}><Icon name={icon} color={colors.ink} /></LinearGradient></Pressable>);
export const SecondaryButton = ({ title, onPress }: { title: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [raised, { paddingVertical: 13, paddingHorizontal: 20, borderRadius: 19, alignItems: 'center', opacity: pressed ? 0.85 : 1 }]}><Text style={{ color: colors.white, fontWeight: '700' }}>{title}</Text></Pressable>);
export const AchievementBadge = ({ t, c, on }: { t: string; c: string; on: boolean }) => (
  <View style={{ width: '31%', alignItems: 'center', opacity: on ? 1 : 0.4 }}>
    <LinearGradient colors={[c, '#E8408F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 8, shadowOffset: { width: 4, height: 6 }, elevation: 8 }}><Icon name={on ? 'Award' : 'Lock'} color={colors.ink} size={28} /></LinearGradient>
    <Text style={{ color: colors.white, fontSize: 11, textAlign: 'center', marginTop: 8, fontWeight: '700' }}>{t}</Text></View>);
export const WorkoutCard = ({ w, onPress }: { w: any; onPress: () => void }) => (
  <Pressable onPress={onPress} style={{ width: '48%' }}><GlassCard>
    <LinearGradient colors={[w.cat.color, '#E8408F']} style={{ width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}><Icon name={w.cat.icon} color={colors.ink} size={20} /></LinearGradient>
    <Text style={{ color: colors.white, fontWeight: '800', marginTop: 12 }}>{w.cat.name}</Text>
    <Text style={{ color: colors.muted, marginTop: 2 }}>{w.min} min · {w.kcal} kcal</Text></GlassCard></Pressable>);
