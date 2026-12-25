import {forgetFit} from './studio.mjs';
import {samples} from './samples.mjs';
import lookbook from './lookbook.jpg';
import React, {createElement as h, lazy, Suspense, useEffect, useState, useRef} from 'react';

import {mountFeed} from './guest.mjs';
import {approved, publicEdit, intent, reviewStatus} from './publicEdit.mjs';

const demo=approved.length===0;
const catalog=demo?samples:publicEdit(approved,[]);
const Member = lazy(()=>import('./MemberApp'));
const Login = lazy(()=>import('./components/Login'));
const Register = lazy(()=>import('./components/Register'));
const Forgot = lazy(()=>import('./components/ForgotPassword'));
const Reset = lazy(()=>import('./components/ResetPassword'));
const key='moss.next.v1';
const clean=()=>({kind:'login'});
function resume() {
  try {
    const x=JSON.parse(sessionStorage.getItem(key));
    if(x && x.until>Date.now()) return intent(x.kind,x.id,catalog);
  }catch{}
  return clean();
}
function remember(next){
  try{
    if(!next) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key,JSON.stringify({...next,until:Date.now()+1800000}));
  }catch{}
}
const frame={padding:'18px 6%',background:'#fcfbf6',color:'#283829',fontFamily:'system-ui'};
const control={cursor:'pointer',padding:'10px 16px',background:'#f4ccd5',color:'#283829',border:0,borderRadius:24};
function Feed({act}){
  const ref=useRef();
  const fn=useRef(act);
  fn.current=act;
  useEffect(()=>mountFeed(ref.current,catalog,(...args)=>fn.current(...args),{sprite:lookbook,demo:false,lookbookOnly:demo}),[]);
  return h('div',{ref});
}

// Re-read via the signed-in client. Never start a chat or spend credits automatically.
function Review({pick,client,userId,close}){
  const [state,set]=useState('loading');
  const item=catalog.find(p=>p.id===pick.id && !p.preview);
  useEffect(()=>{
    let alive=true;
    async function check(){
      try{
        const {data,error}=await client.from('items').select('*').eq('id',pick.id).maybeSingle();
        if(alive) set(error?'unavailable':reviewStatus(data,userId,item));
      }catch{if(alive)set('unavailable')}
    }
    check();
    return ()=>{alive=false};
  },[pick.id,userId,client,item]);
  const ok=state==='review';
  const msg={
    loading:'Checking your piece…',
    own:'You listed this piece. Choose another item to trade.',
    unavailable:'We couldn’t confirm this listing. Please choose another piece.',
    changed:'This listing has changed. Check its latest details in your member feed.',
    review:'You’re signed in. Review this piece in your member feed before drafting a swap.'
  };
  return h('section',{style:frame,'aria-live':'polite'},
    ok && h('img',{src:item.photo,alt:item.title,style:{width:130,borderRadius:12}}),
    ok && h('h2',null,item.title+' · '+item.size+' · '+item.credits+' credits'),
    h('p',null,msg[state]),
    h('button',{style:control,onClick:()=>close(ok?pick.id:null)},ok?'View this piece':'Go to member feed'),
    ok && h('button',{style:{...control,marginLeft:8},onClick:()=>close(null)},'All pieces'));
}
export default function App(){
  const [screen,show]=useState('browse');
  const [client,connect]=useState(null);
  const [member,sign]=useState(null);
  const [pick,choose]=useState(resume);
  const [focus,focusOn]=useState(null);
  const [note,say]=useState('');
  const [failed,fail]=useState(false);
  const recovering=useRef(false);
  const clear=()=>{remember(null);choose(clean());focusOn(null)};
  const back=()=>{clear();show('browse');say('')};
  useEffect(()=>{
    let alive=true,sub;
    async function listen(){
      try{
        const {supabase}=await import('./supabaseClient');
        if(!alive)return;
        connect(supabase);
        sub=supabase.auth.onAuthStateChange((event,session)=>{
          if(!alive)return;
          if(event==='PASSWORD_RECOVERY'){
            recovering.current=true; clear(); sign(null);show('reset');return;
          }
          if(event==='SIGNED_OUT'){forgetFit();
            recovering.current=false;sign(null);back();return;
          }
          if(!recovering.current && session?.user){sign(session.user);remember(null)}
        }).data.subscription;
        const {data,error}=await supabase.auth.getSession();
        if(!alive || recovering.current)return;
        if(error) say('Sign-in needs another try. You can still browse.');
        else if(data.session?.user){sign(data.session.user);remember(null)}
      }catch{if(alive)fail(true)}
    }
    listen();
    return ()=>{alive=false;sub?.unsubscribe()};
  },[]);
  function start(kind,id){
    const next=intent(kind,id,catalog);
    remember(next);choose(next);show('login');
  }
  async function verify(){
    try{
      const {data,error}=await client.auth.getSession();
      if(error || !data.session?.user){say('Check your email to confirm your account, then sign in.');show('login');return}
      if(!recovering.current){sign(data.session.user);remember(null)}
    }catch{say('Sign-in could not finish. Please retry or return to the edit.')}
  }
  function content(){
    if(member && client){
      if(pick.kind==='trade')return h(Review,{pick,client,userId:member.id,close:id=>{
        clear();focusOn(id);
      }});
      return h(Member,{member,key:member.id,guestView:pick.kind==='upload'?'upload':'feed',guestFocus:focus,
        clearGuestFocus:()=>focusOn(null)});
    }
    if(screen==='browse')return h(Feed,{act:start});
    if(failed || !client)return h('section',{style:frame},
      h('p',null,failed?'Sign-in is unavailable. Your edit is still here.':'Connecting…'),
      h('button',{style:control,onClick:back},'Back to the edit'),
      failed && h('button',{style:control,onClick:()=>location.reload()},'Retry'));
    const login=()=>show('login');
    const form=screen==='register'?h(Register,{onRegisterSuccess:verify,onNavigateToLogin:login}):
      screen==='forgot'?h(Forgot,{onNavigateToLogin:login}):
      screen==='reset'?h(Reset,{onNavigateToLogin:async()=>{
        await client.auth.signOut(); recovering.current=false; sign(null);login();
      }}):h(Login,{onLogin:verify,onNavigateToRegister:()=>show('register'),onNavigateToForgot:()=>show('forgot')});
    return h(React.Fragment,null,
      h('div',{style:frame},screen!=='reset' && h('button',{style:control,onClick:back},'← Back to the edit'),
        note && h('p',{role:'status'},note)),form);
  }
  return h(Suspense,{fallback:h('p',{style:frame},'Opening Moss…')},content());
}
