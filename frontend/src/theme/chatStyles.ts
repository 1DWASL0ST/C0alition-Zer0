import { StyleSheet } from 'react-native';

export const chatStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#222',
    borderBottomWidth: 1,
    borderColor: '#333',
  },
  headerText: {
    color: '#E0E0E0',
    fontSize: 20,
    fontFamily: 'GOST_A',
  },
  statusText: {
    fontSize: 14,
    fontFamily: 'GOST_A_Itallic',
  },
  listContent: {
    padding: 15,
    flexGrow: 1,
  },
  messageRow: {
    marginBottom: 12,
    maxWidth: '80%',
  },
  myMessageRow: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  theirMessageRow: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  messageBubble: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#333',
  },
  myMessageBubble: {
    backgroundColor: '#4A4A4A', // Чуть светлее для своих сообщений
    borderBottomRightRadius: 0,
  },
  theirMessageBubble: {
    backgroundColor: '#2A2A2A',
    borderBottomLeftRadius: 0,
  },
  messageText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'GOST_A',
  },
  timeText: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'GOST_A_Itallic',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputRow: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#222',
    borderTopWidth: 1,
    borderColor: '#333',
  },
  input: {
    flex: 1,
    backgroundColor: '#333',
    color: '#fff',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontFamily: 'GOST_A',
    fontSize: 16,
  },
  sendBtn: {
    marginLeft: 10,
    backgroundColor: '#555',
    borderRadius: 20,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendText: {
    color: '#fff',
    fontSize: 20,
    fontFamily: 'GOST_A',
  },
  emptyText: {
    color: '#666',
    textAlign: 'center',
    marginTop: 50,
    fontFamily: 'GOST_A_Itallic',
    fontSize: 16,
  },
});