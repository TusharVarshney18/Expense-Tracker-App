import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Device-local flag recording whether the welcome guide has been shown.
 * Kept in AsyncStorage (not the per-account cache) so signing out does not
 * make existing users sit through the tour again.
 */
const ONBOARDING_KEY = 'expense-counter:onboarding-v1';

export async function hasSeenOnboarding(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_KEY)) === 'true';
  } catch {
    // If storage is unreadable, do not trap the user in the guide.
    return true;
  }
}

export async function markOnboardingSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  } catch {
    // Non-fatal: worst case the guide appears again next launch.
  }
}

export async function resetOnboarding(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ONBOARDING_KEY);
  } catch {
    // Non-fatal.
  }
}
