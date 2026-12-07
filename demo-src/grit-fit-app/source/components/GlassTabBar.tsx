// Gradient pill tab bar with a raised white chip that springs between tabs.
import React, { useState, useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Icon } from './ui';
import { gradients } from '../constants/theme';
const ICONS: Record<string, [string, string]> = { home: ['House', 'Home'], activity: ['Activity', 'Activity'], workout: ['Dumbbell', 'Workout'], progress: ['TrendingUp', 'Progress'], profile: ['User', 'Profile'] };
export function GlassTabBar({ state, navigation }: BottomTabBarProps) {
  const [w, setW] = useState(0); const slot = (w - 10) / state.routes.length; const x = useSharedValue(0);
  useEffect(() => { x.value = withSpring(state.index * slot, { damping: 13, stiffness: 150 }); }, [state.index, slot]);
  const chip = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 16, right: 16, bottom: 24, height: 66, borderRadius: 33, shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 14 }, elevation: 14 }}>
      <LinearGradient colors={[...gradients.nav]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 33, flexDirection: 'row', padding: 5, borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.3)' }}>
        <Animated.View style={[{ position: 'absolute', top: 6, left: 5, width: slot, height: 54, borderRadius: 27, backgroundColor: '#F4EFEC', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 5 }, elevation: 6 }, chip]} />
        {state.routes.map((r, i) => { const on = state.index === i, [ic, label] = ICONS[r.name] || ['Activity', r.name], col = on ? '#E8408F' : 'rgba(255,255,255,0.85)';
          return (<Pressable key={r.key} onPress={() => navigation.navigate(r.name)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}><Icon name={ic} size={20} color={col} /><Text style={{ fontSize: 9, fontWeight: '700', color: col }}>{label}</Text></Pressable>); })}
      </LinearGradient>
    </View>);
}
