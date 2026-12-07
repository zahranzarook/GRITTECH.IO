import { Redirect } from 'expo-router';
import { useStore } from '../hooks/useStore';
export default function Index() {
  const { s, ready } = useStore(); if (!ready) return null;
  return <Redirect href={(!s.seen ? '/onboarding' : s.signedIn ? '/(tabs)/home' : '/auth/welcome') as any} />;
}
