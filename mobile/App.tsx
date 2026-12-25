declare const process: {env:{EXPO_PUBLIC_MEMBER_PREVIEW?:string}};
import React,{useEffect,useRef,useState} from 'react';
import {Alert,AppState,Linking,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import * as Secure from 'expo-secure-store';
import {coaches,dayKey,restore,update,type Plan} from './plan';

const key='daily-plan-v1';
const today=()=>dayKey(new Date());
const preview=process.env.EXPO_PUBLIC_MEMBER_PREVIEW==='1';
async function visit(path:string){
  try{await Linking.openURL('https://www.aicoachdir.com'+path)}
  catch{Alert.alert('Unable to open your browser','Try again when you have a connection.')}
}

function Planner(){
  const [day,setDay]=useState(today);
  const [plan,setPlan]=useState<Plan|null>(null);
  const [expanded,expand]=useState<number|null>(null);
  const [error,warn]=useState(false);
  const [library,showLibrary]=useState(false);
  const queue=useRef(Promise.resolve());
  useEffect(()=>{
    const tick=()=>setDay(today());
    const timer=setInterval(tick,30000);
    const sub=AppState.addEventListener('change',s=>{if(s==='active')tick()});
    return ()=>{clearInterval(timer);sub.remove()};
  },[]);
  useEffect(()=>{
    let active=true;
    queue.current.then(()=>Secure.getItemAsync(key)).then(raw=>{
      if(active)setPlan(restore(raw,day));
    }).catch(()=>{if(active){warn(true);setPlan(restore(null,day))}});
    return ()=>{active=false};
  },[day]);
  function commit(next:Plan){
    if(next.day!==today()){setDay(today());return}
    setPlan(next);
    queue.current=queue.current.then(()=>Secure.setItemAsync(key,JSON.stringify(next)))
      .then(()=>warn(false)).catch(()=>warn(true));
  }
  const count=coaches.filter((_,i)=>(plan?.done??0)&(1<<i)).length;
  return <SafeAreaView style={s.screen}>
    <StatusBar style="light"/>
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.brand}>AI COACH DIRECTORY</Text>
      <Text style={s.title}>{library?'Member tools':'Today’s plan'}</Text>
      {library?<Text style={s.muted}>Your chats and saved tools open in your browser. Sign in with your existing account.</Text>:
      <View style={s.summary}>
        <Text style={s.bold}>{count===4?'All four complete':count+' of 4 complete'}</Text>
        <View style={s.row}>{coaches.map((c,i)=><View key={c.name} style={[s.bar,{backgroundColor:i<count?'#c9abff':'#40405e'}]}/>)}</View>
        <Text style={s.muted}>Choose one action per coach. Checkmarks stay on this device and reset at midnight.</Text>
      </View>}
      {error&&<Text accessibilityRole="alert" style={{color:'#ffc48b'}}>Device storage unavailable. Changes may be temporary.</Text>}
      {plan?.day===day ? coaches.map((c,i)=>{
        const done=!!(plan.done&(1<<i)),open=expanded===i;
        return <View key={c.name} style={s.card}>
          <Text style={[s.tag,{color:c.color}]}>{c.name.toUpperCase()}</Text>
          {library?<View style={s.row}>
            <Pressable accessibilityRole="link" style={s.link} onPress={()=>visit(c.chat)}><Text style={s.action}>Open coach ↗</Text></Pressable>
            <Pressable accessibilityRole="link" style={s.link} onPress={()=>visit(c.saved)}><Text style={s.action}>{c.tool} ↗</Text></Pressable>
          </View>:<>
            <Pressable accessibilityRole="checkbox" accessibilityState={{checked:done}} style={s.row} onPress={()=>commit(update(plan,i))}>
              <Text style={[s.bold,{flex:1},done&&s.finished]}>{c.ideas[plan.choices[i]]}</Text>
              <View style={[s.circle,{borderColor:c.color},done&&{backgroundColor:c.color}]}><Text style={s.check}>{done?'✓':''}</Text></View>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} style={s.tap} onPress={()=>expand(open?null:i)}>
              <Text style={s.action}>{open?'Close choices ↑':'Change action ↓'}</Text>
            </Pressable>
            {open&&c.ideas.map((idea,j)=><Pressable key={idea} accessibilityRole="radio" accessibilityState={{checked:plan.choices[i]===j}} style={s.tap} onPress={()=>{commit(update(plan,i,j));expand(null)}}>
              <Text style={[s.muted,plan.choices[i]===j&&{color:c.color}]}>{idea}</Text></Pressable>)}
          </>}
        </View>
      }):<Text style={s.muted}>Opening today’s plan…</Text>}
      {!library&&plan&&<Pressable accessibilityRole="button" style={s.tap} onPress={()=>Alert.alert('Reset today’s plan?','This only clears the four choices and checkmarks on this device.',[{text:'Keep',style:'cancel'},{text:'Reset',style:'destructive',onPress:()=>commit(restore(null,day))}])}><Text style={s.action}>Reset today’s plan</Text></Pressable>}
      {library&&[['My progress','/progress'],['Reminders','/reminders'],['Privacy notice','/privacy'],['Delete account','/delete-account']].map(([name,url])=><Pressable key={url} style={s.tap} accessibilityRole="link" onPress={()=>visit(url)}><Text style={s.action}>{name} ↗</Text></Pressable>)}
    </ScrollView>
    {preview&&<View style={s.nav}>{['Today','Member tools'].map((name,i)=><Pressable key={name} accessibilityRole="tab" accessibilityState={{selected:library===!!i}} style={[s.link,library===!!i&&{backgroundColor:'#40315e'}]} onPress={()=>showLibrary(!!i)}><Text style={s.action}>{name}</Text></Pressable>)}</View>}
  </SafeAreaView>
}
export default function App(){return <SafeAreaProvider><Planner/></SafeAreaProvider>}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#090f1f'},page:{padding:20,gap:14,maxWidth:650,width:'100%',alignSelf:'center'},
 brand:{color:'#c4a1ff',fontSize:12,letterSpacing:2,fontWeight:'800'},title:{fontSize:34,color:'white',fontWeight:'800'},
 summary:{padding:20,borderRadius:24,backgroundColor:'#24213f'},row:{flexDirection:'row',alignItems:'center',gap:12,minHeight:50},
 nav:{flexDirection:'row',padding:12,gap:10,borderTopWidth:1,borderColor:'#2b3652'},bar:{height:7,borderRadius:8,flex:1},
 card:{backgroundColor:'#121e33',borderRadius:22,padding:18,paddingBottom:10,borderWidth:1,borderColor:'#293952',gap:5},
 tag:{fontSize:12,fontWeight:'800',letterSpacing:1.6},bold:{fontSize:19,fontWeight:'700',color:'#f6f8ff'},
 muted:{fontSize:15,lineHeight:22,color:'#c2cde1'},finished:{textDecorationLine:'line-through',color:'#b3bed0'},
 tap:{minHeight:46,justifyContent:'center'},action:{color:'#ddcaff',fontSize:15,fontWeight:'600'},
 link:{flex:1,minHeight:48,borderRadius:14,backgroundColor:'#202c45',padding:10,alignItems:'center',justifyContent:'center'},
 circle:{borderWidth:2,width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center'},check:{fontSize:21,fontWeight:'900',color:'#101729'}
});
