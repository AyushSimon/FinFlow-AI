import React from 'react';
import {
  Briefcase,
  Car,
  Clapperboard,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  Plane,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Tag,
  TrendingUp,
  UtensilsCrossed,
  Zap,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  UtensilsCrossed,
  Home,
  Car,
  ShoppingBag,
  Zap,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  Repeat,
  ShoppingCart,
  Plane,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Tag,
};

export function CategoryIcon({
  name,
  color = '#7C5CFC',
  size = 20,
  badgeSize = 40,
  withBadge = true,
}: {
  name: string;
  color?: string;
  size?: number;
  badgeSize?: number;
  withBadge?: boolean;
}) {
  const IconComp = ICON_MAP[name] ?? Tag;
  if (!withBadge) {
    return <IconComp size={size} color={color} strokeWidth={2} />;
  }
  return (
    <View
      style={[
        styles.badge,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize * 0.34,
          backgroundColor: `${color}22`,
          borderColor: `${color}38`,
        },
      ]}
    >
      <IconComp size={size} color={color} strokeWidth={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
