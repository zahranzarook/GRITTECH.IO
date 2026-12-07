import React from 'react';
import { Pressable, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients } from '../constants/theme';
export function PrimaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ borderRadius: 19, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: { width: 0, height: pressed ? 3 : 9 }, elevation: pressed ? 3 : 9, transform: [{ translateY: pressed ? 2 : 0 }] })}>
      <LinearGradient colors={[...gradients.primary]} style={{ borderRadius: 19, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.4)' }}><Text style={{ color: colors.ink, fontWeight: '800', fontSize: 15 }}>{title}</Text></LinearGradient>
    </Pressable>);
}
