import {StyleSheet} from 'react-native';
export const colors = {bg:'#141714', panel:'#20251f', raised:'#2d342a', gold:'#d4af37', text:'#eee9d8', muted:'#a6ae99', danger:'#ef9b83'};
export const deckTheme = StyleSheet.create({
 text:{fontFamily:'GOST_A',color:colors.text,fontSize:16},
 small:{fontFamily:'GOST_A',color:colors.muted,fontSize:13},
 title:{fontFamily:'GOST_A',color:colors.gold,fontSize:27},
 button:{borderWidth:1,borderColor:colors.gold,paddingHorizontal:12,paddingVertical:7,backgroundColor:colors.raised,alignItems:'center',justifyContent:'center'},
 buttonText:{fontFamily:'GOST_A',color:colors.text,fontSize:16},
 disabled:{opacity:.35},
});
