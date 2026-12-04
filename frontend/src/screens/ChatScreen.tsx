import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { chatStyles as styles } from '../theme/chatStyles';

// Тип сообщения с бэкенда
type ChatMessage = {
  id: number;
  senderId: number;
  receiverId: number | null;
  text: string;
  createdAt: string;
};

export default function ChatScreen({ route, navigation }: any) {
  // Получаем данные друга из навигации (передаются из FriendsScreen)
  const { friendId, friendName } = route.params;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [myUserId, setMyUserId] = useState<number | null>(null);

  const ws = useRef<WebSocket | null>(null);
  const flatListRef = useRef<FlatList>(null);

useEffect(() => {
  let socket: WebSocket;

  const connect = async () => {
    const token = await AsyncStorage.getItem('jwt_token');

    if (!token) {
      navigation.replace('Login');
      return;
    }

    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );

      const payload = JSON.parse(jsonPayload);
      console.log('Данные из токена:', payload); // Посмотрим, что там

      // В Ktor вы зашивали ID в claim "userId"
      if (payload.userId) {
        setMyUserId(Number(payload.userId));
      }
    } catch (error) {
      console.log('Ошибка чтения токена:', error);
    }

      // Подключаемся к WebSocket ЛС
      socket = new WebSocket(`ws://10.0.2.2:8080/chat?token=${token}&friendId=${friendId}`);

      socket.onopen = () => {
        setIsConnected(true);
      };

      socket.onmessage = (event) => {
        try {
          const msg: ChatMessage = JSON.parse(event.data);
          setMessages((prev) => [...prev, msg]);
        } catch (e) {
          console.log('Ошибка парсинга сообщения:', e);
        }
      };

      socket.onclose = () => setIsConnected(false);
      socket.onerror = (e) => console.log('WebSocket error:', e);

      ws.current = socket;
    };

    connect();

    return () => {
      if (ws.current) ws.current.close();
    };
  }, [friendId]);

  const sendMessage = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN && input.trim()) {
      const payload = JSON.stringify({
        text: input.trim(),
      });
      ws.current.send(payload);
      setInput('');
    }
  };

  // Форматирование времени из ISO строки
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Шапка чата */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ color: '#fff', fontSize: 24, fontFamily: 'GOST_A' }}>←</Text>
        </TouchableOpacity>

        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerText}>{friendName}</Text>
        </View>

        {/* Пустое место для симметрии */}
        <View style={{ width: 24 }} />
      </View>

      {/* Лента сообщений */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item, index) => item.id ? item.id.toString() : index.toString()}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => {
          const isMyMessage = item.senderId === myUserId;
          return (
            <View style={[styles.messageRow, isMyMessage ? styles.myMessageRow : styles.theirMessageRow]}>
              <View style={[styles.messageBubble, isMyMessage ? styles.myMessageBubble : styles.theirMessageBubble]}>
                <Text style={styles.messageText}>{item.text}</Text>
                <Text style={styles.timeText}>{formatTime(item.createdAt)}</Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Начните диалог первым...</Text>
        }
      />

      {/* Поле ввода */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Сообщение..."
          placeholderTextColor="#888"
          editable={isConnected}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!isConnected || !input.trim()) && { opacity: 0.5 }]}
          onPress={sendMessage}
          disabled={!isConnected || !input.trim()}
        >
          <Text style={styles.sendText}>→</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}