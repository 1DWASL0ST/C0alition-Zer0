import { StyleSheet } from 'react-native';

export const friendsStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 20, 0.9)', // Темный полупрозрачный фон (как оверлеи)
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
  },
  title: {
    color: '#E0E0E0', // Светло-серый вместо золотого
    fontSize: 24,
    fontFamily: 'GOST_A',
    marginBottom: 20,
    textTransform: 'uppercase',
  },
  friendCard: {
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 4, // Чуть менее скругленные углы, как в военной тематике
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#555',
  },
  friendName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'GOST_A',
  },
  friendEmail: {
    color: '#AAAAAA',
    fontSize: 14,
    fontFamily: 'GOST_A_Itallic', // Используем италик для почты
    marginTop: 4,
  },
  empty: {
    color: '#AAAAAA',
    fontFamily: 'GOST_A_Itallic',
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
  }
});