import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/theme';
import { Card } from './Card';
import { Text } from './Text';

export interface TipItem {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}

interface TipListProps {
  title?: string;
  items: TipItem[];
  style?: React.ComponentProps<typeof Card>['style'];
}

/** A short numbered "how it works" card used in empty states and help areas. */
export function TipList({ title, items, style }: TipListProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <Card variant="sunken" style={[{ padding: spacing.lg }, style]}>
      {title ? (
        <Text variant="label" color={colors.textMuted} style={{ marginBottom: spacing.md }}>
          {title}
        </Text>
      ) : null}
      {items.map((item, index) => (
        <View
          key={item.title}
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: spacing.md,
            marginTop: index === 0 ? 0 : spacing.md
          }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: radius.sm,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primarySoft
            }}
          >
            <Ionicons name={item.icon} size={17} color={colors.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="bodyStrong" color={colors.text}>
              {item.title}
            </Text>
            {item.subtitle ? (
              <Text variant="caption" color={colors.textMuted} style={{ marginTop: 2 }}>
                {item.subtitle}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </Card>
  );
}
