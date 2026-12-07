// Simulated local auth — no backend. Replace onSubmit with your API call.
import React, { useState } from 'react';
import { Text, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from './ui';
import { PrimaryButton } from './PrimaryButton';
import { useStore } from '../hooks/useStore';
import { colors } from '../constants/theme';
const input = { backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 14, color: colors.white } as const;
export function AuthForm({ mode }: { mode: 'signin' | 'signup' | 'forgot' }) {
  const r = useRouter(); const { set } = useStore(); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [name, setName] = useState(''); const [sent, setSent] = useState(false); const [err, setErr] = useState('');
  const submit = () => {
    if (!email.includes('@')) return setErr('Enter a valid email');
    if (mode === 'forgot') return setSent(true);
    if (pw.length < 6) return setErr('Password needs 6+ characters');
    set({ signedIn: true, name: mode === 'signup' && name ? name : email.split('@')[0] }); r.replace('/(tabs)/home' as any);
  };
  const title = { signin: 'Sign in', signup: 'Create account', forgot: 'Reset password' }[mode];
  return (
    <Screen title={title} back>
      {mode === 'signup' && <TextInput placeholder="Name" placeholderTextColor={colors.muted} value={name} onChangeText={setName} style={input} />}
      <TextInput placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" value={email} onChangeText={setEmail} style={input} />
      {mode !== 'forgot' && <TextInput placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry value={pw} onChangeText={setPw} style={input} />}
      {err ? <Text style={{ color: colors.rose }}>{err}</Text> : null}
      {sent ? <Text style={{ color: colors.amber }}>Demo: a reset link would be sent to {email}.</Text> : null}
      <PrimaryButton title={title} onPress={submit} />
      {mode === 'signin' && <Pressable onPress={() => r.push('/auth/forgot' as any)}><Text style={{ color: colors.muted, textAlign: 'center' }}>Forgot password?</Text></Pressable>}
    </Screen>);
}
