import React, { useEffect } from 'react';
import { View, Text, Share } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { GlassCard } from '../../components/GlassCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen, StatCard, SecondaryButton, Icon } from '../../components/ui';
import { colors } from '../../constants/theme';
import { workouts } from '../../constants/demoData';
export default function Complete() {
  const { id, secs } = useLocalSearchParams<{ id: string; secs: string }>(); const r = useRouter(); const w = workouts.find(x => x.id === id) || workouts[0];
  const sc = useSharedValue(0); useEffect(() => { sc.value = withSpring(1, { damping: 8 }); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  const t = Number(secs || 0);
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 10, marginTop: 20 }}>
        <Animated.View style={[{ width: 110, height: 110, borderRadius: 55, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }, st]}><Icon name="Trophy" color={colors.bg} size={52} /></Animated.View>
        <Text style={{ color: colors.white, fontSize: 28, fontWeight: '800' }}>Workout Completed</Text><Text style={{ color: colors.muted }}>{w.title}</Text></View>
      <View style={{ flexDirection: 'row', gap: 12 }}><StatCard label="Duration" value={`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`} /><StatCard label="Calories" value={`${w.kcal}`} color={colors.rose} /><StatCard label="Exercises" value={`${w.ex.length}`} color={colors.amber} /></View>
      <GlassCard accent={colors.violet}><Text style={{ color: colors.white, fontWeight: '800' }}>New achievement unlocked</Text><Text style={{ color: colors.muted }}>Another workout in the books — keep the streak alive!</Text></GlassCard>
      <SecondaryButton title="Share Workout" onPress={() => Share.share({ message: `I just finished ${w.title} on GRIT Fit!` })} />
      <PrimaryButton title="Done" onPress={() => r.replace('/(tabs)/home' as any)} />
    </Screen>);
}
