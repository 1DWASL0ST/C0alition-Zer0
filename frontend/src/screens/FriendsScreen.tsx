import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { friendsStyles as styles } from '../theme/friendsStyles';

export default function FriendsScreen({ navigation }) {
   const [tab, setTab] = useState<'friends' | 'incoming' | 'outgoing'>('friends');
    const [friends, setFriends] = useState<any[]>([]);
    const [incoming, setIncoming] = useState<any[]>([]);
    const [outgoing, setOutgoing] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const loadAll = async () => {
      try {
        const token = await AsyncStorage.getItem('jwt_token');
        const headers = { Authorization: `Bearer ${token}` };

        const [friendsRes, requestsRes] = await Promise.all([
          fetch('http://10.0.2.2:8080/api/friends', { headers }),
          fetch('http://10.0.2.2:8080/api/friends/requests', { headers }),
        ]);

        if (friendsRes.ok) setFriends(await friendsRes.json());
        if (requestsRes.ok) {
          const data = await requestsRes.json();
          setIncoming(data.incoming || []);
          setOutgoing(data.outgoing || []);
        }
      } catch (e) {
        console.log('Ошибка загрузки:', e);
      } finally {
        setLoading(false);
      }
    };

    useFocusEffect(useCallback(() => { loadAll(); }, []));

    const respond = async (requestId: number, accept: boolean) => {
      try {
        const token = await AsyncStorage.getItem('jwt_token');
        const res = await fetch('http://10.0.2.2:8080/api/friends/respond', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ requestId, accept }),
        });
        if (!res.ok) throw new Error(await res.text());
        loadAll();
      } catch (e: any) {
        Alert.alert('Ошибка', e.message || 'Не удалось обработать запрос');
      }
    };

    if (loading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#E0E0E0" />
        </View>
      );
    }

    const renderFriends = () => (
      <FlatList
        data={friends}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.friendCard}
            onPress={() => navigation.navigate('Chat', { friendId: item.id, friendName: item.username })}
          >
            <Text style={styles.friendName}>{item.username}</Text>
            <Text style={styles.friendEmail}>{item.email}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Пока нет друзей</Text>}
      />
    );

    const renderRequests = (list: any[], isIncoming: boolean) => (
      <FlatList
        data={list}
        keyExtractor={(item) => item.requestId.toString()}
        renderItem={({ item }) => (
          <View style={styles.requestRow}>
            <View style={styles.requestInfo}>
              <Text style={styles.friendName}>{item.user.username}</Text>
              <Text style={styles.friendEmail}>{item.user.email}</Text>
            </View>
            {isIncoming ? (
              <View style={styles.requestActions}>
                <TouchableOpacity style={styles.actionButton} onPress={() => respond(item.requestId, true)}>
                  <Text style={styles.actionText}>Принять</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={() => respond(item.requestId, false)}>
                  <Text style={styles.actionText}>Отклонить</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.actionText}>Ожидает ответа</Text>
            )}
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>{isIncoming ? 'Нет входящих запросов' : 'Нет исходящих запросов'}</Text>
        }
      />
    );

    return (
      <View style={styles.container}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Назад</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Друзья</Text>

        <TouchableOpacity style={styles.searchButton} onPress={() => navigation.navigate('SearchFriends')}>
          <Text style={styles.searchButtonText}>+ Найти друзей</Text>
        </TouchableOpacity>

        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabButton, tab === 'friends' && styles.tabButtonActive]}
            onPress={() => setTab('friends')}
          >
            <Text style={styles.tabText}>Друзья ({friends.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, tab === 'incoming' && styles.tabButtonActive]}
            onPress={() => setTab('incoming')}
          >
            <Text style={styles.tabText}>Входящие ({incoming.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, tab === 'outgoing' && styles.tabButtonActive]}
            onPress={() => setTab('outgoing')}
          >
            <Text style={styles.tabText}>Исходящие ({outgoing.length})</Text>
          </TouchableOpacity>
        </View>

        {tab === 'friends' && renderFriends()}
        {tab === 'incoming' && renderRequests(incoming, true)}
        {tab === 'outgoing' && renderRequests(outgoing, false)}
      </View>
    );
}