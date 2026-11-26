import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { friendsStyles as styles } from '../theme/friendsStyles'; // <-- Импорт стилей

export default function FriendsScreen() {
  const [friends, setFriends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFriends = async () => {
      try {
        const token = await AsyncStorage.getItem('jwt_token');
        const response = await fetch('http://10.0.2.2:8080/api/friends', {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Ошибка загрузки');

        const data = await response.json();
        setFriends(data);
      } catch (e) {
        console.log('Ошибка:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchFriends();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E0E0E0" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Мои Друзья</Text>
      <FlatList
        data={friends}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.friendCard}>
            <Text style={styles.friendName}>{item.username}</Text>
            <Text style={styles.friendEmail}>{item.email}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Пока нет друзей</Text>}
      />
    </View>
  );
}