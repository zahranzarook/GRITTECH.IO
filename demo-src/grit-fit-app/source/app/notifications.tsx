import React from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Row, Icon } from '../components/ui';
import { colors } from '../constants/theme';
import { notifications } from '../constants/demoData';
export default function Notifications() {
  const r = useRouter();
  return (
    <Screen title="Notifications" back>
      {notifications.map(n => <Row key={n.id} icon="Bell" title={n.t} sub={`${n.k} · ${n.b}`} onPress={() => r.push(n.go as any)} right={<Icon name="ChevronRight" color={colors.muted} />} />)}
    </Screen>);
}
