import {menuScreenStyles, menuBackgroundTransform} from '../theme/menuScreenStyles';
import React, {useEffect, useState, useCallback} from 'react';
import {View, Text, Image, TouchableOpacity} from 'react-native';
import Animated, {useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing} from 'react-native-reanimated';
import Orientation from 'react-native-orientation-locker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFocusEffect} from '@react-navigation/native';
import {globalStyles as styles, BG_WIDTH, BG_HEIGHT, SCREEN_WIDTH, SCREEN_HEIGHT} from '../theme/globalStyles';
import {useSettings} from '../context/SettingsContext';

const MENU_ITEMS=[
  {id:'1',title:'Играть',route:'Play',requiresAuth:true},
  {id:'2',title:'Друзья',route:'Friends',requiresAuth:true},
  {id:'3',title:'Редактор Колод',route:'DeckEditor',requiresAuth:true},
  {id:'4',title:'Настройки',route:'Settings',requiresAuth:false},
];
export default function MenuScreen({navigation}:any) {
  const translateX=useSharedValue(0);
  const translateY=useSharedValue(0);
  const {menuMusic}=useSettings();
  const [isAuthenticated,setIsAuthenticated]=useState(false);
  useFocusEffect(useCallback(()=>{
    let active=true;
    Orientation.lockToLandscapeLeft();
    AsyncStorage.getItem('jwt_token').then(token=>{if(active)setIsAuthenticated(!!token);}).catch(()=>{if(active)setIsAuthenticated(false);});
    return()=>{active=false;};
  },[]));
  useEffect(()=>{
    Orientation.lockToLandscapeLeft();
    if(menuMusic.current&&!menuMusic.current.isPlaying())menuMusic.current.play();
    return()=>{Orientation.lockToLandscapeLeft();};
  },[menuMusic]);
  useEffect(()=>{
    translateX.value=withRepeat(withTiming(-(BG_WIDTH-SCREEN_WIDTH),{duration:25000,easing:Easing.inOut(Easing.quad)}),-1,true);
    translateY.value=withRepeat(withTiming(-(BG_HEIGHT-SCREEN_HEIGHT),{duration:18000,easing:Easing.inOut(Easing.quad)}),-1,true);
  },[]);
  const animatedBackgroundStyle=useAnimatedStyle(()=>menuBackgroundTransform(translateX.value,translateY.value));
  return <View style={styles.container}>
    <Animated.View style={[styles.background,animatedBackgroundStyle]}>
      <Image source={require('../../sprites/backgrounds/background.png')} style={menuScreenStyles.backgroundImage} resizeMode="cover"/>
    </Animated.View>
    <Text style={styles.title}>Coalition Zero</Text>
    <View style={styles.menuContainer}>
      {MENU_ITEMS.map(item=>{
        const needsLogin=item.requiresAuth&&!isAuthenticated;
        return <TouchableOpacity key={item.id} style={[styles.menuButton,needsLogin&&menuScreenStyles.authRequired]} onPress={()=>navigation.navigate(needsLogin?'Login':item.route)} activeOpacity={.8}>
          <Text style={styles.menuText}>{item.title}</Text>
        </TouchableOpacity>;
      })}
    </View>
    {!isAuthenticated&&<TouchableOpacity style={styles.loginButton} onPress={()=>navigation.navigate('Login')} activeOpacity={.7}>
      <Image source={require('../../sprites/buttons/loginButton.png')} style={styles.loginIcon} resizeMode="contain"/>
    </TouchableOpacity>}
  </View>;
}
