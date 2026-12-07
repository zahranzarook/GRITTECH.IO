import React from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SecondaryButton, Icon } from '../../components/ui';
import { colors, brand } from '../../constants/theme';
export default function Welcome() {
  const r = useRouter();
  return (
    <LinearGradient colors={[colors.bg, colors.navy]} style={{ flex: 1, padding: 24, justifyContent: 'flex-end', gap: 14, paddingBottom: 60 }}>
      <View style={{ alignItems: 'center', marginBottom: 40 }}><Icon name="Activity" color={colors.amber} size={72} /><Text style={{ color: colors.white, fontSize: 34, fontWeight: '800', marginTop: 12 }}>{brand.name}</Text><Text style={{ color: colors.muted }}>Your fitness, beautifully tracked.</Text></View>
      <PrimaryButton title="Sign in" onPress={() => r.push('/auth/signin' as any)} />
      <SecondaryButton title="Create account" onPress={() => r.push('/auth/signup' as any)} />
    </LinearGradient>);
}
