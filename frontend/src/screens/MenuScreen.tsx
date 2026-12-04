import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import Orientation from 'react-native-orientation-locker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { globalStyles as styles, BG_WIDTH, BG_HEIGHT, SCREEN_WIDTH, SCREEN_HEIGHT } from '../theme/globalStyles';
import { useSettings } from '../context/SettingsContext';

const MENU_ITEMS = [
  { id: '1', title: 'Играть', route: 'Play', requiresAuth: true },
  { id: '2', title: 'Друзья', route: 'Friends', requiresAuth: true },
  { id: '3', title: 'Редактор Колод', route: 'DeckEditor', requiresAuth: false },
  { id: '4', title: 'Настройки', route: 'Settings', requiresAuth: false },
];
export default function MenuScreen({ navigation }: any) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const { menuMusic } = useSettings();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useFocusEffect(
      useCallback(() => {
        const checkAuth = async () => {
          const token = await AsyncStorage.getItem('jwt_token');
          setIsAuthenticated(!!token);
        };
        checkAuth();
      }, [])
    );

  useEffect(() => {
    // 1. Поворачиваем экран
    Orientation.lockToLandscapeLeft();

    // 2. Запускаем музыку (файл menu.wav в android/app/src/main/res/raw/)
    if (menuMusic.current && !menuMusic.current.isPlaying()) {
        menuMusic.current.play();
      }

      return () => {
        Orientation.lockToLandscapeLeft();
      };
    }, [menuMusic]);

  // 3. Анимация фона (эффект DVD)
  useEffect(() => {
    translateX.value = withRepeat(
      withTiming(-(BG_WIDTH - SCREEN_WIDTH), { duration: 25000, easing: Easing.inOut(Easing.quad) }),
      -1, true
    );
    translateY.value = withRepeat(
      withTiming(-(BG_HEIGHT - SCREEN_HEIGHT), { duration: 18000, easing: Easing.inOut(Easing.quad) }),
      -1, true
    );
  }, []);

  const animatedBackgroundStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <View style={styles.container}>

      {/* --- 1. АНИМИРОВАННЫЙ ФОН (PNG) --- */}
      <Animated.View style={[styles.background, animatedBackgroundStyle]}>
        <Image
           source={require('../../sprites/backgrounds/background.png')}
           style={{ width: BG_WIDTH, height: BG_HEIGHT }}
           resizeMode="cover"
        />
      </Animated.View>

      {/* --- 2. ЗАГОЛОВОК --- */}
      <Text style={styles.title}>Coalition Zero</Text>

      {/* --- 3. МЕНЮ (Слева) --- */}
      <View style={styles.menuContainer}>
        {MENU_ITEMS.map((item) => {
          // Если кнопка требует авторизации, а юзер не авторизован — блокируем
          const isDisabled = item.requiresAuth && !isAuthenticated;

          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.menuButton, isDisabled && { opacity: 0.4 }]}
              onPress={() => {
                if (isDisabled) {
                  navigation.navigate('Login'); // Кидаем на логин
                } else {
                  navigation.navigate(item.route);
                }
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.menuText}>
                {item.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* --- 4. КНОПКА ЛОГИНА (Правый нижний угол) --- */}
     {!isAuthenticated && (
       <TouchableOpacity
         style={styles.loginButton}
         onPress={() => navigation.navigate('Login')}
         activeOpacity={0.7}
       >
         <Image
           source={require('../../sprites/buttons/loginButton.png')}
           style={styles.loginIcon}
           resizeMode="contain"
         />
       </TouchableOpacity>
     )}

    </View>
  );
}