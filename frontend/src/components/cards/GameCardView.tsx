import React, {useEffect, useState} from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import {GameCardSpec} from '../../game/gameTypes';
import {artFor, frames, tagsFor} from './cardSprites';

type Props = {
  card: GameCardSpec;
  width: number;
  height?: number;
  currentHp?: number;
  detail?: boolean;
  showFrame?: boolean;
};

export default function GameCardView({card, width, height = width * 440 / 335,
  currentHp = card.hp, detail = false, showFrame = true}: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [card.id]);
  const art = artFor(card);
  const tags = tagsFor(card, detail);
  const textSize = Math.max(9, width * 0.10);
  const special = card.role !== 'UNIT';
  const number = (value: number, x: number, y: number, w = 0.2, h = 0.12) => (
    <View pointerEvents="none" style={{position:'absolute',left:width*x,top:height*y,width:width*w,height:height*h,alignItems:'center',justifyContent:'center'}}>
      <Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#000',fontFamily:'GOST_A',fontSize:textSize,fontWeight:'600',textAlign:'center'}}>{value}</Text>
    </View>
  );
  if (special && !detail) {
    return <View style={[s.bounds,s.special,{width,height}]}>
      {art && !failed ? <Image source={art} onError={()=>setFailed(true)} resizeMode="contain" style={{flex:1,width:'100%'}}/>
        : <Text numberOfLines={4} style={[s.placeholder,{fontFamily:'GOST_A',fontSize:Math.max(6,width*.12)}]}>{card.name}</Text>}
      <Text style={{color:'#fff',fontFamily:'GOST_A',fontSize:Math.max(6,width*.1),textAlign:'center'}}>{card.role==='GENERAL'?'Генерал':'Спецназ'}</Text>
      <Text style={{color:'#ddd',fontFamily:'GOST_A',fontSize:Math.max(6,width*.1),textAlign:'center'}}>АТК {card.attack} · HP {currentHp}</Text>
    </View>;
  }
  return <View style={[s.bounds,{width,height,backgroundColor:showFrame?'#000':'transparent'}]}>
    {showFrame && <Image source={frames.field} resizeMode="stretch" style={[s.frame,{width,height}]}/>}
    <View style={{position:'absolute',left:width*.07,top:height*.035,width:width*.86,height:height*.16,flexDirection:'row',justifyContent:'space-between'}}>
      <Image source={tags.unit} resizeMode="contain" style={s.tag}/>
      {tags.support ? <Image source={tags.support} resizeMode="contain" style={s.tag}/> : <View style={s.tag}/>}
      <Image source={tags.faction} resizeMode="contain" style={s.tag}/>
    </View>
    <View style={{position:'absolute',left:width*.1,top:height*.22,width:width*.8,height:height*.19,justifyContent:'center',overflow:'hidden'}}>
      {art && !failed ? <Image source={art} onError={()=>setFailed(true)} resizeMode="contain" style={s.art}/>
        : <Text numberOfLines={width<90?1:2} ellipsizeMode="tail" style={[s.placeholder,{fontFamily:'GOST_A',fontSize:Math.max(8,Math.min(13,width*.10))}]}>{card.name}</Text>}
    </View>
    {detail ? <>
      {number(card.people,.08,.435,.20,.10)}
      {number(card.fuel,.73,.455,.20,.10)}
      {number(card.attack,.08,.74,.22,.12)}
      {number(card.unitType==='ARTILLERY'?0:card.speed,.39,.75,.22,.12)}
      {number(currentHp,.73,.74,.20,.12)}
    </> : <>
      {number(card.people,.115,.45,.20,.11)}
      {number(card.fuel,.745,.465,.19,.14)}
      {number(card.attack,.08,.785,.22,.12)}
      {number(card.unitType==='ARTILLERY'?0:card.speed,.385,.79,.22,.12)}
      {number(currentHp,.73,.75,.20,.12)}
    </>}
  </View>;
}
const s=StyleSheet.create({
  bounds:{overflow:'hidden',flexShrink:0},
  frame:{position:'absolute',left:0,top:0},
  tag:{width:'27%',height:'100%'},
  placeholder:{color:'#e7e7e7',textAlign:'center'},
  art:{width:'100%',height:'100%'},
  special:{backgroundColor:'#090909',borderWidth:1,borderColor:'#777',padding:3,justifyContent:'center'},
});
