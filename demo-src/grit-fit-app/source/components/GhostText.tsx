// Big number with a dark "engraved" echo behind it (signature soft-3D look).
import React from 'react';
import { View, Text, TextStyle } from 'react-native';
export function GhostText({ text, size = 34, color, style }: { text: string; size?: number; color: string; style?: TextStyle }) {
  const base = { fontSize: size, fontWeight: '800' as const };
  return (<View><Text style={[base, { position: 'absolute', left: -4, top: -3, color: 'rgba(0,0,0,0.6)' }, style]}>{text}</Text><Text style={[base, { color }, style]}>{text}</Text></View>);
}
