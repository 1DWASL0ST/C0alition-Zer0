import {StyleSheet, ViewStyle} from 'react-native';
type Insets={top:number;bottom:number;left:number;right:number};
export const playInsets=(i:Insets):ViewStyle=>({paddingTop:i.top+3,paddingBottom:i.bottom+3,paddingLeft:i.left+4,paddingRight:i.right+4});
export const lobbyInsets=(i:Insets):ViewStyle=>({paddingTop:i.top,paddingBottom:i.bottom});
export const slotSize=(width:number,height:number):ViewStyle=>({width,height,margin:0,padding:0});
export const boardSurfaceSize=(width:number,height:number):ViewStyle=>({width,height});
export const playStyles=StyleSheet.create({
 topBar:{height:32,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
 matchLabel:{fontFamily:'GOST_A',fontSize:16,color:'#eee9d8',flex:1,textAlign:'center'},
 battleLayout:{flex:1,minHeight:0,flexDirection:'row',gap:5},
 leftPanel:{width:90,flexGrow:0,backgroundColor:'#20291f',borderWidth:1,borderColor:'#59684c'},
 leftContent:{flexGrow:1,padding:5,justifyContent:'space-around'},
 teamPanel:{alignItems:'center',paddingVertical:4},teamLabel:{fontFamily:'GOST_A',fontSize:12,color:'#d4af37',textAlign:'center'},
 statCaption:{fontFamily:'GOST_A',fontSize:11,color:'#c9d0ba',marginTop:4},
 attackBig:{fontFamily:'GOST_A',fontSize:30,color:'#f3c08b',textAlign:'center',alignSelf:'stretch'},
 defenceBig:{fontFamily:'GOST_A',fontSize:30,color:'#c9e8a9',textAlign:'center',alignSelf:'stretch'},
 panelDivider:{height:1,backgroundColor:'#63735c',marginVertical:6},
 boardViewport:{flex:1,minWidth:0,overflow:'hidden',borderWidth:1,borderColor:'#63735c',backgroundColor:'#242d25'},
 boardScroll:{flex:1},boardVerticalContent:{flexGrow:1},boardHorizontalContent:{flexGrow:1},
 boardSurface:{justifyContent:'center',alignItems:'center',overflow:'hidden'},
 fieldDivider:{height:20,alignSelf:'stretch',justifyContent:'center',borderTopWidth:1,borderBottomWidth:1,borderColor:'#7e8969',marginVertical:3},
 fieldDividerText:{fontFamily:'GOST_A',fontSize:10,color:'#b9c1a9',textAlign:'center'},
 rightPanel:{width:114,flexGrow:0,backgroundColor:'#20291f',borderWidth:1,borderColor:'#59684c'},
 rightContent:{padding:6},scoreTitle:{fontFamily:'GOST_A',fontSize:17,color:'#d4af37',textAlign:'center'},
 scoreLine:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 scoreSide:{fontFamily:'GOST_A',fontSize:12,color:'#c9d0ba'},scoreBig:{fontFamily:'GOST_A',fontSize:30,color:'#fff0be',flex:1,textAlign:'right'},
 panelSmall:{fontFamily:'GOST_A',fontSize:11,color:'#c9d0ba',textAlign:'center'},resourceText:{fontFamily:'GOST_A',fontSize:12,color:'#e3e8d7'},
 panelButton:{borderWidth:1,borderColor:'#a4a77d',backgroundColor:'#35422e',paddingHorizontal:3,paddingVertical:6,marginTop:6,alignItems:'center'},
 panelButtonText:{fontFamily:'GOST_A',fontSize:13,color:'#f0f2e7',textAlign:'center'},
 zoomRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:8},
 zoomButton:{width:27,height:29,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#a4a77d'},
 bottomHint:{height:22,fontFamily:'GOST_A',fontSize:12,color:'#ddc69a',paddingVertical:2},

 lobbyContent:{flexGrow:1},
 slotWrapper:{margin:2},orderBadge:{position:'absolute',bottom:0,left:0,right:0,backgroundColor:'#242424'},reserveItem:{margin:5,alignItems:'center'},reserveBorder:{borderWidth:1,borderColor:'#849371'},

 root:{flex:1,backgroundColor:'#171d18'},lobby:{alignItems:'center',justifyContent:'center',padding:16},logo:{fontFamily:'GOST_A',fontSize:30,color:'#e1e4cf',fontStyle:'italic',marginBottom:16},lobbyTitle:{fontFamily:'GOST_A',fontSize:20,color:'#dfe4d0',margin:14},help:{fontFamily:'GOST_A',fontSize:10,color:'#b8bda9',textAlign:'center'},error:{color:'#ffb5a0',margin:8},button:{backgroundColor:'#3b4937',paddingVertical:10,paddingHorizontal:24,marginTop:12,borderColor:'#879374',borderWidth:1},buttonText:{color:'#f0f2e7',fontFamily:'GOST_A',fontSize:15},toolbar:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:28,paddingHorizontal:8},exit:{color:'#d3dbc1',fontFamily:'GOST_A',fontSize:12,padding:4},score:{color:'#f0f0df',fontWeight:'bold',fontFamily:'GOST_A',fontSize:15},phase:{color:'#e6cc83',fontFamily:'GOST_A',fontSize:12},info:{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:8,paddingVertical:3},infoText:{color:'#d1d6c5',fontFamily:'GOST_A',fontSize:10},field:{flex:1,justifyContent:'center',borderColor:'#63735c',borderWidth:1,backgroundColor:'#242d25',padding:2},indicator:{flexDirection:'row',justifyContent:'space-between',paddingHorizontal:8,minHeight:16,alignItems:'center'},indicatorText:{fontFamily:'GOST_A',fontSize:9,color:'#c5cfb3'},side:{flexDirection:'row',justifyContent:'center',alignItems:'center'},specialColumn:{alignItems:'center',justifyContent:'center',marginHorizontal:6},centerField:{alignItems:'center'},row:{flexDirection:'row'},rowLabel:{fontFamily:'GOST_A',fontSize:8,color:'#9aa58a',textAlign:'center'},unit:{margin:2,borderWidth:1,borderStyle:'dashed',borderColor:'#718064',backgroundColor:'#2d352b',justifyContent:'center',padding:3},unitOccupied:{borderStyle:'solid',backgroundColor:'#424a37',borderColor:'#9ba785'},selected:{borderColor:'#ffe49b',borderWidth:2,backgroundColor:'#5a5736'},target:{borderColor:'#de9984',borderWidth:2},unitName:{color:'#f1f0dd',fontFamily:'GOST_A',fontSize:9,fontWeight:'bold',textAlign:'center'},stats:{flexDirection:'row',justifyContent:'space-between',marginTop:3},atk:{fontFamily:'GOST_A',fontSize:8,color:'#f0c28f'},hp:{fontFamily:'GOST_A',fontSize:8,color:'#c4e2a5'},hpTrack:{height:3,backgroundColor:'#192017',marginTop:4},hpFill:{height:3,backgroundColor:'#9db77a'},order:{fontFamily:'GOST_A',fontSize:8,color:'#ffe3a0',textAlign:'center'},emptySlot:{fontFamily:'GOST_A',fontSize:10,color:'#89947d',textAlign:'center'},middle:{borderTopWidth:1,borderBottomWidth:1,borderColor:'#63735c',paddingVertical:3,marginVertical:3},event:{color:'#d3b690',fontFamily:'GOST_A',fontSize:10,padding:4},overlay:{flex:1,backgroundColor:'rgba(0,0,0,0.8)',alignItems:'center',justifyContent:'center',padding:16},modal:{width:'95%',maxHeight:'95%',backgroundColor:'#252e25',padding:12,borderWidth:1,borderColor:'#859374'},catalog:{flexDirection:'row',flexWrap:'wrap'},catalogCard:{width:180,padding:12,margin:5,borderWidth:1,borderColor:'#849371',backgroundColor:'#394631'},cardTitle:{color:'#f0f0df',fontFamily:'GOST_A',fontSize:13,marginBottom:8},disabled:{opacity:0.35},result:{backgroundColor:'#252e25',padding:24,alignItems:'center',borderWidth:1,borderColor:'#859374'}
});
