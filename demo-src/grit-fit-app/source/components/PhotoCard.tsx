// Pro-tip photo card. Pass `image={require('../assets/images/tip-1.jpg')}` to use a real photo; otherwise a duotone placeholder is drawn.
import React from 'react';
import { View, Text, Image, ImageSourcePropType, Pressable } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle, Path } from 'react-native-svg';
export function PhotoCard({ small, title, from = '#FF6A3D', to = '#8E1B2E', image, onPress }: { small: string; title: string; from?: string; to?: string; image?: ImageSourcePropType; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ width: 158, height: 206, borderRadius: 24, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 12, shadowOffset: { width: 7, height: 8 }, elevation: 8 }}>
      {image ? <Image source={image} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : (
        <Svg width="100%" height="100%" viewBox="0 0 158 206">
          <Defs><LinearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient></Defs>
          <Rect width="158" height="206" fill="url(#pg)" /><Circle cx="98" cy="70" r="27" fill="#14080A" opacity={0.85} /><Path d="M26 206C32 138 72 116 100 116C132 116 158 138 158 206Z" fill="#14080A" opacity={0.85} />
        </Svg>)}
      <View style={{ position: 'absolute', left: 12, bottom: 14, right: 10 }}><Text style={{ color: '#FFB547', fontWeight: '800', fontSize: 11 }}>{small}</Text><Text style={{ color: '#fff', fontWeight: '800', fontSize: 19, fontStyle: 'italic' }}>{title}</Text></View>
    </Pressable>);
}
