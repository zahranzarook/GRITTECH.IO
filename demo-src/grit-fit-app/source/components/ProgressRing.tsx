// 3D tube ring: dark groove + gradient arc + drop shadow + highlight.
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop, G } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedProps, withTiming } from 'react-native-reanimated';
import { colors } from '../constants/theme';
const AC = Animated.createAnimatedComponent(Circle);
const PAIR: Record<string, string> = { '#FFB547': '#FF6A3D', '#7C9CFF': '#8B5CF6', '#8B5CF6': '#E8408F', '#FF6A3D': '#E8408F', '#FF4D6D': '#FF8A5C' };
type P = { value: number; goal: number; color: string; color2?: string; label?: string; size?: number; center?: string; stroke?: number };
export function ProgressRing({ value, goal, color, color2, label, size = 92, center, stroke = 12 }: P) {
  const r = (size - stroke) / 2 - 5, c = 2 * Math.PI * r, p = useSharedValue(0), id = 'g' + color.slice(1);
  useEffect(() => { p.value = withTiming(Math.min(value / goal, 1), { duration: 1200 }); }, [value, goal]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  const common = { cx: size / 2, cy: size / 2, r, fill: 'none', strokeLinecap: 'round' as const, strokeDasharray: c };
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.well, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.6)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 0.6 }} style={StyleSheet.absoluteFill} />
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }], position: 'absolute' }}>
          <Defs><SvgGrad id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color} /><Stop offset="1" stopColor={color2 || PAIR[color] || color} /></SvgGrad></Defs>
          <G x={3} y={4}><AC {...common} stroke="#000" strokeOpacity={0.4} strokeWidth={stroke} animatedProps={props} /></G>
          <AC {...common} stroke={`url(#${id})`} strokeWidth={stroke} animatedProps={props} />
          <G x={-stroke / 5} y={-stroke / 5}><AC {...common} stroke="#fff" strokeOpacity={0.28} strokeWidth={Math.max(2, stroke / 5)} animatedProps={props} /></G>
        </Svg>
        {center ? <Text style={{ color: colors.white, fontSize: size / 4.2, fontWeight: '800' }}>{center}</Text> : null}
      </View>
      {label ? <Text style={{ color: colors.muted, fontSize: 10, letterSpacing: 1.3, marginTop: 8, fontWeight: '700' }}>{label.toUpperCase()}</Text> : null}
    </View>);
}
