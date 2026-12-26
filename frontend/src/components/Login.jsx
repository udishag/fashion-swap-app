import React,{useState} from 'react';
import {supabase} from '../supabaseClient';
import './Closet.css';
import teal from '../teal.webp';
export default function Login({onLogin,onNavigateToRegister,onNavigateToForgot}){
 const [busy,setBusy]=useState(false),[message,say]=useState(''),[show,toggle]=useState(false);
 async function login(e){
  e.preventDefault();if(busy)return;
  const f=new FormData(e.currentTarget);setBusy(true);say('');
  try{
   const {error,data}=await supabase.auth.signInWithPassword({email:f.get('email').trim(),password:f.get('password')});
   if(error)throw error;
   await onLogin(data.user);
  }catch(err){say(err.message||'Sign-in failed. Please try again.')}finally{setBusy(false)}
 }
 return <main className="m-page"><div className="m-shell">
 <div className="m-art"><img src={teal} style={{objectPosition:'50% 46%'}} alt="Turquoise cardigan, brown shoulder bag and white eyelet skirt"/><span>The campus edit · 01</span></div>
 <form onSubmit={login}><div className="m-logo">moss.</div><h1>Welcome <i>back.</i></h1>
 <p>Sign in to see member pieces and list your own.</p>
 <label>Email<input required type="email" autoComplete="email" name="email"/></label>
 <label>Password<input required type={show?'text':'password'} autoComplete="current-password" name="password"/></label>
 <div className="m-row"><button type="button" onClick={()=>toggle(!show)}>{show?'Hide':'Show'} password</button><button type="button" onClick={onNavigateToForgot}>Forgot password?</button></div>
 {message&&<p role="alert" className="m-note">{message}</p>}
 <button className="m-cta" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
 <button className="m-secondary" type="button" onClick={onNavigateToRegister}>Create an account</button>
 </form></div></main>
}
