import React, { useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Path, Defs, LinearGradient as LG, Stop } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../constants/theme';
import { LiquidFill } from './LiquidFill';
import { Well } from './Well';
function Bar({ v, on }: { v: number; on: boolean }) {
  const h = useSharedValue(0); useEffect(() => { h.value = withTiming(v, { duration: 900 }); }, [v]);
  const st = useAnimatedStyle(() => ({ height: `${h.value}%` as any }));
  return <Animated.View style={[{ width: '100%', borderRadius: 10, overflow: 'hidden', opacity: on ? 1 : 0.5, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 4, shadowOffset: { width: 2, height: 3 } }, st]}><LinearGradient colors={['#FFB547', '#FF6A3D', '#E8408F']} style={{ flex: 1 }} /></Animated.View>;
}
export function ActivityChart({ data, selected, onSelect, height = 130 }: { data: { d: string; v: number }[]; selected: number; onSelect: (i: number) => void; color?: string; height?: number }) {
  return (
    <View style={{ flexDirection: 'row', height, gap: 8 }}>
      {data.map((x, i) => (
        <Pressable key={x.d} onPress={() => onSelect(i)} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <Well radius={13} style={{ flex: 1, width: '100%', padding: 3, justifyContent: 'flex-end' }}><Bar v={x.v} on={i === selected} /></Well>
          <Text style={{ color: i === selected ? colors.amber : colors.muted, fontSize: 11, fontWeight: i === selected ? '800' : '500' }}>{x.d}</Text></Pressable>))}
    </View>);
}
export function LineChart({ values, color = colors.amber, height = 120, width = 320 }: { values: number[]; color?: string; height?: number; width?: number }) {
  const mn = Math.min(...values), mx = Math.max(...values), rng = mx - mn || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, height - 10 - ((v - mn) / rng) * (height - 20)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs><LG id="g" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity="0.3" /><Stop offset="1" stopColor={color} stopOpacity="0" /></LG></Defs>
      <Path d={`${d} L${width} ${height} L0 ${height} Z`} fill="url(#g)" />
      <Path d={d} stroke="#000" strokeOpacity={0.4} strokeWidth={4} fill="none" strokeLinecap="round" transform="translate(2 4)" /><Path d={d} stroke={color} strokeWidth={3.5} fill="none" strokeLinecap="round" />
    </Svg>);
}
export function HeartRateGraph({ bpm = 72 }: { bpm?: number }) {
  const o = useSharedValue(0.5); useEffect(() => { const t = setInterval(() => { o.value = withTiming(o.value > 0.7 ? 0.5 : 1, { duration: 450 }); }, 500); return () => clearInterval(t); }, []);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (<View><Text style={{ color: colors.rose, fontSize: 30, fontWeight: '800' }}>{bpm} <Text style={{ fontSize: 13, color: colors.muted }}>BPM</Text></Text>
    <Animated.View style={st}><Svg width="100%" height={40} viewBox="0 0 200 44"><Path d="M0 24 H50 L58 6 L68 40 L76 24 H120 L128 10 L138 38 L146 24 H200" stroke={colors.rose} strokeWidth={2.5} fill="none" strokeLinejoin="round" /></Svg></Animated.View></View>);
}
export function HydrationTracker({ litres, goal, onAdd }: { litres: number; goal: number; onAdd: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Well radius={18} style={{ padding: 0 }}><LiquidFill w={60} h={92} radius={16} level={litres / goal} colors={['#7C9CFF', '#8B5CF6']} /></Well>
      <View style={{ flex: 1 }}><Text style={{ color: colors.periwinkle, fontSize: 11, letterSpacing: 1.3, fontWeight: '700' }}>HYDRATION</Text>
        <Text style={{ color: colors.white, fontSize: 26, fontWeight: '800' }}>{litres.toFixed(2)} / {goal} L</Text>
        <Pressable onPress={onAdd} style={{ marginTop: 8, borderRadius: 16, overflow: 'hidden' }}><LinearGradient colors={['#FFB547', '#FF6A3D']} style={{ paddingVertical: 10, alignItems: 'center' }}><Text style={{ color: colors.ink, fontWeight: '800' }}>+ Add 250 ml</Text></LinearGradient></Pressable></View>
    </View>);
}
