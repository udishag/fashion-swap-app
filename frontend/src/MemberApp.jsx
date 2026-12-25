// Mirrors the member routes of main 90dfe5e. App.jsx owns session and recovery.
import React,{createElement as h,useState,useEffect} from 'react';
import Navbar from './components/Navbar';
import CuratedFeed from './components/CuratedFeed';
import UploadForm from './components/UploadForm';
import ProfileHeader from './components/ProfileHeader';


import {supabase} from './supabaseClient';
import {useUserProfile} from './hooks/useUserProfile';
import {initialMockProducts} from './mockProducts';

export default function MemberApp({member,guestView,guestFocus,clearGuestFocus}){
  const [view,setView]=useState(guestView);
  const [friend,visit]=useState(null);
  const [room,enter]=useState(null);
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
    let live=true;
    async function getItems(){
      try{
        const {data,error}=await supabase.from('items').select('*').order('created_at',{ascending:false});
        if(error)throw error;
        if(live)load(data||[]);
      }catch{if(live)notify('Could not load current listings. Please refresh.')}
      finally{if(live)working(false)}
    }
    getItems();
    return ()=>{live=false};
  },[member.id]);
  const products=items.map(x=>({id:x.id,uploaded_by:x.uploaded_by,title:x.title||'Untitled',
    brand:x.brand||'Unknown',credits:x.credits??0,size:x.size||null,category_gender:x.category_gender||'Womenswear',
    condition:x.condition||null,bust:x.bust,waist:x.waist,hips:x.hips,unit:"in",clothImage:x.cloth_image_url,styledImage:x.styled_image_url,
    style:x.style,is_mock:false})).concat(initialMockProducts||[]);
  const shown=guestFocus?products.filter(p=>!p.is_mock && String(p.id)===guestFocus):products;
  function go(v){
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
  return h('div',{className:'app-shell'},
    h('header',{className:'page-container'},h(Navbar,{setView:go,onLogout:logout})),
    h('main',{className:'page-container',style:{paddingBottom:60}},
      note && h('p',{role:'alert'},note),
      view==='profile' && h(ProfileHeader,{user,products,profileUser:friend,onOpenFriendProfile:visit,
        onStartMessage:()=>notify('Direct messages are unavailable. Draft a swap from the member feed.'),onFitBaselineChange:predict}),
      (view==='shop'||view==='upload') && (busy?h('p',null,'Loading…'):h(UploadForm,{onAddProduct:x=>{load(prev=>[x,...prev]);go('feed')}})),
      view==='feed' && h(React.Fragment,null,
        guestFocus && h('button',{onClick:clearGuestFocus},'← All pieces'),
        busy && h('p',{role:'status'},'Loading…'),
        !busy && !shown.length && h('p',null,'This item is no longer available.'),
        shown.length>0 && h(CuratedFeed,{products:shown,user,currentUserId:member.id,onInitiateTrade:trade,userPredictedSize:predictedSize}),
        null),
      view==='messages' && h('section',{style:{maxWidth:520,margin:'30px auto',padding:24}},
        h('h2',null,'Swap drafts'),
        h('p',null,'Direct messaging is unavailable. Drafts disappear when you leave this page. No messages or credits are sent.'),
        room && h('textarea',{rows:5,style:{width:'100%',margin:'16px 0',padding:12},'aria-label':'Swap draft',defaultValue:'Hi! I’m interested in your '+room.title+'. Would you swap it for …?'}),
        room && h('p',null,'Copy your draft to share with someone you already know.'),
        h('button',{onClick:()=>go('feed')},'Back to pieces'))));
}
