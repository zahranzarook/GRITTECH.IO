// Pressed-in ("inset") surface. React Native has no inset shadow, so this fakes it with a dark top-left gradient.
import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../constants/theme';
export function Well({ children, style, radius = 16 }: { children?: React.ReactNode; style?: ViewStyle; radius?: number }) {
  return (
    <View style={[{ borderRadius: radius, backgroundColor: colors.well, overflow: 'hidden', borderBottomWidth: 1, borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.05)' }, style]}>
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.6)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.55, y: 0.55 }} style={StyleSheet.absoluteFill} />
      {children}
    </View>);
}
