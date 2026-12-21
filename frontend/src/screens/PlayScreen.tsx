import {boardMetrics} from '../theme/boardLayout';
import {playStyles as s, playInsets, lobbyInsets, slotSize, boardSurfaceSize} from '../theme/playStyles';
import React, {useEffect, useRef, useState} from 'react';
import {View, Text, TouchableOpacity, ScrollView, Modal, Alert, ActivityIndicator, useWindowDimensions, BackHandler} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Orientation from 'react-native-orientation-locker';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import {GAME_WS_URL} from '../config/server';
import {decksApi} from '../api/decks';
import {ApiError} from '../api/client';
import {Deck} from '../decks/deckTypes';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import GameCardView from '../components/cards/GameCardView';
import CombatOverlay from '../components/cards/CombatOverlay';
import {GameCardSpec, GameCombatEvent} from '../game/gameTypes';

const WS_URL = GAME_WS_URL;
type Card = GameCardSpec;
type Unit = {id:string; cardId:string; slot:string; hp:number};
type Player = {userId:number; score:number; people:number; fuel:number; attack:number; defence:number; units:Unit[]; reserve:Record<string,number>; discarded:number; orders:Record<string,string>};
type State = {type:'STATE'; matchId:string; revision:number; phase:string; deadline:number; serverNow:number; possession:number; attempt:number; attackerId:number; initialAttack:number; initialDefence:number; you:Player; opponent:Player; catalog:Card[]; history:string[]; winnerId:number|null; reason:string; battleId:number; combatEvents:GameCombatEvent[]; training:boolean};
const FRONT = ['F0','F1','F2','F3'];
const REAR = ['R0','R1','R2','R3'];

export default function PlayScreen({navigation}:any) {
  const insets = useSafeAreaInsets();
  const focused=useIsFocused();
  const {width, height} = useWindowDimensions();
  const [fieldSize,setFieldSize]=useState({width:Math.max(200,width-230),height:Math.max(150,height-80)});
  const [zoom,setZoom]=useState(1);
  const [state,setState] = useState<State|null>(null);
  const [status,setStatus] = useState('Подключение…');
  const [connected,setConnected] = useState(false);
  const [searching,setSearching] = useState(false);
  const [activeDeck,setActiveDeck] = useState<Deck|null>(null);
  const [checkingDeck,setCheckingDeck] = useState(false);
  const finding=useRef(false);
  const [selected,setSelected] = useState<string|null>(null);
  const [deckOpen,setDeckOpen] = useState(false);
  const [deployCardId,setDeployCardId] = useState<string|null>(null);
  const unitRefs=useRef<Record<string,React.ElementRef<typeof View>|null>>({});
  const [notice,setNotice] = useState('');
  const [now,setNow] = useState(Date.now());
  const socket = useRef<WebSocket|null>(null);
  const snapshot = useRef<State|null>(null);
  const clockOffset = useRef(0);
  const autoFind = useRef(false);
  const leaving = useRef(false);

  useFocusEffect(React.useCallback(()=>{
    let current=true;
    Orientation.lockToLandscapeLeft();
    decksApi.list().then(decks=>{if(current)setActiveDeck(decks.find(d=>d.selected)??null);})
      .catch(e=>{if(current&&!snapshot.current)setNotice(e instanceof Error?e.message:'Не удалось получить колоды');});
    return()=>{current=false;};
  },[]));

  useEffect(() => {
    Orientation.lockToLandscapeLeft();
    let active = true;
    let reconnect:ReturnType<typeof setTimeout>|null = null;
    const connect = async () => {
      try {
        const token = await AsyncStorage.getItem('jwt_token');
        if (!active) return;
        if (!token) {setStatus('Сначала войдите в аккаунт'); return;}
        const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}`);
        socket.current = ws;
        ws.onopen = () => {if(active) {setConnected(true); setStatus('Соединение установлено');}};
        ws.onmessage = event => {
          if (!active || socket.current !== ws) return;
          try {
            const data = JSON.parse(String(event.data));
            if(data.type === 'STATE') {
              const old = snapshot.current;
              snapshot.current=data; setState(data); setSearching(false);
              clockOffset.current=data.serverNow-Date.now();
              if(!old || old.phase!==data.phase || old.attempt!==data.attempt || old.possession!==data.possession || old.matchId!==data.matchId) {
                setSelected(null); setDeckOpen(false); setDeployCardId(null);
              }
              if(old?.matchId!==data.matchId) setNotice(data.training?'Тренировка готова · выставьте карты из своей колоды':'Матч найден');
            } else if(data.type==='IDLE') {
              snapshot.current=null; setState(null); setSearching(false); setStatus(data.message);
              if(autoFind.current && !leaving.current) {autoFind.current=false; ws.send(JSON.stringify({type:'FIND'}));}
            } else if(data.type==='SEARCHING') {
              setSearching(true); setStatus(data.message); setState(null); snapshot.current=null;
            } else if(data.type==='ERROR') {
              setNotice(data.message); ws.send(JSON.stringify({type:'STATE'}));
            }
          } catch {setNotice('Некорректный ответ сервера');}
        };
        ws.onerror = () => {if(active) setNotice('Ошибка соединения с сервером');};
        ws.onclose = event => {
          if(!active || socket.current!==ws) return;
          setConnected(false); setSearching(false);
          if(leaving.current) return;
          if(event.reason==='Another connection') {setStatus('Аккаунт открыл игру на другом устройстве'); setNotice('Закройте второй игровой экран перед повторным подключением'); return;}
          if(event.code===1008) {setStatus('Сессия истекла. Войдите повторно'); setNotice('Сервер отклонил токен'); return;}
          setStatus('Переподключение…');
          autoFind.current = false;
          reconnect=setTimeout(() => {void connect();},2000);
        };
      } catch {if(active) setStatus('Не удалось прочитать настройки авторизации');}
    };
    void connect();
    const tick=setInterval(()=>setNow(Date.now()),50);
    return () => {active=false; clearInterval(tick); if(reconnect) clearTimeout(reconnect); socket.current?.close();};
  },[]);

  const send = (type:string, fields:Record<string,unknown>={}) => {
    if(socket.current?.readyState!==WebSocket.OPEN) {setNotice('Нет подключения'); return;}
    socket.current.send(JSON.stringify({type, revision:snapshot.current?.revision, ...fields}));
  };
  const openEditor=()=>{
    if(navigation.getState().routes.some((r:any)=>r.name==='DeckEditor'))navigation.popTo('DeckEditor');
    else navigation.navigate('DeckEditor');
  };
  const findMatch = async (training=false) => {
    if(finding.current || snapshot.current && snapshot.current.phase!=='FINISHED')return;
    finding.current=true;setCheckingDeck(true);setNotice('');
    try {
      const decks=await decksApi.list();
      const chosen=decks.find(d=>d.selected)??null;
      setActiveDeck(chosen);
      if(!chosen) {
        Alert.alert('Выберите колоду','Создайте и выберите колоду в редакторе для игры и тренировки.',[
          {text:'Отмена',style:'cancel'},
          {text:'Открыть редактор',onPress:openEditor},
        ]);
        return;
      }
      if(leaving.current)return;
      autoFind.current=false;send(training?'TRAIN':'FIND');
    } catch(e) {
      setNotice(e instanceof Error?e.message:'Не удалось проверить колоду');
      if(e instanceof ApiError&&e.status===401)Alert.alert('Необходим вход','Сессия истекла.',[{text:'Отмена',style:'cancel'},{text:'Войти',onPress:()=>navigation.navigate('Login')}]);
    } finally {finding.current=false;setCheckingDeck(false);}
  };
  const exit = () => {
    const leave=()=> {
      leaving.current=true; autoFind.current=false;
      if(socket.current?.readyState===WebSocket.OPEN) send(snapshot.current ? 'LEAVE':'CANCEL');
      navigation.goBack();
    };
    if(snapshot.current && !snapshot.current.training && snapshot.current.phase!=='FINISHED') {
      Alert.alert('Покинуть матч?','Выход будет засчитан как поражение.',[{text:'Остаться',style:'cancel'},{text:'Выйти',style:'destructive',onPress:leave}]);
    } else leave();
  };
  useEffect(()=> {
    const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{exit(); return true;});
    return ()=>subscription.remove();
  });

  const cardOf=(unit:Unit)=>state!.catalog.find(c=>c.id===unit.cardId)!;
  const selectedUnit=state?.you.units.find(u=>u.id===selected);
  const eligible=(c:Card, position:string)=>c.role==='GENERAL' ? position==='G' : c.role==='SPECIAL' ? position==='S' :
    (position.startsWith('F') && c.positions.includes('FRONT')) || (position.startsWith('R') && c.positions.includes('REAR'));
  const seconds=state ? Math.max(0,Math.ceil((state.deadline-(now+clockOffset.current))/1000)):0;
  const {cardWidth,cardHeight,contentWidth,contentHeight}=boardMetrics(fieldSize.width,fieldSize.height,zoom);
  const combatElapsed=state?.phase==='RESOLVING' ? Math.max(0,2200-(state.deadline-now-clockOffset.current)):0;
  const displayedHp=(unit:Unit)=> {
    if(state?.phase!=='RESOLVING')return unit.hp;
    return state.combatEvents.filter(e=>e.targetId===unit.id&&e.hitAtMs<=combatElapsed)
      .reduce((hp,e)=>Math.min(hp,e.targetHpAfter),unit.hp);
  };
  const damageAgainst=(a:Card,b:Card)=>a.unitType!=='AIRCRAFT'?a.attack:
    b.unitType==='AIRCRAFT'?a.attack:b.unitType==='INFANTRY'?Math.floor(a.attack/2):0;
  const tapSlot=(position:string, own:boolean)=> {
    if(!state || state.phase==='FINISHED') return;
    const p=own?state.you:state.opponent;
    const unit=p.units.find(u=>u.slot===position);
    if(state.phase==='DEPLOY' && own) {
      if(unit) {setDeployCardId(null);setSelected(selected===unit.id?null:unit.id); setNotice(cardOf(unit).name+' · выберите пустой слот для перемещения');}
      else if(selectedUnit) {
        send('MOVE',{unitId:selectedUnit.id,slot:position}); setSelected(null);
      } else if(deployCardId) {
        const card=state.catalog.find(c=>c.id===deployCardId);
        if(!card||!eligible(card,position)){setNotice('Карта не подходит для этой позиции');return;}
        setNotice('');send('DEPLOY',{cardId:deployCardId,slot:position});setDeployCardId(null);
      } else setNotice('Нажмите «Колода», выберите карту, затем пустую позицию');
    } else if(state.phase==='ORDERS') {
      if(own && unit && cardOf(unit).attack>0) setSelected(unit.id===selected?null:unit.id);
      else if(!own && unit && selectedUnit) {
        send('ORDER',{unitId:selectedUnit.id,targetId:unit.id}); setSelected(null);
      }
    }
  };
  const renderSlot=(position:string, own:boolean)=> {
    const p=own?state!.you:state!.opponent;
    const unit=p.units.find(u=>u.slot===position);
    const card=unit?cardOf(unit):null;
    const isTarget=unit && selectedUnit && !own && state!.phase==='ORDERS' && card &&
      damageAgainst(cardOf(selectedUnit),card)>0 &&
      (cardOf(selectedUnit).bypass || position.startsWith('F') || !p.units.some(u=>u.slot.startsWith('F')));
    const order=unit && own ? p.orders[unit.id]:undefined;
    const target=order?state!.opponent.units.find(u=>u.id===order):undefined;
    return <View key={position} collapsable={false}
      ref={view=>{if(unit)unitRefs.current[unit.id]=view;}}
      style={s.slotWrapper}>
      <TouchableOpacity disabled={!connected} onPress={()=>tapSlot(position,own)}
        style={[s.unit,slotSize(cardWidth,cardHeight),unit&&s.unitOccupied,selected===unit?.id&&s.selected,isTarget&&s.target]}>
        {card && unit ? <GameCardView card={card} currentHp={displayedHp(unit)} width={cardWidth-2} height={cardHeight-2}/>
          : <Text style={s.emptySlot}>{position==='G'?'Генерал':position==='S'?'Спецназ':position}</Text>}
        {target && state!.phase==='ORDERS' && <Text style={[s.order,s.orderBadge]}>→ {target.slot}</Text>}
      </TouchableOpacity>
    </View>;
  };
  const row=(positions:string[],own:boolean)=><View style={s.row}>{positions.map(pos=>renderSlot(pos,own))}</View>;
  const side=(own:boolean)=><View style={s.side}>
    <View style={s.specialColumn}>{renderSlot('G',own)}</View>
    <View style={s.centerField}>
      {!own ? <>{row(REAR,false)}{row(FRONT,false)}</>:<>{row(FRONT,true)}{row(REAR,true)}</>}
    </View>
    <View style={s.specialColumn}>{renderSlot('S',own)}</View>
  </View>;

  if(!state) return <ScrollView style={s.root} contentContainerStyle={[s.lobby,s.lobbyContent,lobbyInsets(insets)]}>
    <Text style={s.logo}>COALITION ZERO</Text>
    {(searching || !connected) && <ActivityIndicator color="#c5cfac" size="large"/>}
    <Text style={s.lobbyTitle}>{status}</Text>
    <Text style={s.help}>Сетевой матч или тренировка с неподвижными мишенями</Text>
    {!!notice&&<Text style={s.error}>{notice}</Text>}
    <Text style={s.help}>{activeDeck?'В бой: '+activeDeck.name:'Активная колода не выбрана'}</Text>
    {connected&&!searching&&<TouchableOpacity disabled={checkingDeck} style={s.button} onPress={()=>{void findMatch();}}><Text style={s.buttonText}>{checkingDeck?'Проверка колоды…':'Найти соперника'}</Text></TouchableOpacity>}
    {!searching&&<TouchableOpacity disabled={checkingDeck} style={s.button} onPress={openEditor}><Text style={s.buttonText}>Редактор колод</Text></TouchableOpacity>}
    {connected&&<TouchableOpacity disabled={checkingDeck} style={s.button} onPress={()=>{void findMatch(true);}}><Text style={s.buttonText}>Тренировка</Text></TouchableOpacity>}
    <TouchableOpacity style={s.button} onPress={exit}><Text style={s.buttonText}>{searching?'Отменить поиск':'В меню'}</Text></TouchableOpacity>
  </ScrollView>;

  const teamStats=(p:Player,label:string)=><View style={s.teamPanel}>
    <Text numberOfLines={1} style={s.teamLabel}>{label}</Text>
    <Text style={s.statCaption}>АТАКА</Text>
    <Text adjustsFontSizeToFit numberOfLines={1} style={s.attackBig}>{p.attack.toFixed(1)}</Text>
    <Text style={s.statCaption}>ЗАЩИТА</Text>
    <Text adjustsFontSizeToFit numberOfLines={1} style={s.defenceBig}>{p.defence.toFixed(1)}</Text>
  </View>;
  return <View style={[s.root,playInsets(insets)]}>
    <View style={s.topBar}>
      <TouchableOpacity onPress={exit}><Text style={s.exit}>← Выйти</Text></TouchableOpacity>
      <Text numberOfLines={1} style={s.matchLabel}>{state.training?'ТРЕНИРОВКА':state.attackerId===state.you.userId?'ВЫ АТАКУЕТЕ':'ВЫ ЗАЩИЩАЕТЕСЬ'}</Text>
      <Text numberOfLines={1} style={s.phase}>{!connected?'НЕТ СВЯЗИ':state.phase==='DEPLOY'?'РАССТАНОВКА':state.phase==='ORDERS'?'ПРИКАЗЫ':state.phase==='RESOLVING'?'БОЙ':'КОНЕЦ'}{state.phase!=='FINISHED'&&(!state.training||state.phase==='RESOLVING')?' · '+seconds+' с':''}</Text>
    </View>
    <View style={s.battleLayout}>
      <ScrollView style={s.leftPanel} contentContainerStyle={s.leftContent}>
        {teamStats(state.opponent,state.training?'МИШЕНИ':'ПРОТИВНИК')}
        <View style={s.panelDivider}/>
        {teamStats(state.you,'ВАШ ОТРЯД')}
      </ScrollView>
      <View style={s.boardViewport} onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;if(w>0&&h>0)setFieldSize(previous=>Math.abs(previous.width-w)<1&&Math.abs(previous.height-h)<1?previous:{width:w,height:h});}}>
        <ScrollView style={s.boardScroll} contentContainerStyle={s.boardVerticalContent} nestedScrollEnabled>
          <ScrollView horizontal contentContainerStyle={s.boardHorizontalContent} nestedScrollEnabled>
            <View style={[s.boardSurface,boardSurfaceSize(contentWidth,contentHeight)]}>
              {side(false)}
              <View style={s.fieldDivider}><Text style={s.fieldDividerText}>ПРОТИВНИК ↑     ↓ ВАШ ОТРЯД</Text></View>
              {side(true)}
            </View>
          </ScrollView>
        </ScrollView>
      </View>
      <ScrollView style={s.rightPanel} contentContainerStyle={s.rightContent}>
        <Text style={s.scoreTitle}>СЧЁТ</Text>
        <View style={s.scoreLine}><Text style={s.scoreSide}>ВЫ</Text><Text adjustsFontSizeToFit numberOfLines={1} style={s.scoreBig}>{state.you.score}</Text></View>
        <View style={s.scoreLine}><Text style={s.scoreSide}>СОП.</Text><Text adjustsFontSizeToFit numberOfLines={1} style={s.scoreBig}>{state.opponent.score}</Text></View>
        <Text style={s.panelSmall}>{state.training?'Цикл '+state.attempt:'Владение '+state.possession+' · '+state.attempt+'/4'}</Text>
        <View style={s.panelDivider}/>
        <Text style={s.resourceText}>Люди: {state.you.people}</Text><Text style={s.resourceText}>Топливо: {state.you.fuel}</Text>
        <TouchableOpacity disabled={!connected||state.phase!=='DEPLOY'} style={[s.panelButton,state.phase!=='DEPLOY'&&s.disabled]} onPress={()=>{setSelected(null);setDeckOpen(true);}}><Text style={s.panelButtonText}>Колода ({Object.values(state.you.reserve).reduce((n,c)=>n+c,0)})</Text></TouchableOpacity>
        {deployCardId&&<TouchableOpacity style={s.panelButton} onPress={()=>{setDeployCardId(null);setNotice('Выбор отменён');}}><Text style={s.panelButtonText}>Отмена выбора</Text></TouchableOpacity>}
        {selectedUnit&&state.phase==='ORDERS'&&<TouchableOpacity style={s.panelButton} onPress={()=>{send('ORDER',{unitId:selectedUnit.id,targetId:null});setSelected(null);}}><Text style={s.panelButtonText}>Снять приказ</Text></TouchableOpacity>}
        {state.training&&state.phase==='DEPLOY'&&<TouchableOpacity style={s.panelButton} disabled={!connected} onPress={()=>{setSelected(null);setDeployCardId(null);setNotice('Своя карта → цель противника');send('TRAIN_ORDERS');}}><Text style={s.panelButtonText}>К приказам →</Text></TouchableOpacity>}
        {state.training&&state.phase==='ORDERS'&&<>
          <TouchableOpacity style={s.panelButton} disabled={!connected} onPress={()=>{setSelected(null);send('TRAIN_PREP');}}><Text style={s.panelButtonText}>Расстановка</Text></TouchableOpacity>
          <TouchableOpacity style={s.panelButton} disabled={!connected} onPress={()=>{setSelected(null);setNotice('');send('TRAIN_ATTACK');}}><Text style={s.panelButtonText}>Атаковать</Text></TouchableOpacity>
        </>}
        {state.training&&<TouchableOpacity style={s.panelButton} disabled={!connected} onPress={()=>{setDeployCardId(null);setNotice('');send('TRAIN');}}><Text style={s.panelButtonText}>Новая тренировка</Text></TouchableOpacity>}
        <View style={s.zoomRow}>
          <TouchableOpacity accessibilityLabel="Уменьшить поле" onPress={()=>setZoom(z=>Math.max(1,Math.round((z-.25)*100)/100))} style={s.zoomButton}><Text style={s.panelButtonText}>−</Text></TouchableOpacity>
          <Text style={s.panelSmall}>{Math.round(zoom*100)}%</Text>
          <TouchableOpacity accessibilityLabel="Увеличить поле" onPress={()=>setZoom(z=>Math.min(2,Math.round((z+.25)*100)/100))} style={s.zoomButton}><Text style={s.panelButtonText}>+</Text></TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    <Text numberOfLines={1} ellipsizeMode="tail" style={s.bottomHint}>{notice|| (deployCardId?'Выберите пустую позицию для карты':state.phase==='DEPLOY'?'Колода → карта → пустая позиция':state.phase==='ORDERS'?'Своя карта → цель противника':state.history[state.history.length-1])}</Text>
    {state.phase==='RESOLVING' && <CombatOverlay
      battleKey={state.matchId+':'+state.battleId}
      events={state.combatEvents} units={[...state.you.units,...state.opponent.units]}
      catalog={state.catalog} elapsedMs={combatElapsed} refs={unitRefs}/>}
    <Modal visible={focused && deckOpen && state.phase==='DEPLOY'} transparent animationType="fade" onRequestClose={()=>setDeckOpen(false)}>
      <View style={s.overlay}><View style={s.modal}>
        <View style={s.toolbar}><Text style={s.score}>КОЛОДА · выберите карту</Text><TouchableOpacity onPress={()=>setDeckOpen(false)}><Text style={s.exit}>Закрыть ✕</Text></TouchableOpacity></View>
        <ScrollView><View style={s.catalog}>{state.catalog.filter(c=>Object.prototype.hasOwnProperty.call(state.you.reserve,c.id)).map(c=>{
          const count=state.you.reserve[c.id]??0;const disabled=count<=0||c.people>state.you.people||c.fuel>state.you.fuel||!connected;
          return <View key={c.id} style={s.reserveItem}>
            <TouchableOpacity disabled={disabled} style={[s.reserveBorder,disabled&&s.disabled]}
              onPress={()=>{setSelected(null);setDeployCardId(c.id);setDeckOpen(false);setNotice(c.name+': выберите пустую разрешённую позицию');}}>
              <GameCardView card={c} width={110}/>
            </TouchableOpacity>
            <Text style={s.help}>В резерве: {count}</Text>
          </View>;
        })}</View></ScrollView>
      </View></View>
    </Modal>
    <Modal visible={focused && state.phase==='FINISHED'} transparent animationType="fade" onRequestClose={exit}>
      <View style={s.overlay}><View style={s.result}>
        <Text style={s.logo}>{state.winnerId===null?'НИЧЬЯ':state.winnerId===state.you.userId?'ПОБЕДА':'ПОРАЖЕНИЕ'}</Text>
        <Text style={s.score}>{state.you.score} : {state.opponent.score}</Text><Text style={s.help}>{state.reason}</Text>
        <TouchableOpacity style={s.button} onPress={()=>{setSelected(null);setNotice('');void findMatch(state.training);}}><Text style={s.buttonText}>{state.training?'Новая тренировка':'Следующий матч'}</Text></TouchableOpacity>
        <TouchableOpacity style={s.button} onPress={exit}><Text style={s.buttonText}>В меню</Text></TouchableOpacity>
      </View></View>
    </Modal>
  </View>;
}

