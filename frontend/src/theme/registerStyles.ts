import { StyleSheet } from 'react-native';

export const registerStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  panel: {
    width: '60%',
    backgroundColor: 'rgba(180, 180, 180, 0.85)',
    padding: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#555',
  },
  panelTitle: {
    fontSize: 22,
    color: '#333',
    fontFamily: 'GOST_A',
    textAlign: 'center',
    marginBottom: 15,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
    fontFamily: 'GOST_A',
  },
  input: {
    backgroundColor: '#555',
    color: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 2,
    fontFamily: 'GOST_A_Itallic',
  },
  button: {
    marginTop: 15,
    backgroundColor: '#555',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 2,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'GOST_A',
  },
  linkButton: {
    marginTop: 10,
    alignItems: 'center',
  },
  linkText: {
    color: '#000',
    fontSize: 14,
    fontFamily: 'GOST_A',
    textDecorationLine: 'underline',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 10,
  },
  backText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'GOST_A',
  },
});