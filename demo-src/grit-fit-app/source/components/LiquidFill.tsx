// Liquid that fills a container with a moving wave. level 0..1. Used by the readiness orb and hydration cup.
import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withRepeat, Easing } from 'react-native-reanimated';
export function LiquidFill({ w, h, level, colors = ['#FFB547', '#7C9CFF'], radius = 18 }: { w: number; h: number; level: number; colors?: [string, string]; radius?: number }) {
  const y = useSharedValue(h), x = useSharedValue(0);
  useEffect(() => { y.value = withTiming(h * (1 - Math.min(level, 1)), { duration: 1300 }); }, [level, h]);
  useEffect(() => { x.value = withRepeat(withTiming(-w, { duration: 3200, easing: Easing.linear }), -1); }, [w]);
  const lvl = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const wv = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={{ width: w, height: h, borderRadius: radius, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h + 16 }, lvl]}>
        <Animated.View style={[{ position: 'absolute', top: -12, left: 0, width: w * 2 }, wv]}>
          <Svg width={w * 2} height={14} viewBox="0 0 200 16" preserveAspectRatio="none"><Path d="M0 8Q25 0 50 8T100 8T150 8T200 8V16H0Z" fill={colors[0]} /></Svg>
        </Animated.View>
        <LinearGradient colors={colors} style={{ flex: 1 }} />
      </Animated.View>
    </View>);
}
