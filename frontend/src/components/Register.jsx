import React,{useState,useEffect} from 'react';
import {supabase} from '../supabaseClient';
import matcha from '../matcha.webp';
import './Closet.css';

const choices={
 brands_interested:['aritzia','urban outfitters','zara','brandy melville','uniqlo','h&m','shein','walmart'],
 styles_aesthetics:['90s archival','clean girl','coquette','minimalist','streetwear','vintage','preppy']
};
export default function Register({onRegisterSuccess,onNavigateToLogin}){
 const [busy,setBusy]=useState(false),[message,say]=useState(''),[show,toggle]=useState(false);
 const [address,setAddress]=useState(''),[wait,setWait]=useState(0);
 const [prefs,setPrefs]=useState({brands_interested:[],styles_aesthetics:[]});
 useEffect(()=>{if(wait){const timer=setTimeout(()=>setWait(wait-1),1000);return ()=>clearTimeout(timer)}},[wait]);
 async function submit(e){
  e.preventDefault();if(busy||wait)return;
  const f=new FormData(e.currentTarget),emailRedirectTo=window.location.origin+'/';
  setBusy(true);say('');
  try{
   if(address){
    const {error}=await supabase.auth.resend({type:'signup',email:address,options:{emailRedirectTo}});
    if(error)throw error;
    say('Confirmation requested. Check your spam folder too.');setWait(60);return;
   }
   const email=f.get('email').trim(),password=f.get('password'),username=f.get('username').trim();
   if(!username)throw Error('Enter a username.');
   if(!/[a-z]/i.test(password)||!/[0-9]/.test(password))throw Error('Include a letter and a number.');
   const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo,
    data:{username,phone:f.get('phone').trim(),...prefs,style_preferences:prefs.styles_aesthetics,avatar_url:null}}});
   if(error)throw error;
   if(data.session)await onRegisterSuccess();
   else{setAddress(email);setWait(60)}
  }catch(err){say(err.message||'Please try again.')}finally{setBusy(false)}
 }
 return <main className="m-page"><div className="m-shell">
 <div className="m-art"><img src={matcha} style={{objectPosition:'50% 59%'}} alt="Olive top with lettuce-edge trim and a cup of matcha"/><span>The campus edit · 02</span></div>
 <form onSubmit={submit}><div className="m-logo">moss.</div>
 {address?<><h1>Check your <i>inbox.</i></h1><p>If your account needs confirmation, follow the link sent to {address}. Already a member? Sign in below.</p></>:<>
 <h1>Join the <i>edit.</i></h1>
 <label>Username<input required autoComplete="username" name="username" maxLength={40}/></label>
 <label>Email<input required type="email" autoComplete="email" name="email"/></label>
 <label>Phone (optional)<input type="tel" autoComplete="tel" name="phone"/></label>
 <label>Password<input required minLength={8} type={show?'text':'password'} autoComplete="new-password" name="password"/></label>
 <div className="m-row"><small>8+ characters, a letter and a number</small><button type="button" onClick={()=>toggle(!show)}>{show?'Hide':'Show'} password</button></div>
 {Object.entries(choices).map(([key,list])=><fieldset key={key}><legend>{key==='brands_interested'?'Favourite brands':'Your style'} (optional)</legend>
 {list.map(value=><button type="button" key={value} className="m-tag" aria-pressed={prefs[key].includes(value)}
 onClick={()=>setPrefs(p=>({...p,[key]:p[key].includes(value)?p[key].filter(x=>x!==value):[...p[key],value]}))}>{value}</button>)}</fieldset>)}</>}
 {message&&<p className="m-note" role="status">{message}</p>}
 <button className="m-cta" disabled={busy||!!wait}>{busy?'One moment…':address?wait?'Resend in '+wait+'s':'Resend confirmation':'Create account'}</button>
 <button type="button" className="m-secondary" onClick={onNavigateToLogin}>Sign in</button>
 </form></div></main>
}
