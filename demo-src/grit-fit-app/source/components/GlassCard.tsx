// Raised soft-3D card (name kept for backwards compatibility; `SoftCard` is an alias). Two stacked shadows = dark bottom-right + light top-left.
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, gradients } from '../constants/theme';
export function GlassCard({ children, style, accent }: { children: React.ReactNode; style?: ViewStyle; accent?: string }) {
  return (
    <View style={[{ borderRadius: radius.xl, backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 8, height: 9 }, elevation: 10 }, style]}>
      <View style={{ borderRadius: radius.xl, shadowColor: '#fff', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: -6, height: -6 } }}>
        <LinearGradient colors={[...gradients.raised]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.xl, borderWidth: 1, borderColor: accent ? accent + '55' : colors.border, overflow: 'hidden' }}>
          <View style={{ padding: 16 }}>{children}</View>
        </LinearGradient>
      </View>
    </View>);
}
export const SoftCard = GlassCard;
