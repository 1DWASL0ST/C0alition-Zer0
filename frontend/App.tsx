import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {SettingsProvider} from './src/context/SettingsContext';
import MenuScreen from './src/screens/MenuScreen';
import PlayScreen from './src/screens/PlayScreen';
import DeckEditorScreen from './src/screens/DeckEditorScreen';
import LoginScreen from './src/screens/LoginScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import FriendsScreen from './src/screens/FriendsScreen';
import ChatScreen from './src/screens/ChatScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import SearchFriendsScreen from './src/screens/SearchFriendsScreen';

const Stack=createNativeStackNavigator();

export default function App() {
  return <SafeAreaProvider><SettingsProvider><NavigationContainer>
    <Stack.Navigator screenOptions={{headerShown:false,animation:'fade'}}>
      <Stack.Screen name="Menu" component={MenuScreen}/>
      <Stack.Screen name="Play" component={PlayScreen} options={{gestureEnabled:false}}/>
      <Stack.Screen name="DeckEditor" component={DeckEditorScreen} options={{gestureEnabled:false}}/>
      <Stack.Screen name="Friends" component={FriendsScreen} options={{animation:'slide_from_right'}}/>
      <Stack.Screen name="Settings" component={SettingsScreen} options={{animation:'slide_from_right'}}/>
      <Stack.Screen name="Login" component={LoginScreen} options={{animation:'slide_from_right'}}/>
      <Stack.Screen name="Register" component={RegisterScreen} options={{animation:'slide_from_right'}}/>
      <Stack.Screen name="Chat" component={ChatScreen} options={{animation:'slide_from_left'}}/>
      <Stack.Screen name="SearchFriends" component={SearchFriendsScreen} options={{animation:'slide_from_right'}}/>
    </Stack.Navigator>
  </NavigationContainer></SettingsProvider></SafeAreaProvider>;
}
