import {StyleSheet} from 'react-native';
import {BG_WIDTH,BG_HEIGHT} from './globalStyles';
export const menuBackgroundTransform=(x:number,y:number)=>{
 'worklet';
 return {transform:[{translateX:x},{translateY:y}]};
};
export const menuScreenStyles=StyleSheet.create({
 backgroundImage:{width:BG_WIDTH,height:BG_HEIGHT},
 authRequired:{opacity:.4},
});
