import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://10.0.2.2:8080/api';

export type AuthResponse = {
  token: string;
  userId: string;
  username: string;
};

export const loginUser = async (username: string, password: string): Promise<AuthResponse> => {
  const response = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Неверный логин или пароль');
    }
    throw new Error('Ошибка сервера');
  }

  const data = await response.json();

  // Сохраняем токен в память телефона
  await AsyncStorage.setItem('jwt_token', data.token);
  await AsyncStorage.setItem('user', JSON.stringify(data.user));

  return data;
};

export const getToken = async () => {
  return await AsyncStorage.getItem('jwt_token');
};

// Функция для выхода
export const logoutUser = async () => {
  await AsyncStorage.removeItem('jwt_token');
  await AsyncStorage.removeItem('user_id');
};
