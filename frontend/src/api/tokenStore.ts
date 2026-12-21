import AsyncStorage from '@react-native-async-storage/async-storage';

export const getToken = () => AsyncStorage.getItem('jwt_token');
export const clearSession = async () => {
  await Promise.all(['jwt_token','user','user_id'].map(key=>AsyncStorage.removeItem(key)));
};
export async function storeSession(token: string,user: unknown,id: string) {
  await AsyncStorage.setItem('user',JSON.stringify(user));
  await AsyncStorage.setItem('user_id',id);
  await AsyncStorage.setItem('jwt_token',token);
}
