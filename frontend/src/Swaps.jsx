import React,{useState,useEffect} from 'react'
import {supabase} from './supabaseClient'
import './Swaps.css'

async function rpc(op,target='',msg=''){
 const {data,error}=await supabase.rpc('moss_swaps',{op,target,msg})
 if(error)throw error
 return data
}
export default function Swaps({piece,clear}){
 const [box,update]=useState(null),[id,open]=useState(''),[messages,show]=useState([])
 const [busy,lock]=useState(false),[error,warn]=useState(''),[version,reload]=useState(0)
 const row=box?.rows.find(x=>x.id===id)
 useEffect(()=>{
   let alive=true, timer
   async function refresh(){
    try{
     const [data,chat]=await Promise.all([rpc('inbox'),id?rpc('read',id):[]])
     if(alive){update(data);show(chat);warn(e=>e.startsWith('Inbox unavailable')?'':e)}
    }catch{if(alive)warn('Inbox unavailable. Refresh before retrying.')}
    if(alive)timer=setTimeout(refresh,6000)
   }
   refresh()
   return ()=>{alive=false;clearTimeout(timer)}
 },[id,version])
 function select(next){clear();show([]);open(next);warn('')}
 async function act(op,msg=''){
  if(busy)return
  lock(true);warn('')
  try{
   const result=await rpc(op,op==='request'?String(piece.id):id,msg)
   if(op==='request')select(result)
   if(op==='report'||op==='block')select('')
   reload(n=>n+1)
   return true
  }catch(e){
   warn(e.code==='23505'?'Already requested. Check your inbox.':e.message==='Insufficient credits'?'You need more credits. List a piece to earn credits when it changes hands.':'Could not confirm this action. Check your inbox before retrying.')
  }finally{lock(false)}
 }
 const button=(label,op,question)=> <button disabled={busy} onClick={()=>{if(!question||window.confirm(question))act(op)}}>{label}</button>
 const active=['accepted','held'].includes(row?.state)
 return <section className="swaps">
  <header><h2>Swaps</h2>{box&&<strong>{box.balance} credits available</strong>}</header>
  {error&&<p role="alert">{error}</p>}
  {piece?<article>
    <h3>{piece.title} · {piece.credits} credits</h3>
    <p>The owner can accept or decline. Once accepted, chat here and reserve credits before meeting. No cash needed.</p>
    <button disabled={!box||busy} onClick={()=>act('request',String(piece.credits))}>Send request</button>
    <button onClick={()=>select('')} disabled={busy}>Inbox</button>
  </article>:id?<article>
    <button disabled={busy} onClick={()=>select('')}>← All swaps</button>
    {row&&<>
     <h3>{row.title} · {row.cost} credits</h3>
     <strong>{row.incoming?'Received':'Sent'} · {row.state}</strong>
     {row.state==='pending'&&(row.incoming?<div>{button('Accept','accept','Reserve this piece and decline all other requests for it?')}{button('Decline','decline')}</div>:<p>Waiting for the owner to accept.</p>)}
     {active&&<>
      <p>Meet in a busy public place. Keep personal details private. Either person can cancel before pickup for a full refund.</p>
      {row.state==='accepted'?(row.incoming?<p>Wait for the other member to reserve credits.</p>:button('Reserve '+row.cost+' credits','reserve','Hold these credits until pickup or cancellation?')):
       row.incoming?<p>Credits held. Check that the status changes to completed at handoff.</p>:button('Confirm pickup','receive','Have you received the piece? This releases credits to the owner and cannot be undone.')}
     </>}
     {messages.length>0&&<div className="thread" key={id} ref={el=>{if(el&&el.dataset.last!==String(messages.at(-1).seq)){el.scrollTop=el.scrollHeight;el.dataset.last=messages.at(-1).seq}}}>
       {messages.map(m=><p key={m.seq} className={m.mine?'mine':''}><b>{m.mine?'You':row.incoming?'Requester':'Owner'}</b> · {new Date(m.sent).toLocaleString()}<br/>{m.body}</p>)}
     </div>}
     {active&&<form onSubmit={async e=>{e.preventDefault();const input=e.currentTarget.elements.note;if(input.value.trim()&&await act('send',input.value.trim()))input.value=''}}>
       <input name="note" aria-label="Message" placeholder="Plan your swap…" required disabled={busy} maxLength={800}/><button disabled={busy}>Send</button>
     </form>}
     {(active||row.state==='pending')&&button('Cancel swap','cancel','Cancel and return any held credits?')}
     <footer>{button('Block','block','Block this member and cancel this swap?')}{button('Report & block','report','Flag this conversation for review, block this member and cancel this swap?')}</footer>
    </>}
  </article>:<div>
    {box&&!box.rows.length&&<p>Requests you send or receive will appear here.</p>}
    {box?.rows.map(t=><button className="swapRow" key={t.id} onClick={()=>select(t.id)}>
     <strong>{t.title} · {t.cost} cr</strong><br/>{t.incoming?'Incoming':'Outgoing'} · {t.state} · {new Date(t.changed).toLocaleString()}
    </button>)}
  </div>}
 </section>
}
