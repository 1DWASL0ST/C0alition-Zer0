import {StyleSheet, ViewStyle} from 'react-native';
import {colors as c} from './deckTheme';
type Insets={top:number;bottom:number;left:number;right:number};
export const editorInsets=(i:Insets):ViewStyle=>({paddingTop:i.top+6,paddingBottom:i.bottom+6,paddingLeft:i.left+8,paddingRight:i.right+8});
export const deckEditorStyles=StyleSheet.create({
 activeName:{color:c.gold,marginVertical:6},gold:{color:c.gold},deckList:{flex:1,marginTop:8},emptyHint:{marginTop:12},intro:{margin:12,textAlign:'center'},danger:{color:c.danger},emptyResults:{padding:16},includedCard:{borderColor:c.gold},cardName:{height:32,textAlign:'center',color:c.text},validation:{paddingVertical:4,color:c.muted},validationError:{color:c.danger},

 root:{flex:1,backgroundColor:c.bg},header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingBottom:8,gap:8},
 body:{flex:1,flexDirection:'row',gap:12},sidebar:{width:202,backgroundColor:c.panel,padding:10,borderWidth:1,borderColor:'#48503d'},
 main:{flex:1,backgroundColor:c.panel,padding:8,borderWidth:1,borderColor:'#48503d'},deckItem:{borderWidth:1,borderColor:'#48503d',padding:9,marginBottom:7},chosen:{borderColor:c.gold,backgroundColor:'#363b29'},
 center:{flex:1,justifyContent:'center',alignItems:'center'},nameRow:{flexDirection:'row',alignItems:'center',gap:10},nameInput:{flex:1,fontFamily:'GOST_A',fontSize:23,color:c.text,borderBottomWidth:1,borderColor:c.gold,paddingVertical:3},
 stats:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:5,flexWrap:'wrap'},filters:{flexDirection:'row',alignItems:'center',gap:4,flexWrap:'wrap',paddingBottom:6},pill:{paddingHorizontal:7,paddingVertical:5,borderWidth:1,borderColor:'#48503d'},search:{minWidth:85,flex:1,fontFamily:'GOST_A',fontSize:14,color:c.text,paddingVertical:3,borderBottomWidth:1,borderColor:'#48503d'},
 catalog:{paddingBottom:8},cardTile:{width:122,padding:7,margin:3,borderWidth:1,borderColor:'#48503d',alignItems:'center',backgroundColor:'#171b16'},
 counter:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',alignSelf:'stretch',marginTop:5},counterButton:{width:30,height:30,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:c.gold},
 actions:{flexDirection:'row',flexWrap:'wrap',gap:6,alignItems:'center',paddingTop:4},error:{color:c.danger,padding:6},warning:{padding:5,backgroundColor:'#3a2b22'},
});
