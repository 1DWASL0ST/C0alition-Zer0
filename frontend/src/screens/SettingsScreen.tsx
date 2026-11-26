import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, Alert } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import Sound from 'react-native-sound';
import { globalStyles as styles, BG_WIDTH, BG_HEIGHT, SCREEN_WIDTH, SCREEN_HEIGHT } from '../theme/globalStyles';
import { settingsStyles } from '../theme/settingsStyles';
import { useSettings } from '../context/SettingsContext';
import { logoutUser } from '../api/client';

// Сколько сегментов в шкале громкости
const VOLUME_STEPS = 10;

export default function SettingsScreen({ navigation }: any) {
  const { volume, setVolume, language } = useSettings();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  // Анимация фона (как в меню и логине)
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

  // Уменьшить / увеличить громкость на 1 шаг (10%)
  const changeVolume = (delta: number) => {
    const next = Math.round((volume + delta) * 10) / 10;
    const clamped = Math.max(0, Math.min(1, next));
    setVolume(clamped);
  };

const handleLogout = async () => {
  Alert.alert(
    "Выход",
    "Вы уверены, что хотите выйти?",
    [
      { text: "Отмена", style: "cancel" },
      {
        text: "Выйти",
        style: "destructive",
        onPress: async () => {
          try {
            await logoutUser();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Menu' }],
            });

          } catch (error) {
            console.error('Ошибка при выходе:', error);
            Alert.alert('Ошибка', 'Не удалось выйти из аккаунта');
          }
        }
      }
    ]
  );
};

  const activeSegments = Math.round(volume * VOLUME_STEPS);

  return (
    <View style={styles.container}>
      {/* Фон */}
      <Animated.View style={[styles.background, animatedBackgroundStyle]}>
        <Image
          source={require('../../sprites/backgrounds/background.png')}
          style={{ width: BG_WIDTH, height: BG_HEIGHT }}
          resizeMode="cover"
        />
      </Animated.View>

      {/* Заголовок */}
      <Text style={styles.title}>Coalition Zero</Text>

      {/* Панель настроек */}
      <View style={settingsStyles.overlay}>
        <View style={settingsStyles.panel}>
          <Text style={settingsStyles.title}>Настройки</Text>

          {/* --- Громкость --- */}
          <View style={settingsStyles.settingRow}>
            <Text style={settingsStyles.label}>
              Громкость: {Math.round(volume * 100)}%
            </Text>

            <View style={settingsStyles.volumeRow}>
              {/* Кнопка "−" */}
              <TouchableOpacity
                style={settingsStyles.volumeBtn}
                onPress={() => changeVolume(-0.1)}
              >
                <Text style={settingsStyles.volumeBtnText}>−</Text>
              </TouchableOpacity>

              {/* Шкала из сегментов */}
              <View style={settingsStyles.volumeBar}>
                {Array.from({ length: VOLUME_STEPS }).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      settingsStyles.volumeSegment,
                      i < activeSegments && settingsStyles.volumeSegmentActive,
                    ]}
                  />
                ))}
              </View>

              {/* Кнопка "+" */}
              <TouchableOpacity
                style={settingsStyles.volumeBtn}
                onPress={() => changeVolume(0.1)}
              >
                <Text style={settingsStyles.volumeBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* --- Язык --- */}
          <View style={settingsStyles.settingRow}>
            <Text style={settingsStyles.label}>Язык: {language === 'ru' ? 'RU' : 'EN'}</Text>
            <TouchableOpacity
              style={[settingsStyles.langButton, settingsStyles.langButtonDisabled]}
              disabled
            >
              <Text style={settingsStyles.langButtonText}>
                {language === 'ru' ? 'English (soon)' : 'Русский (soon)'}
              </Text>
            </TouchableOpacity>
          </View>
          {/* --- Выход --- */}
          <TouchableOpacity
            style={settingsStyles.backButton} // Используем стиль кнопки Назад
            onPress={handleLogout}
          >
            <Text style={settingsStyles.backText}>Выйти из аккаунта</Text>
          </TouchableOpacity>

          {/* --- Назад --- */}
          <TouchableOpacity
            style={settingsStyles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={settingsStyles.backText}>Назад</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}