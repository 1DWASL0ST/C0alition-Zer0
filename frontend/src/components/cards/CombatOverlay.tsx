import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {GameCardSpec, GameCombatEvent} from '../../game/gameTypes';
import GameCardView from './GameCardView';

type Rect={x:number;y:number;width:number;height:number};
type Unit={id:string;cardId:string;hp:number};
type Props={
  battleKey:string; events:GameCombatEvent[]; units:Unit[]; catalog:GameCardSpec[];
  elapsedMs:number; refs:React.RefObject<Record<string,React.ElementRef<typeof View>|null>>;
};
type Flight={key:string;event:GameCombatEvent;card:GameCardSpec;hp:number;from:Rect;to:Rect;elapsed:number};
function measure(view:React.ElementRef<typeof View>):Promise<Rect> {
  return new Promise(resolve=>view.measureInWindow((x,y,width,height)=>resolve({x,y,width,height})));
}
function FlightSprite({flight}: {flight:Flight}) {
  const {event,from,to,card}=flight;
  const t=useRef(new Animated.Value(0)).current;
  const opacity=useRef(new Animated.Value(0.85)).current;
  const damage=useRef(new Animated.Value(0)).current;
  const remaining=Math.max(30,event.hitAtMs-flight.elapsed);
  const dx=(to.x+to.width/2-from.x-from.width/2)*.48;
  const dy=(to.y+to.height/2-from.y-from.height/2)*.48;
  useEffect(()=> {
    const move=Animated.sequence([
      Animated.timing(t,{toValue:1,duration:remaining,useNativeDriver:true}),
      Animated.parallel([
        Animated.timing(t,{toValue:0,duration:170,useNativeDriver:true}),
        Animated.timing(opacity,{toValue:0,duration:170,useNativeDriver:true}),
      ]),
    ]);
    const impact=Animated.sequence([
      Animated.delay(remaining),
      Animated.timing(damage,{toValue:1,duration:100,useNativeDriver:true}),
      Animated.delay(120),
      Animated.timing(damage,{toValue:0,duration:230,useNativeDriver:true}),
    ]);
    move.start();impact.start();
    return ()=>{move.stop();impact.stop();};
  },[]);
  return <>
    <Animated.View style={{position:'absolute',left:from.x,top:from.y,width:from.width,height:from.height,
      opacity,transform:[{translateX:t.interpolate({inputRange:[0,1],outputRange:[0,card.unitType==='ARTILLERY'?0:dx]})},
        {translateY:t.interpolate({inputRange:[0,1],outputRange:[0,card.unitType==='ARTILLERY'?-5:dy]})},
        {scale:t.interpolate({inputRange:[0,1],outputRange:[1,1.1]})}]}}>
      <GameCardView card={card} currentHp={flight.hp} width={from.width} height={from.height}/>
    </Animated.View>
    <Animated.View style={{position:'absolute',left:to.x-6,top:to.y-10,width:to.width+12,height:to.height+12,
      borderWidth:2,borderColor:'#ff6c58',backgroundColor:'rgba(190,30,10,.25)',alignItems:'center',justifyContent:'center',opacity:damage}}>
      <Text style={s.damage}>−{event.damage}</Text>
    </Animated.View>
  </>;
}
export default function CombatOverlay({battleKey,events,units,catalog,elapsedMs,refs}:Props) {
  const root=useRef<React.ElementRef<typeof View>>(null);
  const [flights,setFlights]=useState<Flight[]>([]);
  useEffect(()=> {
    let active=true;
    const frame=requestAnimationFrame(()=>{
      void (async()=>{
        if(!root.current)return;
        const origin=await measure(root.current);
        const list:Flight[]=[];
        for(let i=0;i<events.length;i++) {
          const event=events[i];
          if(event.hitAtMs<elapsedMs)continue;
          const a=refs.current[event.attackerId],b=refs.current[event.targetId];
          const unit=units.find(u=>u.id===event.attackerId);
          const card=catalog.find(c=>c.id===unit?.cardId);
          if(!a||!b||!unit||!card)continue;
          const [from,to]=await Promise.all([measure(a),measure(b)]);
          if(from.width<=0||to.width<=0)continue;
          list.push({key:battleKey+':'+i,event,card,hp:unit.hp,
            from:{...from,x:from.x-origin.x,y:from.y-origin.y},
            to:{...to,x:to.x-origin.x,y:to.y-origin.y},elapsed:elapsedMs});
        }
        if(active)setFlights(list);
      })();
    });
    return ()=>{active=false;cancelAnimationFrame(frame);};
  },[battleKey]);
  return <View ref={root} collapsable={false} pointerEvents="none" style={s.overlay}>
    {flights.map(f=><FlightSprite key={f.key} flight={f}/>)}
  </View>;
}
const s=StyleSheet.create({overlay:{...StyleSheet.absoluteFill,zIndex:100,elevation:12},damage:{fontFamily:'GOST_A',fontSize:18,fontWeight:'bold',color:'#fff',textShadowColor:'#000',textShadowRadius:2}});
