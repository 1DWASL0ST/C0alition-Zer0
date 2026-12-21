import {deckEditorStyles as s, editorInsets} from '../theme/deckEditorStyles';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, FlatList, ScrollView, Text, TextInput, TouchableOpacity, View, useWindowDimensions} from 'react-native';
import {usePreventRemove, useIsFocused, useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Orientation from 'react-native-orientation-locker';
import {ApiError} from '../api/client';
import {cardsApi, decksApi} from '../api/decks';
import {Deck, DeckDraft} from '../decks/deckTypes';
import {canAdd, changeCount, composition, deckProblems} from '../decks/deckRules';
import {GameCardSpec} from '../game/gameTypes';
import GameCardView from '../components/cards/GameCardView';
import CardDetailModal from '../components/cards/CardDetailModal';
import {colors as c, deckTheme as t} from '../theme/deckTheme';

type Filter = 'ALL'|'UNIT'|'GENERAL'|'SPECIAL';
const copyDraft = (d: Deck): DeckDraft => ({id:d.id,name:d.name,cards:d.cards.map(e=>({...e})),version:d.version});

export default function DeckEditorScreen({navigation}:any) {
  const insets=useSafeAreaInsets();
  const focused=useIsFocused();
  const {width}=useWindowDimensions();
  const [catalog,setCatalog]=useState<GameCardSpec[]>([]);
  const [decks,setDecks]=useState<Deck[]>([]);
  const [draft,setDraft]=useState<DeckDraft|null>(null);
  const [dirty,setDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [detail,setDetail]=useState<GameCardSpec|null>(null);
  const [filter,setFilter]=useState<Filter>('ALL');
  const [search,setSearch]=useState('');
  const [onlyIncluded,setOnlyIncluded]=useState(false);
  const mounted=useRef(true);
  const operation=useRef(false);
  const dirtyRef=useRef(dirty);
  dirtyRef.current=dirty;
  const needsRefresh=useRef(false);

  useEffect(()=>{mounted.current=true;Orientation.lockToLandscapeLeft();return()=>{mounted.current=false;};},[]);
  usePreventRemove(dirty||busy,({data})=>{
    if(operation.current)return;
    Alert.alert('Несохранённая колода','Выйти без сохранения?',[
      {text:'Остаться',style:'cancel'},
      {text:'Выйти',style:'destructive',onPress:()=>navigation.dispatch(data.action)},
    ]);
  });
  const showError=(e:unknown)=>{
    if(!mounted.current)return;
    const message=e instanceof Error?e.message:'Не удалось выполнить запрос';
    setError(message);
    if(e instanceof ApiError&&e.status===401)Alert.alert('Необходим вход','Войдите в аккаунт и вернитесь в редактор.',[{text:'Позже',style:'cancel'},{text:'Войти',onPress:()=>navigation.navigate('Login')}]);
  };
  const load=useCallback(async()=>{
    if(operation.current)return;
    operation.current=true;setLoading(true);setError('');
    try {
      const [all, saved]=await Promise.all([cardsApi.list(),decksApi.list()]);
      if(!mounted.current)return;
      setCatalog(all);setDecks(saved);
      const chosen=saved.find(d=>d.selected)??saved[0];
      setDraft(chosen?copyDraft(chosen):null);setDirty(false);needsRefresh.current=false;
    } catch(e){showError(e);} finally {operation.current=false;if(mounted.current)setLoading(false);}
  },[]);
  useFocusEffect(useCallback(()=>{if(!dirtyRef.current)void load();},[load]));
  const discardThen=(action:()=>void)=>{
    if(operation.current)return;
    if(dirty)Alert.alert('Изменения не сохранены','Продолжить без сохранения?',[
      {text:'Отмена',style:'cancel'},
      {text:'Продолжить',style:'destructive',onPress:action},
    ]); else action();
  };
  const choose=(deck:Deck)=>discardThen(()=>{setDraft(copyDraft(deck));setDirty(false);setError('');});
  const create=()=>discardThen(()=>{setDraft({name:'Новая колода',cards:[]});setDirty(true);setError('');setOnlyIncluded(false);});
  const edit=(next:DeckDraft)=>{setDraft(next);setDirty(true);setError('');};
  const handleConflict=async()=>{
    needsRefresh.current=true;
    try {const fresh=await decksApi.list();if(mounted.current)setDecks(fresh);} catch {}
    if(mounted.current)Alert.alert('Колода изменилась','Черновик сохранён на экране. Нажмите «Обновить» для загрузки серверной версии или «Сохранить копию», чтобы не потерять свой состав.');
  };
  const save=async(asCopy=false)=>{
    if(!draft||operation.current)return;
    const problems=deckProblems(draft,catalog);
    if(problems.length){setError(problems.join(' · '));return;}
    if(needsRefresh.current&&!asCopy){setError('Сначала загрузите серверную версию или сохраните копию');return;}
    operation.current=true;setBusy(true);setError('');
    try {
      const saved=await decksApi.save(asCopy?{name:draft.name,cards:draft.cards}:draft);
      if(!mounted.current)return;
      setDecks(previous=>[...previous.filter(d=>d.id!==saved.id),saved]);
      setDraft(copyDraft(saved));setDirty(false);needsRefresh.current=false;
    } catch(e){showError(e);if(e instanceof ApiError&&e.status===409&&draft.id)await handleConflict();}
    finally{operation.current=false;if(mounted.current)setBusy(false);}
  };
  const select=async()=>{
    if(!draft?.id||dirty||operation.current)return;
    operation.current=true;setBusy(true);setError('');
    try {
      const selected=await decksApi.select(draft.id);
      if(!mounted.current)return;
      setDraft(copyDraft(selected));setDecks(previous=>previous.map(d=>d.id===selected.id?selected:{...d,selected:false}));
      const fresh=await decksApi.list();if(mounted.current)setDecks(fresh);
    } catch(e){showError(e);}finally{operation.current=false;if(mounted.current)setBusy(false);}
  };
  const remove=()=>{
    if(!draft?.id||operation.current)return;
    const id=draft.id;
    Alert.alert('Удалить колоду?',`«${draft.name}» будет удалена из PostgreSQL.`,[
      {text:'Отмена',style:'cancel'},
      {text:'Удалить',style:'destructive',onPress:()=>{void(async()=>{
        operation.current=true;setBusy(true);setError('');
        try {
          await decksApi.remove(id);
          if(!mounted.current)return;
          setDecks(previous=>previous.filter(d=>d.id!==id));setDraft(null);setDirty(false);
        }catch(e){showError(e);}finally{operation.current=false;if(mounted.current)setBusy(false);}
      })();}},
    ]);
  };
  const stats=composition(draft?.cards??[],catalog);
  const problems=draft?deckProblems(draft,catalog):[];
  const active=decks.find(d=>d.selected);
  const included=new Map(draft?.cards.map(e=>[e.cardId,e.count])??[]);
  const visible=catalog.filter(card=>(filter==='ALL'||card.role===filter)&&(!onlyIncluded||included.has(card.id))&&card.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const missing=draft?.cards.filter(e=>!catalog.some(card=>card.id===e.cardId))??[];
  const columns=Math.max(2,Math.floor((width-238-insets.left-insets.right)/132));
  const button=(label:string,action:()=>void,disabled=false)=><TouchableOpacity disabled={disabled||busy||loading} onPress={action} style={[t.button,(disabled||busy||loading)&&t.disabled]}><Text style={t.buttonText}>{label}</Text></TouchableOpacity>;

  return <View style={[s.root,editorInsets(insets)]}>
    <View style={s.header}>
      {button('← Назад',()=>navigation.goBack())}
      <Text style={t.title}>АРСЕНАЛ · КОЛОДЫ</Text>
      {button('К игре →',()=>{if(navigation.getState().routes.some((r:any)=>r.name==='Play'))navigation.popTo('Play');else navigation.navigate('Play');},dirty||!active)}
    </View>
    <View style={s.body}>
      <View style={s.sidebar}>
        <Text style={t.small}>ЛИЧНЫЕ СОСТАВЫ · {decks.length}/20</Text>
        <Text numberOfLines={2} style={[t.small,s.activeName]}>{active?`В бой: ${active.name}`:'Активная колода не выбрана'}</Text>
        {button('+ Новая колода',create,decks.length>=20)}
        <ScrollView style={s.deckList}>
          {decks.map(deck=><TouchableOpacity disabled={busy||loading} key={deck.id} onPress={()=>choose(deck)} style={[s.deckItem,draft?.id===deck.id&&s.chosen]}>
            <Text numberOfLines={2} style={[t.text,deck.selected&&s.gold]}>{deck.selected?'★ ':''}{deck.name}</Text>
            <Text style={t.small}>{deck.cards.reduce((n,e)=>n+e.count,0)} карт · версия {deck.version}</Text>
          </TouchableOpacity>)}
          {!decks.length&&!loading&&<Text style={[t.small,s.emptyHint]}>Создайте первую колоду. В тренировке колода не требуется.</Text>}
        </ScrollView>
        {button('Обновить',()=>discardThen(()=>{void load();}))}
      </View>
      <View style={s.main}>
        {loading?<View style={s.center}><ActivityIndicator color={c.gold}/><Text style={t.text}>Загрузка арсенала…</Text></View>:!draft?<View style={s.center}><Text style={t.title}>СОБЕРИТЕ СВОЙ ОТРЯД</Text><Text style={[t.text,s.intro]}>Один генерал. Один спецназ. До четырёх копий обычной карты.</Text>{button('Создать колоду',create,decks.length>=20)}</View>:<>
          <View style={s.nameRow}>
            <TextInput value={draft.name} editable={!busy} maxLength={60} onChangeText={name=>edit({...draft,name})} placeholder="Название колоды" placeholderTextColor={c.muted} style={s.nameInput}/>
            <Text style={t.small}>{dirty?'НЕ СОХРАНЕНО':draft.id?'СОХРАНЕНО':'ЧЕРНОВИК'}</Text>
          </View>
          <View style={s.stats}>
            <Text style={t.text}>Состав {stats.total}/46</Text><Text style={t.small}>Обычные {stats.ordinary}/44 · Генерал {stats.general}/1 · Спецназ {stats.special}/1</Text>
          </View>
          <View style={s.filters}>
            {([['ALL','Все'],['UNIT','Войска'],['GENERAL','Генералы'],['SPECIAL','Спецназ']] as const).map(([key,label])=><TouchableOpacity key={key} onPress={()=>setFilter(key)} style={[s.pill,filter===key&&s.chosen]}><Text style={t.small}>{label}</Text></TouchableOpacity>)}
            <TouchableOpacity onPress={()=>setOnlyIncluded(!onlyIncluded)} style={[s.pill,onlyIncluded&&s.chosen]}><Text style={t.small}>В колоде</Text></TouchableOpacity>
            <TextInput value={search} onChangeText={setSearch} placeholder="Поиск" placeholderTextColor={c.muted} style={s.search}/>
          </View>
          {missing.length>0&&<View style={s.warning}>{missing.map(e=><TouchableOpacity key={e.cardId} disabled={busy} onPress={()=>edit({...draft,cards:draft.cards.filter(x=>x.cardId!==e.cardId)})}><Text style={[t.small,s.danger]}>Удалённая карта: {e.cardId} ×{e.count} · нажмите, чтобы убрать</Text></TouchableOpacity>)}</View>}
          <FlatList key={columns} data={visible} numColumns={columns} keyExtractor={item=>item.id} contentContainerStyle={s.catalog} keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={[t.text,s.emptyResults]}>По этому фильтру карт нет</Text>}
            renderItem={({item:card})=>{
              const count=included.get(card.id)??0;
              return <View style={[s.cardTile,count>0&&s.includedCard]}>
                <TouchableOpacity onPress={()=>setDetail(card)}><GameCardView card={card} width={104}/></TouchableOpacity>
                <Text numberOfLines={2} style={[t.small,s.cardName]}>{card.name}</Text>
                <View style={s.counter}>
                  <TouchableOpacity accessibilityLabel={`Убрать ${card.name}`} disabled={busy||count===0} onPress={()=>edit({...draft,cards:changeCount(draft.cards,card.id,-1)})} style={[s.counterButton,(busy||count===0)&&t.disabled]}><Text style={t.text}>−</Text></TouchableOpacity>
                  <Text style={t.text}>{count}/{card.role==='UNIT'?4:1}</Text>
                  <TouchableOpacity accessibilityLabel={`Добавить ${card.name}`} disabled={busy||!canAdd(card,draft.cards,catalog)} onPress={()=>edit({...draft,cards:changeCount(draft.cards,card.id,1)})} style={[s.counterButton,(busy||!canAdd(card,draft.cards,catalog))&&t.disabled]}><Text style={t.text}>+</Text></TouchableOpacity>
                </View>
              </View>;
            }}/>
          <Text numberOfLines={2} style={[t.small,s.validation,!!problems.length&&s.validationError]}>{problems.length?problems.join(' · '):'Состав допустим · Стоимость оплачивается при выставлении карт, а не при сборке колоды'}</Text>
          <View style={s.actions}>
            {button('Сохранить',()=>{void save();},!!problems.length||(!dirty&&!!draft.id))}
            {draft.id&&button('Сохранить копию',()=>{void save(true);},!!problems.length||decks.length>=20)}
            {button(active?.id===draft.id?'★ Выбрана': 'Выбрать в бой',()=>{void select();},dirty||!draft.id||active?.id===draft.id||!!problems.length)}
            {draft.id&&button('Удалить',remove)}
            {busy&&<ActivityIndicator color={c.gold}/>}
          </View>
        </>}
      </View>
    </View>
    {!!error&&<Text selectable style={[t.small,s.error]}>{error}</Text>}
    <CardDetailModal card={focused?detail:null} onClose={()=>setDetail(null)}/>
  </View>;
}
