import React, {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { friendsStyles as styles } from '../theme/friendsStyles';

const API_URL = 'http://10.0.2.2:8080';
const WS_URL = 'ws://10.0.2.2:8080';

type Tab = 'friends' | 'incoming' | 'outgoing';

type Friend = {
  id: number;
  username: string;
  email: string;
};

type FriendRequest = {
  requestId: number;
  user: Friend;
  createdAt: string;
};

type RequestsResponse = {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
};

type Props = {
  navigation: any;
};

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Произошла неизвестная ошибка';
}

async function getAuthToken(): Promise<string> {
  const token = await AsyncStorage.getItem('jwt_token');

  if (!token) {
    throw new Error('Необходимо войти в аккаунт');
  }

  return token;
}

async function checkResponse(
  response: Response,
  fallback: string,
): Promise<void> {
  if (response.ok) {
    return;
  }

  if (response.status === 401) {
    throw new Error(
      'Сессия истекла. Войдите в аккаунт повторно.',
    );
  }

  const text = await response.text();

  throw new Error(
    text.trim() || `${fallback} (HTTP ${response.status})`,
  );
}

export default function FriendsScreen({
  navigation,
}: Props) {
  const [tab, setTab] = useState<Tab>('friends');

  const [friends, setFriends] = useState<Friend[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [processingRequestId, setProcessingRequestId] =
    useState<number | null>(null);

  const [wsConnected, setWsConnected] = useState(false);

  const focusedRef = useRef(false);
  const loadVersionRef = useRef(0);
  const processingRef = useRef(false);

  const loadAll = useCallback(async (): Promise<void> => {
    const version = ++loadVersionRef.current;

    try {
      const token = await getAuthToken();

      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      };

      const [friendsResponse, requestsResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/friends`, {
            headers,
          }),
          fetch(`${API_URL}/api/friends/requests`, {
            headers,
          }),
        ]);

      await checkResponse(
        friendsResponse,
        'Не удалось загрузить друзей',
      );

      await checkResponse(
        requestsResponse,
        'Не удалось загрузить заявки',
      );

      const friendsData: Friend[] =
        await friendsResponse.json();

      const requestsData: RequestsResponse =
        await requestsResponse.json();

      if (
        !Array.isArray(friendsData) ||
        !Array.isArray(requestsData?.incoming) ||
        !Array.isArray(requestsData?.outgoing)
      ) {
        throw new Error(
          'Сервер вернул неожиданный формат данных',
        );
      }

      if (
        !focusedRef.current ||
        version !== loadVersionRef.current
      ) {
        return;
      }

      setFriends(friendsData);
      setIncoming(requestsData.incoming);
      setOutgoing(requestsData.outgoing);
      setError(null);
    } catch (e) {
      if (
        focusedRef.current &&
        version === loadVersionRef.current
      ) {
        setError(errorMessage(e));
      }
    } finally {
      if (
        focusedRef.current &&
        version === loadVersionRef.current
      ) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;

      let active = true;
      let socket: WebSocket | null = null;

      let reconnectTimer:
        ReturnType<typeof setTimeout> | null = null;

      const connect = async (): Promise<void> => {
        try {
          const token = await getAuthToken();

          if (!active) {
            return;
          }

          const ws = new WebSocket(
            `${WS_URL}/ws/friends?token=${encodeURIComponent(token)}`,
          );

          socket = ws;

          ws.onopen = () => {
            if (!active || socket !== ws) {
              return;
            }

            setWsConnected(true);

            // Восстанавливаем актуальное состояние после
            // возможной потери событий во время отключения.
            void loadAll();
          };

          ws.onmessage = event => {
            if (!active || socket !== ws) {
              return;
            }

            try {
              const data = JSON.parse(String(event.data));

              if (data.type === 'friendship') {
                void loadAll();
              }
            } catch (e) {
              console.warn(
                'Некорректное событие дружбы:',
                e,
              );
            }
          };

          ws.onerror = () => {
            if (active && socket === ws) {
              setWsConnected(false);
            }
          };

          ws.onclose = event => {
            if (!active || socket !== ws) {
              return;
            }

            setWsConnected(false);

            if (event.code === 1008) {
              setError(
                'WebSocket отклонил авторизацию. ' +
                  'Проверьте сессию или войдите повторно.',
              );
              return;
            }

            reconnectTimer = setTimeout(() => {
              reconnectTimer = null;
              void connect();
            }, 2000);
          };
        } catch (e) {
          if (active) {
            setWsConnected(false);
            setError(errorMessage(e));
          }
        }
      };

      void loadAll();
      void connect();

      return () => {
        active = false;
        focusedRef.current = false;

        // Не позволяем старым HTTP-ответам менять экран.
        loadVersionRef.current += 1;

        if (reconnectTimer !== null) {
          clearTimeout(reconnectTimer);
        }

        if (socket) {
          socket.onopen = null;
          socket.onmessage = null;
          socket.onerror = null;
          socket.onclose = null;
          socket.close();
        }
      };
    }, [loadAll]),
  );

  const refresh = useCallback(() => {
    setRefreshing(true);
    void loadAll();
  }, [loadAll]);

  const respond = async (
    requestId: number,
    accept: boolean,
  ): Promise<void> => {
    if (processingRef.current) {
      return;
    }

    processingRef.current = true;
    setProcessingRequestId(requestId);

    try {
      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/friends/respond`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            requestId,
            accept,
          }),
        },
      );

      await checkResponse(
        response,
        'Не удалось обработать заявку',
      );

      if (focusedRef.current) {
        // Не ждём Redis-события: сразу обновляем
        // состояние после успешного HTTP-ответа.
        await loadAll();

        if (accept && focusedRef.current) {
          setTab('friends');
        }
      }
    } catch (e) {
      if (focusedRef.current) {
        Alert.alert('Ошибка', errorMessage(e));
      }
    } finally {
      processingRef.current = false;

      if (focusedRef.current) {
        setProcessingRequestId(null);
      }
    }
  };

  const formatDate = (value: string): string => {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString('ru-RU');
  };

  const renderFriends = () => (
    <FlatList<Friend>
      style={styles.list}
      contentContainerStyle={styles.listContent}
      data={friends}
      keyExtractor={item => String(item.id)}
      refreshing={refreshing}
      onRefresh={refresh}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.friendCard}
          activeOpacity={0.75}
          onPress={() =>
            navigation.navigate('Chat', {
              friendId: item.id,
              friendName: item.username,
            })
          }
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.username.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.friendInfo}>
            <Text style={styles.friendName}>
              {item.username}
            </Text>

            <Text style={styles.friendEmail}>
              {item.email}
            </Text>

            <Text style={styles.friendHint}>
              Открыть переписку
            </Text>
          </View>

          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      )}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>
            Пока нет друзей
          </Text>

          <Text style={styles.empty}>
            Найдите пользователя и отправьте заявку.
            После принятия он появится здесь.
          </Text>
        </View>
      }
    />
  );

  const renderRequests = (
    list: FriendRequest[],
    isIncoming: boolean,
  ) => (
    <FlatList<FriendRequest>
      style={styles.list}
      contentContainerStyle={styles.listContent}
      data={list}
      keyExtractor={item => String(item.requestId)}
      refreshing={refreshing}
      onRefresh={refresh}
      extraData={processingRequestId}
      renderItem={({ item }) => {
        const processing =
          processingRequestId === item.requestId;

        const disabled = processingRequestId !== null;

        return (
          <View style={styles.requestCard}>
            <View style={styles.requestTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item.user.username
                    .charAt(0)
                    .toUpperCase()}
                </Text>
              </View>

              <View style={styles.requestInfo}>
                <Text style={styles.friendName}>
                  {item.user.username}
                </Text>

                <Text style={styles.friendEmail}>
                  {item.user.email}
                </Text>

                <Text style={styles.requestDate}>
                  {formatDate(item.createdAt)}
                </Text>
              </View>
            </View>

            {isIncoming ? (
              <View style={styles.requestActions}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.acceptButton,
                    disabled && styles.disabledButton,
                  ]}
                  disabled={disabled}
                  onPress={() =>
                    void respond(item.requestId, true)
                  }
                >
                  {processing ? (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                    />
                  ) : (
                    <Text style={styles.actionText}>
                      Принять
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.declineButton,
                    disabled && styles.disabledButton,
                  ]}
                  disabled={disabled}
                  onPress={() =>
                    void respond(item.requestId, false)
                  }
                >
                  <Text style={styles.actionText}>
                    Отклонить
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingText}>
                  Ожидает ответа
                </Text>
              </View>
            )}
          </View>
        );
      }}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>
            {isIncoming
              ? 'Нет входящих заявок'
              : 'Нет исходящих заявок'}
          </Text>

          <Text style={styles.empty}>
            {isIncoming
              ? 'Новые заявки в друзья появятся здесь.'
              : 'Отправленные заявки будут отображаться здесь до ответа.'}
          </Text>
        </View>
      }
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>← Назад</Text>
        </TouchableOpacity>

        <View style={styles.connection}>
          <View
            style={[
              styles.connectionDot,
              wsConnected
                ? styles.connectionDotOnline
                : styles.connectionDotOffline,
            ]}
          />

          <Text style={styles.connectionText}>
            {wsConnected
              ? 'Обновление онлайн'
              : 'Онлайн-обновление отключено'}
          </Text>
        </View>
      </View>

      <Text style={styles.title}>Друзья</Text>

      <Text style={styles.subtitle}>
        Общение, новые знакомства и ваши заявки
      </Text>

      <TouchableOpacity
        style={styles.searchButton}
        activeOpacity={0.75}
        onPress={() =>
          navigation.navigate('SearchFriends')
        }
      >
        <Text style={styles.searchButtonText}>
          + Найти друзей
        </Text>
      </TouchableOpacity>

      <View style={styles.tabsRow}>
        {(
          [
            ['friends', 'Друзья', friends.length],
            ['incoming', 'Входящие', incoming.length],
            ['outgoing', 'Исходящие', outgoing.length],
          ] as const
        ).map(([key, label, count]) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.tabButton,
              tab === key && styles.tabButtonActive,
            ]}
            onPress={() => setTab(key)}
          >
            <Text
              style={[
                styles.tabText,
                tab === key && styles.tabTextActive,
              ]}
            >
              {label}
            </Text>

            <Text
              style={[
                styles.tabCount,
                tab === key && styles.tabTextActive,
              ]}
            >
              {count}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error !== null && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {error}
          </Text>

          <TouchableOpacity
            onPress={refresh}
            disabled={refreshing}
          >
            <Text style={styles.retryText}>
              {refreshing
                ? 'Обновление…'
                : 'Повторить'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color="#E0E0E0"
          />

          <Text style={styles.loadingText}>
            Загрузка…
          </Text>
        </View>
      ) : (
        <>
          {tab === 'friends' && renderFriends()}

          {tab === 'incoming' &&
            renderRequests(incoming, true)}

          {tab === 'outgoing' &&
            renderRequests(outgoing, false)}
        </>
      )}
    </View>
  );
}