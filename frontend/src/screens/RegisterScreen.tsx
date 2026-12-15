import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  Image, Alert, ActivityIndicator
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing
} from 'react-native-reanimated';
import Sound from 'react-native-sound';
import { globalStyles as styles, BG_WIDTH, BG_HEIGHT, SCREEN_WIDTH, SCREEN_HEIGHT } from '../theme/globalStyles';
import { registerStyles as localStyles } from '../theme/registerStyles';

interface RegisterScreenProps {
  navigation: any;
}

export default function RegisterScreen({ navigation }: RegisterScreenProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const clickSound = useRef<Sound | null>(null);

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

    return () => clickSound.current?.release();
  }, []);

  const animatedBackgroundStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  const handleRegister = async () => {
    clickSound.current?.play();

    if (!username || !email || !password) {
      Alert.alert('Ошибка', 'Заполните все поля');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://10.0.2.2:8080/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || 'Ошибка регистрации');
      }

      Alert.alert('Успех', 'Аккаунт создан, теперь войдите', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert('Ошибка', e.message || 'Не удалось зарегистрироваться');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.background, animatedBackgroundStyle]}>
        <Image
          source={require('../../sprites/backgrounds/background.png')}
          style={{ width: BG_WIDTH, height: BG_HEIGHT }}
          resizeMode="cover"
        />
      </Animated.View>

      <Text style={styles.title}>Coalition Zero</Text>

      <View style={localStyles.overlay}>
        <View style={localStyles.panel}>
          <Text style={localStyles.panelTitle}>Регистрация</Text>

          <View style={localStyles.inputGroup}>
            <Text style={localStyles.label}>Логин</Text>
            <TextInput
              style={localStyles.input}
              placeholder="Введите логин"
              placeholderTextColor="#aaa"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
          </View>

          <View style={localStyles.inputGroup}>
            <Text style={localStyles.label}>Email</Text>
            <TextInput
              style={localStyles.input}
              placeholder="you@example.com"
              placeholderTextColor="#aaa"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={localStyles.inputGroup}>
            <Text style={localStyles.label}>Пароль</Text>
            <TextInput
              style={localStyles.input}
              placeholder="********"
              placeholderTextColor="#aaa"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <TouchableOpacity
            style={localStyles.button}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={localStyles.buttonText}>Зарегистрироваться</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity
            style={localStyles.linkButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={localStyles.linkText}>Уже есть аккаунт? Войти</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={localStyles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={localStyles.backText}>← Назад</Text>
      </TouchableOpacity>
    </View>
  );
}