import React, { useEffect, useState } from 'react';
import { Tabs } from 'expo-router/js-tabs';

import { AppGuide } from '@/components/AppGuide';
import { FloatingTabBar } from '@/components/FloatingTabBar';
import { hasSeenOnboarding, markOnboardingSeen } from '@/lib/onboarding';

export default function TabsLayout() {
  const [guideVisible, setGuideVisible] = useState(false);

  useEffect(() => {
    let active = true;
    void hasSeenOnboarding().then((seen) => {
      if (active && !seen) setGuideVisible(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const closeGuide = () => {
    setGuideVisible(false);
    void markOnboardingSeen();
  };

  return (
    <>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="groups" options={{ title: 'Groups' }} />
        <Tabs.Screen name="chat" options={{ title: 'Chat' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>
      <AppGuide visible={guideVisible} onClose={closeGuide} />
    </>
  );
}
