import React,{useState,useEffect} from 'react'
import {supabase} from './supabaseClient'
import './Swaps.css'

const price=n=>n+(Number(n)===1?' credit':' credits')
async function rpc(op,target='',msg=''){
 const {data,error}=await supabase.rpc('moss_swaps',{op,target,msg})
 if(error)throw error
 return data
}
function Pickup({row,act,busy}){
 const [pass,setPass]=useState(null),[now,tick]=useState(Date.now)
 const [digits,type]=useState('')
 const left=pass?Math.max(0,Math.ceil((pass.until-now)/1000)):0
 useEffect(()=>{
   if(!pass)return
   const timer=setInterval(()=>tick(Date.now()),500)
   return ()=>clearInterval(timer)
 },[pass])
 async function display(){
   const start=Date.now()
   const result=await act('pickup_code')
   if(result?.pin){
     tick(Date.now())
     setPass({pin:result.pin,until:start+result.seconds*1000})
   }
 }
 return <div className="pickupPass">
  <strong>In-person pickup · {price(row.cost)} held</strong>
  {row.incoming?<><p>Enter the recipient’s code at handoff. Wait for “Pickup complete” before leaving.</p>
   <form onSubmit={async e=>{
    e.preventDefault()
    if(digits.length===6&&!busy){await act('verify_pickup',digits);type('')}
   }}>
    <input type="text" inputMode="numeric" autoComplete="off" aria-label="Six-digit pickup code" placeholder="000000"
     value={digits} onChange={e=>type(e.target.value.replace(/[^0-9]/g,'').slice(0,6))} disabled={busy}/>
    <button disabled={busy||digits.length!==6}>Verify pickup</button>
   </form></>:<>
   <p>Inspect the item first. Only show this code in person when you’re ready to take it. Entering it releases your credits permanently. Never send it in chat.</p>
   {left>0?<div role="status"><strong className="pickupDigits">{pass.pin}</strong>
    Expires in {Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</div>:
    <button disabled={busy} onClick={display}>{pass?'Get new pickup code':'Show pickup code'}</button>}
  </>}
 </div>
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
     if(alive){if(id&&data.rows.some(r=>r.id===id&&r.state==="completed"))warn("");update(data);show(chat);warn(e=>e.startsWith('Inbox unavailable')?'':e)}
    }catch{if(alive)warn('Inbox unavailable. Refresh before retrying.')}
    if(alive)timer=setTimeout(refresh,6000)
   }
   refresh()
   return ()=>{alive=false;clearTimeout(timer)}
 },[id,version])
 function select(next){confirm(null);clear();show([]);open(next);warn('')}
 async function act(op,msg=''){
  if(busy)return
  lock(true);warn('')
  try{
   const result=await rpc(op,op==='request'?String(piece.id):id,msg)
   if(result?.error){
    warn(({wrong:'Incorrect code. Check all six digits.',expired:'Ask the recipient to show a current code.',locked:'Too many attempts. Wait for the five-minute code to expire and get a new one.'})[result.error]||'Please retry.')
    return false
   }
   if(op==='request')select(result)
   if(op==='report'||op==='block')select('')
   reload(n=>n+1)
   return result
  }catch(e){
   warn(e.code==='23505'?'Already requested. Check your inbox.':e.message==='Insufficient credits'?'You need more credits. List a piece to earn credits when it changes hands.':'Could not confirm this action. Check your inbox before retrying.')
  }finally{lock(false)}
 }
 const [ask,confirm]=useState(null)
 const button=(label,op,question)=>ask?.op===op&&ask.id===id&&ask.state===row?.state?
 <div role="group" aria-label={label} style={{padding:18,background:'#fffaf4',borderRadius:18,marginBlock:12}}>
 <strong>{question}</strong><br/>
 <button disabled={busy} onClick={()=>{confirm(null);act(op)}}>Confirm · {label}</button>
 <button disabled={busy} onClick={()=>confirm(null)}>Go back</button></div>:
 <button disabled={busy} onClick={()=>question?confirm({op,id,state:row?.state}):act(op)}>{label}</button>
 const active=['accepted','held'].includes(row?.state)
 return <section className="swaps">
  <header><h2>Swaps</h2>{box&&<strong>{price(box.balance)} available</strong>}</header>
  {error&&<p role="alert">{error}</p>}
  {piece?<article>
    <h3>{piece.title} · {price(piece.credits)}</h3>
    <p>The owner can accept or decline. Once accepted, chat here and reserve credits before meeting. No cash needed.</p>
    <button disabled={!box||busy} onClick={()=>act('request',String(piece.credits))}>Send request</button>
    <button onClick={()=>select('')} disabled={busy}>Inbox</button>
  </article>:id?<article>
    <button disabled={busy} onClick={()=>select('')}>← All swaps</button>
    {row&&<>
     <h3>{row.title} · {price(row.cost)}</h3>
     <strong>{row.incoming?'Received':'Sent'} · {row.state}</strong>
     {row.state==='pending'&&(row.incoming?<div>{button('Accept','accept','Accept this request and decline the others? The requester will reserve credits next.')}{button('Decline','decline')}</div>:<p>Waiting for the owner to accept.</p>)}
     {row.state==='completed'&&<p role="status">Pickup complete · {price(row.cost)} {row.incoming?'added to your balance':'released to the owner'}.</p>}
     {active&&<>
      <p>Meet in a busy public place. Keep personal details private. Either person can cancel before pickup for a full refund.</p>
      {row.state==='accepted'?(row.incoming?<p>Step 1 of 2 · Waiting for the requester to reserve {price(row.cost)}. Verify pickup will appear here automatically once reserved.</p>:<><p>Step 1 of 2 · Reserve {price(row.cost)} to unlock Show pickup code. The owner only gets paid when they verify your code.</p>{button('Reserve '+price(row.cost),'reserve','Hold these credits until pickup or cancellation?')}</>):
       <Pickup key={row.id} row={row} act={act} busy={busy}/>}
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

