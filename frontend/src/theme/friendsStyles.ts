import { StyleSheet } from 'react-native';

export const friendsStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  backText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'monospace',
    marginRight: 20,
    marginTop: 15,
  },
  container: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 20, 0.9)',
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
  },
  title: {
    color: '#E0E0E0',
    fontSize: 24,
    fontFamily: 'GOST_A',
    marginTop: 15,
    marginBottom: 20,
    textTransform: 'uppercase',
  },
  friendCard: {
    backgroundColor: '#333',
    padding: 15,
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