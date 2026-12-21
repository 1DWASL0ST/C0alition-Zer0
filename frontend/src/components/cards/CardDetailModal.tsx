import React from 'react';
import {Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View} from 'react-native';
import {GameCardSpec} from '../../game/gameTypes';
import GameCardView from './GameCardView';
import {factionLabel, frames, tagsFor, typeLabel} from './cardSprites';

type Props={card:GameCardSpec|null; currentHp?:number; onClose:()=>void};
export default function CardDetailModal({card,currentHp,onClose}:Props) {
  const window=useWindowDimensions();
  if(!card) return null;
  const width=Math.min(window.width-28,(window.height-28)*3280/2196);
  const height=width*2196/3280;
  if(card.role!=='UNIT') return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={s.overlay}><View style={{width:Math.min(window.width-28,520),maxHeight:window.height-28,backgroundColor:'#111',padding:12}}>
      <ScrollView>
        <GameCardView card={card} currentHp={currentHp} width={120} height={150}/>
        <Text style={[s.name,{fontFamily:'GOST_A',fontSize:20}]}>{card.name}</Text>
        <Text style={[s.description,{fontFamily:'GOST_A',fontSize:14}]}>{card.description || 'Описание пока не добавлено.'}</Text>
        <Text style={[s.note,{fontFamily:'GOST_A',fontSize:12}]}>АТК {card.attack} · ЗЩТ {currentHp??card.hp} · СКР {card.speed}{'\n'}Люди {card.people} · Топливо {card.fuel}</Text>
        <TouchableOpacity onPress={onClose}><Text style={{color:'#fff',padding:12,textAlign:'center'}}>Закрыть ✕</Text></TouchableOpacity>
      </ScrollView>
    </View></View>
  </Modal>;
  const tags=tagsFor(card,true);
  const line=(source:any,label:string)=><View style={s.line}><Image source={source} style={{width:width*.105,height:height*.13}} resizeMode="contain"/><Text style={[s.label,{fontFamily:'GOST_A',fontSize:Math.max(11,width*.026)}]}>{label}</Text></View>;
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={s.overlay}><View style={{width,height,overflow:'hidden'}}>
      <Image source={frames.detail} resizeMode="stretch" style={{position:'absolute',left:0,top:0,width,height}}/>
      <View style={{position:'absolute',left:width*.012,top:height*.015}}>
        <GameCardView card={card} currentHp={currentHp} width={width*.476} height={height*.97} detail showFrame={false}/>
      </View>
      <View style={{position:'absolute',left:width*.52,top:height*.025,width:width*.455,height:height*.945}}>
        <ScrollView contentContainerStyle={{paddingBottom:12}}>
          {tags.support&&line(tags.support,'Поддержка')}
          {line(tags.unit,typeLabel(card.unitType))}
          {line(tags.faction,factionLabel(card.faction))}
          <Text style={[s.name,{fontFamily:'GOST_A',fontSize:Math.max(13,width*.033)}]}>{card.name}</Text>
          <Text style={[s.description,{fontFamily:'GOST_A',fontSize:Math.max(10,width*.022)}]}>{card.description || 'Описание пока не добавлено.'}</Text>
          <Text style={[s.note,{fontFamily:'GOST_A',fontSize:Math.max(9,width*.018)}]}>{card.bypass?'Огонь через прикрытие':'Авангард противника прикрывает задние позиции'}{'\n'}Позиции: {card.positions.map(p=>p==='FRONT'?'авангард':'арьергард').join(', ')}</Text>
        </ScrollView>
      </View>
      <TouchableOpacity onPress={onClose} style={s.close}><Text style={s.closeText}>✕</Text></TouchableOpacity>
    </View></View>
  </Modal>;
}
const s=StyleSheet.create({
 overlay:{flex:1,backgroundColor:'rgba(0,0,0,.9)',alignItems:'center',justifyContent:'center'},
 line:{flexDirection:'row',alignItems:'center',marginBottom:4},label:{color:'#fff',flex:1,marginLeft:8},
 name:{color:'#fff',textAlign:'center',marginVertical:7},description:{color:'#fff',fontStyle:'italic',lineHeight:undefined},
 note:{color:'#ddd',marginTop:10},close:{position:'absolute',right:1,top:1,backgroundColor:'#111',padding:7},closeText:{color:'#fff',fontFamily:'GOST_A',fontSize:16},
});
