import { StyleSheet, Dimensions } from 'react-native';
const { width } = Dimensions.get('window');

export const settingsStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  panel: {
    width: width * 0.6,
    backgroundColor: 'rgba(180, 180, 180, 0.9)',
    padding: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#555',
  },
  title: {
    fontSize: 22,
    color: '#333',
    fontFamily: 'GOST_A_Itallic',
    textAlign: 'center',
    marginBottom: 20,
  },
  settingRow: {
    marginBottom: 20,
    width: '100%',
  },
  label: {
    fontSize: 16,
    color: '#333',
    fontFamily: 'GOST_A_Itallic',
    marginBottom: 8,
  },
  // Ряд с кнопками "−", шкалой и "+"
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  volumeBtn: {
    backgroundColor: '#555',
    width: 40,
    height: 40,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  volumeBtnText: {
    color: '#fff',
    fontSize: 22,
    fontFamily: 'GOST_A',
  },
  // Шкала из 10 сегментов
  volumeBar: {
    flex: 1,
    flexDirection: 'row',
    marginHorizontal: 10,
    height: 20,
  },
  volumeSegment: {
    flex: 1,
    marginHorizontal: 1,
    backgroundColor: '#aaa',
    borderRadius: 2,
  },
  volumeSegmentActive: {
    backgroundColor: '#fff', // Золотой, как в меню
  },
  // Кнопка языка
  langButton: {
    backgroundColor: '#555',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 2,
  },
  langButtonDisabled: {
    backgroundColor: '#888',
    opacity: 0.7,
  },
  langButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'GOST_A',
  },
  backButton: {
    marginTop: 10,
    backgroundColor: '#555',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 2,
  },
  backText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'GOST_A_Itallic',
  },
});