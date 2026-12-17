import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, Alert, ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { searchFriendsStyles as styles } from '../theme/searchFriendsStyles';

export default function SearchFriendsScreen({ navigation }: any) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (query.trim().length < 2) {
      Alert.alert('Ошибка', 'Введите минимум 2 символа');
      return;
    }
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('jwt_token');
      const response = await fetch(
        `http://10.0.2.2:8080/api/users/search?q=${encodeURIComponent(query.trim())}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || 'Ошибка поиска');
      }
      setResults(await response.json());
    } catch (e: any) {
      Alert.alert('Ошибка', e.message || 'Не удалось выполнить поиск');
    } finally {
      setLoading(false);
    }
  };

  const sendRequest = async (addresseeId: number) => {
    try {
      const token = await AsyncStorage.getItem('jwt_token');
      const response = await fetch('http://10.0.2.2:8080/api/friends/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ addresseeId }),
      });
      const text = await response.text();
      if (!response.ok) throw new Error(text || 'Ошибка');
      Alert.alert('Готово', text);
      // Обновляем статус в локальном списке
      setResults(prev =>
        prev.map(u => u.id === addresseeId ? { ...u, relation: 'PENDING_OUT' } : u)
      );
    } catch (e: any) {
      Alert.alert('Ошибка', e.message || 'Не удалось отправить запрос');
    }
  };

  const renderAction = (item: any) => {
    switch (item.relation) {
      case 'FRIEND':
        return <Text style={styles.actionText}>Уже в друзьях</Text>;
      case 'PENDING_OUT':
        return <Text style={styles.actionText}>Запрос отправлен</Text>;
      case 'PENDING_IN':
        return (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Friends')}
          >
            <Text style={styles.actionText}>Принять</Text>
          </TouchableOpacity>
        );
      default:
        return (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => sendRequest(item.id)}
          >
            <Text style={styles.actionText}>Добавить</Text>
          </TouchableOpacity>
        );
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Назад</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Поиск друзей</Text>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Логин или email"
          placeholderTextColor="#aaa"
          autoCapitalize="none"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={search}
        />
        <TouchableOpacity style={styles.searchButton} onPress={search}>
          <Text style={styles.searchButtonText}>Найти</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#E0E0E0" />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.resultCard}>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.username}</Text>
                <Text style={styles.userEmail}>{item.email}</Text>
              </View>
              {renderAction(item)}
            </View>
          )}
          ListEmptyComponent={
            query.length >= 2
              ? <Text style={styles.empty}>Ничего не найдено</Text>
              : <Text style={styles.empty}>Введите запрос для поиска</Text>
          }
        />
      )}
    </View>
  );
}