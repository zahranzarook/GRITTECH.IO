import { Stack } from 'expo-router';
import { StoreProvider } from '../hooks/useStore';
export default function Root() {
  return <StoreProvider><Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom', contentStyle: { backgroundColor: '#2A1206' } }} /></StoreProvider>;
}
