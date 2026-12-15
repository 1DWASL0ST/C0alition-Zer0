import React, { useEffect, useRef,useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import Sound from 'react-native-sound';
import { globalStyles as styles, BG_WIDTH, BG_HEIGHT, SCREEN_WIDTH, SCREEN_HEIGHT } from '../theme/globalStyles';
import { loginStyles } from '../theme/loginStyles';
import { loginUser } from '../api/client';

interface LoginScreenProps {
  navigation: any;
}

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const clickSound = useRef<Sound | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    translateX.value = withRepeat(
      withTiming(-(BG_WIDTH - SCREEN_WIDTH), { duration: 25000, easing: Easing.inOut(Easing.quad) }),
      -1, true
    );
    translateY.value = withRepeat(
      withTiming(-(BG_HEIGHT - SCREEN_HEIGHT), { duration: 18000, easing: Easing.inOut(Easing.quad) }),
      -1, true
    );

    clickSound.current = new Sound('click', Sound.MAIN_BUNDLE, (error) => {
      if (error) console.log('Ошибка звука клика', error);
    });

    return () => {
      clickSound.current?.release();
    };
  }, []);

  const animatedBackgroundStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  const handleLogin = async () => {
    clickSound.current?.play();

    if (!username || !password) {
      Alert.alert('Ошибка', 'Заполните логин и пароль');
      return;
    }

    setIsLoading(true);

    try {
      const user = await loginUser(username, password);
      console.log('Успешный вход:', user);

      navigation.replace('Menu');

    } catch (error: any) {
      Alert.alert('Ошибка входа', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Анимированный фон */}
      <Animated.View style={[styles.background, animatedBackgroundStyle]}>
        <Image
          source={require('../../sprites/backgrounds/background.png')}
          style={{ width: BG_WIDTH, height: BG_HEIGHT }}
          resizeMode="cover"
        />
      </Animated.View>

      {/* 2. Заголовок */}
      <Text style={styles.title}>Coalition Zero</Text>

      {/* 3. Панель логина */}
      <View style={loginStyles.overlay}>
        <View style={loginStyles.panel}>
          <Text style={loginStyles.panelTitle}>Вход</Text>

          <View style={loginStyles.inputGroup}>
            <Text style={loginStyles.label}>Логин</Text>
            <TextInput
              style={loginStyles.input}
              placeholder="Username"
              placeholderTextColor="#aaa"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
              editable={!isLoading}
            />
          </View>

          <View style={loginStyles.inputGroup}>
            <Text style={loginStyles.label}>Пароль</Text>
            <TextInput
              style={loginStyles.input}
              placeholder="Password"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              editable={!isLoading}

            />
          </View>

          {/* Кнопка Войти */}
          <TouchableOpacity
            style={[loginStyles.button, isLoading && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={isLoading} // Блокируем кнопку, пока идет запрос
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" /> // Крутилка
            ) : (
              <Text style={loginStyles.buttonText}>Войти</Text>
            )}
          </TouchableOpacity>

          {/* Кнопка Регистрации */}
           <TouchableOpacity
                      style={[loginStyles.button, isLoading && { opacity: 0.7 }]}
                      onPress={() => navigation.navigate('Register')}
                      disabled={isLoading} // Блокируем кнопку, пока идет запрос
                    >
                      {isLoading ? (
                        <ActivityIndicator color="#fff" /> // Крутилка
                      ) : (
                        <Text style={loginStyles.buttonText}>Регистрация</Text>
                      )}
                    </TouchableOpacity>
        </View>
      </View>

      {/* Кнопка "Назад" */}
      <TouchableOpacity
        style={loginStyles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={loginStyles.backText}>← Назад</Text>
      </TouchableOpacity>
    </View>
  );
}