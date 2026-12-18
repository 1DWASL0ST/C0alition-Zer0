import { StyleSheet } from 'react-native';

export const friendsStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#171717',
    paddingHorizontal: 16,
    paddingTop: 16,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 42,
    marginBottom: 16,
    marginTop: -5,
  },

  backButton: {
    paddingVertical: 10,
    paddingRight: 12,
  },

  backText: {
    color: '#E0E0E0',
    fontSize: 16,
    fontFamily: 'GOST_A',
  },

  connection: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    marginLeft: 8,
  },

  connectionDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },

  connectionDotOnline: {
    backgroundColor: '#83B590',
  },

  connectionDotOffline: {
    backgroundColor: '#888888',
  },

  connectionText: {
    color: '#999999',
    fontSize: 10,
    flexShrink: 1,
  },

  title: {
    color: '#F0F0F0',
    fontSize: 30,
    fontFamily: 'GOST_A',
    textTransform: 'uppercase',
    marginBottom: 6,
    marginTop: -25,
  },

  subtitle: {
    color: '#999999',
    fontSize: 14,
    fontFamily: 'GOST_A',
    marginBottom: 20,
  },

  searchButton: {
    backgroundColor: '#303030',
    borderWidth: 1,
    borderColor: '#606060',
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 5,
    marginBottom: 20,
  },

  searchButtonText: {
    color: '#FFFFFF',
    fontFamily: 'GOST_A',
    fontSize: 18,
  },

  tabsRow: {
    flexDirection: 'row',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#353535',
  },

  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },

  tabButtonActive: {
    borderBottomColor: '#DDDDDD',
  },

  tabText: {
    color: '#999999',
    fontSize: 14,
    fontFamily: 'GOST_A',
  },

  tabTextActive: {
    color: '#FFFFFF',
  },

  tabCount: {
    color: '#888888',
    fontSize: 12,
    marginTop: 4,
  },

  list: {
    flex: 1,
  },

  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },

  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#414141',
    borderRadius: 6,
    padding: 14,
    marginBottom: 10,
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#3C3C3C',
    borderWidth: 1,
    borderColor: '#606060',
    marginRight: 12,
  },

  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontFamily: 'GOST_A',
  },

  friendInfo: {
    flex: 1,
  },

  friendName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'GOST_A',
  },

  friendEmail: {
    color: '#AAAAAA',
    fontSize: 13,
    fontFamily: 'GOST_A_Itallic',
    marginTop: 4,
  },

  friendHint: {
    color: '#858585',
    fontSize: 12,
    marginTop: 8,
    fontFamily: 'GOST_A',
  },

  chevron: {
    color: '#AAAAAA',
    fontSize: 28,
    marginLeft: 10,
  },

  requestCard: {
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#414141',
    borderRadius: 6,
    padding: 14,
    marginBottom: 12,
  },

  requestTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  requestInfo: {
    flex: 1,
  },

  requestDate: {
    color: '#808080',
    fontSize: 11,
    marginTop: 7,
  },

  requestActions: {
    flexDirection: 'row',
    marginTop: 16,
  },

  actionButton: {
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },

  acceptButton: {
    backgroundColor: '#3A5140',
    borderColor: '#627B69',
    marginRight: 8,
  },

  declineButton: {
    backgroundColor: '#383030',
    borderColor: '#655151',
  },

  disabledButton: {
    opacity: 0.5,
  },

  actionText: {
    color: '#FFFFFF',
    fontFamily: 'GOST_A',
    fontSize: 16,
  },

  pendingBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#373329',
    borderWidth: 1,
    borderColor: '#62593E',
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 14,
  },

  pendingText: {
    color: '#D2C49C',
    fontSize: 13,
    fontFamily: 'GOST_A',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 48,
  },

  emptyTitle: {
    color: '#D0D0D0',
    fontSize: 20,
    fontFamily: 'GOST_A',
    textAlign: 'center',
    marginBottom: 10,
  },

  empty: {
    color: '#929292',
    fontFamily: 'GOST_A_Itallic',
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },

  errorBox: {
    backgroundColor: '#382929',
    borderWidth: 1,
    borderColor: '#755050',
    padding: 12,
    borderRadius: 5,
    marginBottom: 12,
  },

  errorText: {
    color: '#F0C2C2',
    fontSize: 13,
    lineHeight: 19,
  },

  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 10,
    textDecorationLine: 'underline',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    color: '#AAAAAA',
    marginTop: 12,
    fontSize: 15,
    fontFamily: 'GOST_A',
  },
});