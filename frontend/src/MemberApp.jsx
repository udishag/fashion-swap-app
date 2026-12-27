import {pickup} from './meetup.mjs';
// Mirrors the member routes of main 90dfe5e. App.jsx owns session and recovery.
import React,{createElement as h,useState,useEffect,useRef} from 'react';
import {openStudio} from './studio.mjs';
import Navbar from './components/Navbar';
import {mountFeed} from './guest.mjs';
import {samples} from './samples.mjs';
import {useMossScores} from './hooks/useMossScores';
import UploadForm from './components/UploadForm';
import ProfileHeader from './components/ProfileHeader';


import {supabase} from './supabaseClient';
import {useUserProfile} from './hooks/useUserProfile';

function MemberFeed({products,user,act,rack}){
 const host=useRef(null), latest=useRef(null);
 const {scores,getScore}=useMossScores({items:products,user});
 latest.current={act,user,getScore};
 const key=JSON.stringify(products);
 useEffect(()=>{
   const pieces=products.map(p=>({...p,id:String(p.id),owned:p.uploaded_by===user.id,
    photo:p.clothImage||p.styledImage,style:p.style||'',category:'Member pieces',
    score:latest.current.getScore(p.id)?.match_pct}));
   return mountFeed(host.current,[...samples,...pieces],(...args)=>latest.current.act(...args),
     {member:user.id,profile:latest.current.user,rack});
 },[key,user.id,user.bust,user.waist,user.hips,JSON.stringify(scores)]);
 return h('div',{ref:host});
}


export default function MemberApp({member,guestView,guestFocus,clearGuestFocus}){
  const [rack,setRack]=useState(false);
  const [view,setView]=useState(guestView);
  const [friend,visit]=useState(null);
  const [room,enter]=useState(null);
  const generation=useRef(0);
  const [items,load]=useState([]);
  const [busy,working]=useState(true);
  const [note,notify]=useState('');
  const [predictedSize,predict]=useState(()=>{
    try{return localStorage.getItem('moss_predicted_size') || 'S'}catch{return 'S'}
  });
  const {profile}=useUserProfile(member.id);
  const user={email:member.email,id:member.id,
    brands_interested:profile?.brands_interested??[],style_preferences:profile?.style_preferences??[],
    has_premium:profile?.has_premium??false,uploaded_brands:profile?.uploaded_brands??[],
    lat:profile?.lat,lon:profile?.lon,bust:profile?.bust,waist:profile?.waist,hips:profile?.hips,
    body_scan_url:profile?.body_scan_url};
  useEffect(()=>{
    let live=true, reading=false;
    async function getItems(){
      if(reading)return;
      reading=true;
      const version=generation.current;
      try{
        const {data,error}=await supabase.from('items').select('*').order('created_at',{ascending:false});
        if(error)throw error;
        if(live&&version===generation.current){
          load(data||[]);
          notify(n=>n.startsWith('Could not load current listings')?'':n);
        }
      }catch{if(live)notify('Could not load current listings. Please refresh.')}
      finally{reading=false;if(live)working(false)}
    }
    getItems();
    const refresh=()=>{if(document.visibilityState==='visible'&&view==='feed')getItems()};
    const timer=view==='feed'?window.setInterval(refresh,30000):null;
    document.addEventListener('visibilitychange',refresh);
    return ()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)};
  },[member.id,view]);
  const products=items.map(x=>({id:x.id,uploaded_by:x.uploaded_by,title:x.title||'Untitled',
    brand:x.brand||'Unknown',credits:x.credits??0,size:x.size||null,category_gender:x.category_gender||'Womenswear',
    condition:x.condition||null,bust:x.bust,waist:x.waist,hips:x.hips,unit:"in",clothImage:x.cloth_image_url,styledImage:x.styled_image_url,
    city:pickup(x.cloth_image_url),style:x.style,is_mock:false}));
  const shown=guestFocus?products.filter(p=>!p.is_mock && String(p.id)===guestFocus):products;
  function go(v){
    if(v==='feed')setRack(false);
    if(v==='profile')visit(null);
    notify('');clearGuestFocus();setView(v);
  }
  async function logout(){
    try{
      const {error}=await supabase.auth.signOut();
      if(error)throw error;
    }catch{notify('Sign-out did not complete. Try again.')}
  }
  function trade(p){
    if(!p.uploaded_by || p.uploaded_by===member.id || p.is_mock){
      notify('Choose a piece from another member.');return;
    }
    enter(p);go('messages'); window.scrollTo(0,0);
  }
  async function act(kind,p){

    if(kind==='logout')return logout();
    if(kind==='draft')return trade(p);
    if(kind==='remove'){
      if(p.uploaded_by!==member.id || !window.confirm('Remove this listing from your closet?'))return;
      try{
        const {data,error}=await supabase.from('items').delete().eq('id',p.id).eq('uploaded_by',member.id).select('id');
        if(error || !data?.length)throw Error();
        generation.current++;
        load(prev=>prev.filter(x=>String(x.id)!==p.id));
      }catch{notify('Could not confirm removal. Refresh and retry.')}
      return;
    }
    go(kind);
  }
  if(view==='feed')return h(React.Fragment,null,
    note && h('p',{role:'alert'},note),
    h(MemberFeed,{products:shown,user,act,rack:rack||!!guestFocus}));
  return h('div',{className:'app-shell'},
    h('header',{className:'page-container'},h(Navbar,{setView:go,onLogout:logout})),
    h('main',{className:'page-container',style:{paddingBottom:60}},
      note && h('p',{role:'alert'},note),
      view==='profile' && !friend && h('section',{className:'m-page m-upload'},
        h('h2',null,'My closet'),
        busy?'Loading…':!products.some(p=>p.uploaded_by===member.id)?'No pieces yet. List your first piece to get started.':
        h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(145px,1fr))',gap:18}},
          products.filter(p=>p.uploaded_by===member.id).map(p=>h('article',{key:p.id},
           h('img',{src:p.clothImage||p.styledImage,alt:p.title,loading:'lazy',style:{width:'100%',aspectRatio:'4/5',objectFit:'cover',borderRadius:14}}),
           h('div',null,p.title),h('button',{onClick:()=>openStudio(p,user)},'Preview 3D fit')))),
        h('button',{className:'m-secondary',onClick:()=>{go('feed');setRack(true)}},'Browse member pieces')),
      view==='profile' && h(ProfileHeader,{user,products,profileUser:friend,onOpenFriendProfile:visit,
        onStartMessage:()=>notify('Direct messages are unavailable. Draft a swap from the member feed.'),onFitBaselineChange:predict}),
      (view==='shop'||view==='upload') && (busy?h('p',null,'Loading…'):h(UploadForm,{profile:user,onAddProduct:x=>{load(prev=>[x,...prev]);go('profile');notify('Published · '+x.title);window.scrollTo(0,0)}})),
      view==='messages' && h('section',{style:{maxWidth:520,margin:'30px auto',padding:24}},
        h('h2',null,'Swap drafts'),
        h('p',null,'Direct messaging is unavailable. Drafts disappear when you leave this page. No messages or credits are sent.'),
        room && h('textarea',{rows:5,style:{width:'100%',margin:'16px 0',padding:12},'aria-label':'Swap draft',defaultValue:'Hi! I’m interested in your '+room.title+'. Would you swap it for …?'}),
        room && h('p',null,'Copy your draft to share with someone you already know.'),
        h('button',{onClick:()=>go('feed')},'Back to pieces'))));
}

