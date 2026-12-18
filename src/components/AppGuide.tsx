import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { hapticTap } from '@/lib/haptics';
import { useTheme } from '@/theme';
import type { ColorTokens } from '@/theme/colors';
import { Button } from './ui/Button';
import { PressableScale } from './ui/PressableScale';
import { Text } from './ui/Text';
import { TipList, type TipItem } from './ui/TipList';

interface GuideSlide {
  icon: keyof typeof Ionicons.glyphMap;
  accent: keyof ColorTokens;
  title: string;
  body: string;
  tips: TipItem[];
}

const SLIDES: GuideSlide[] = [
  {
    icon: 'wallet-outline',
    accent: 'primary',
    title: 'Welcome to Expense Counter',
    body: 'A calm, private place to track your spending, split bills with friends, and chat — all in one app.',
    tips: [
      {
        icon: 'cloud-offline-outline',
        title: 'Works without a connection',
        subtitle: 'Your saved expenses stay readable offline.'
      },
      {
        icon: 'shield-checkmark-outline',
        title: 'Private by design',
        subtitle: 'No ads, no bank connection, no tracking.'
      }
    ]
  },
  {
    icon: 'add-circle-outline',
    accent: 'success',
    title: 'Track every expense in seconds',
    body: 'Tap the + button on Home, type the amount, pick a category and save. That is it.',
    tips: [
      {
        icon: 'camera-outline',
        title: 'Attach a receipt',
        subtitle: 'Take a photo or pick one from your gallery when adding an expense.'
      },
      {
        icon: 'flag-outline',
        title: 'Set a monthly budget',
        subtitle: 'Add it in Settings to see a progress ring on Home.'
      },
      {
        icon: 'swap-horizontal-outline',
        title: 'Edit or delete anytime',
        subtitle: 'Tap an expense to edit it, or swipe a row for actions.'
      }
    ]
  },
  {
    icon: 'people-outline',
    accent: 'info',
    title: 'Split shared costs with groups',
    body: 'Create a group for a trip, your flat or a dinner, then share the invite code so others can join.',
    tips: [
      {
        icon: 'key-outline',
        title: 'Create or join a group',
        subtitle: 'Share your invite code, or enter one someone sent you.'
      },
      {
        icon: 'receipt-outline',
        title: 'Add shared expenses',
        subtitle: 'Choose who paid and split equally, by percentage, or by exact amounts.'
      },
      {
        icon: 'cash-outline',
        title: 'See balances and settle up',
        subtitle: 'Balances update automatically. Add a UPI ID in Settings so friends can pay you.'
      }
    ]
  },
  {
    icon: 'chatbubbles-outline',
    accent: 'accentViolet',
    title: 'Chat safely with your people',
    body: 'Search for someone by name or email, write a first message, then tap their name to send a chat request.',
    tips: [
      {
        icon: 'paper-plane-outline',
        title: 'Requests keep chat private',
        subtitle: 'They accept or decline before you can message each other.'
      },
      {
        icon: 'ban-outline',
        title: 'Report or block anyone',
        subtitle: 'Open a conversation menu to report or block a user.'
      },
      {
        icon: 'finger-print-outline',
        title: 'Lock the app',
        subtitle: 'Turn on biometric app lock in Settings for extra privacy.'
      }
    ]
  }
];

interface AppGuideProps {
  visible: boolean;
  onClose: () => void;
}

/** First-run welcome guide, also replayable from Settings. */
export function AppGuide({ visible, onClose }: AppGuideProps) {
  const { colors, spacing, radius, shadows } = useTheme();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  useEffect(() => {
    if (visible) {
      // Every time the guide opens, start from the first slide.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIndex(0);
    }
  }, [visible]);

  const goNext = () => {
    hapticTap();
    if (isLast) {
      onClose();
      return;
    }
    setIndex((current) => Math.min(current + 1, SLIDES.length - 1));
  };

  const goBack = () => {
    hapticTap();
    setIndex((current) => Math.max(current - 1, 0));
  };

  const accent = colors[slide.accent];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
          <View
            style={{
              flex: 1,
              width: '100%',
              maxWidth: 560,
              alignSelf: 'center',
              paddingHorizontal: spacing.xl
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: spacing.sm,
                minHeight: 52
              }}
            >
              <Text variant="label" color={colors.textMuted}>
                Step {index + 1} of {SLIDES.length}
              </Text>
              <PressableScale
                onPress={() => {
                  hapticTap();
                  onClose();
                }}
                accessibilityLabel="Skip the guide"
                style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.xs }}
              >
                <Text variant="bodyStrong" color={colors.textMuted}>
                  Skip
                </Text>
              </PressableScale>
            </View>

            <ScrollView
              contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.lg }}
              showsVerticalScrollIndicator={false}
            >
              <View style={{ alignItems: 'center' }}>
                <LinearGradient
                  colors={[`${accent}30`, `${accent}08`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: 56,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: `${accent}33`,
                    ...shadows.card
                  }}
                >
                  <Ionicons name={slide.icon} size={52} color={accent} />
                </LinearGradient>
                <Text
                  variant="title"
                  align="center"
                  color={colors.text}
                  style={{ marginTop: spacing.lg }}
                >
                  {slide.title}
                </Text>
                <Text
                  variant="body"
                  align="center"
                  color={colors.textSecondary}
                  style={{ marginTop: spacing.sm, maxWidth: 420 }}
                >
                  {slide.body}
                </Text>
              </View>

              <TipList
                items={slide.tips}
                style={{ marginTop: spacing.xl, borderRadius: radius.card }}
              />
            </ScrollView>

            <View style={{ paddingBottom: spacing.md }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 8,
                  marginBottom: spacing.lg
                }}
              >
                {SLIDES.map((item, dotIndex) => (
                  <View
                    key={item.title}
                    style={{
                      width: dotIndex === index ? 22 : 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: dotIndex === index ? colors.primary : colors.borderStrong
                    }}
                  />
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                {index > 0 ? (
                  <Button
                    label="Back"
                    variant="secondary"
                    onPress={goBack}
                    fullWidth={false}
                    containerStyle={{ flex: 1 }}
                    style={{ flex: 1 }}
                  />
                ) : null}
                <Button
                  label={isLast ? 'Get started' : 'Next'}
                  icon={isLast ? 'checkmark' : 'arrow-forward'}
                  iconPosition="right"
                  onPress={goNext}
                  containerStyle={{ flex: 2 }}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
