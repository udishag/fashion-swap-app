import {cities,photoKey,savedCity,saveCity} from '../meetup.mjs';
// frontend/src/components/UploadForm.jsx

import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const BRAND_TIERS = {
    'aritzia': 3, 'zara': 3, 'urban outfitters': 3, 'lululemon': 3,
    'brandy melville': 3, 'reformation': 3, 'free people': 3,
    'anthropologie': 3, 'madewell': 3, 'cos': 3, 'oak + fort': 3,
    'alo': 3, 'alo yoga': 3, 'ba&sh': 3, 'sezane': 3,
    'gap': 2, 'garage': 2, 'princess polly': 2, 'american eagle': 2,
    'hollister': 2, 'abercrombie': 2, 'abercrombie & fitch': 2,
    'uniqlo': 2, 'banana republic': 2, 'j.crew': 2, 'everlane': 2,
    'h&m': 1, 'shein': 1, 'thrifted': 1, 'vintage': 1, 'winners': 1,
};
import {analyze} from '../lens.mjs';
import {openStudio} from '../studio.mjs';
import './Closet.css';

const options={
 size:['XXS','XS','S','M','L','XL','PLUS'],
 categoryGender:['Womenswear','Menswear','Unisex'],
 condition:['New with tags','Excellent','Good','Fair']
};
const dimensions=['bust','waist','hips'];
function Photo({label,file,onChange,required=false}){
 const [url,set]=useState('');
 useEffect(()=>{
  if(!file){set('');return}
  const u=URL.createObjectURL(file);set(u);return ()=>URL.revokeObjectURL(u);
 },[file]);
 return <label className="m-drop">{label}
 {url&&<img src={url} alt={label}/>}
 <input required={required} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{onChange(e.target.files[0]);if(!required)e.target.value=''}}/>
 </label>
}
export default function UploadForm({onAddProduct,profile}){
 const [city,setCity]=useState(()=>savedCity(profile.id));
 const [front,setFront]=useState(),[tag,setTag]=useState();
 const suggested=React.useRef({});
 const [fields,update]=useState({}),[note,say]=useState(''),[error,warn]=useState('');
 const [busy,setBusy]=useState('');
 const controller=React.useRef(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 const credits=fields.brand?.trim()?BRAND_TIERS[fields.brand.trim().toLowerCase()]||2:'';
 function bind(key){
  return {value:fields[key]||'',onChange:e=>{const value=e.target.value;update(p=>({...p,[key]:value}))}};
 }
 async function scan(){
  if(!front||busy)return;
  const c=new AbortController();controller.current=c;
  const timer=setTimeout(()=>c.abort(),90000);
  setBusy('scan');say('Reading the photos. This can take a minute.');warn('');
  try{
   const data=await analyze(front,tag,c.signal);
   for(const [key,list] of Object.entries(options)){
    data[key]=list.find(x=>x.toLowerCase()===data[key]?.toLowerCase());
   }
   const prior=suggested.current;suggested.current=data;
   update(prev=>{const next={...prev};
    for(const [key,value] of Object.entries(data))if(value&&(!prev[key]||prev[key]===prior[key]))next[key]=value;
    return next;
   });
   say('Review the suggestions. Check every measurement with a tape before publishing.');
  }catch(e){
   say((c.signal.aborted?'Scan timed out.':e instanceof TypeError?'Could not connect to Lens.':e.message)+' You can still publish. Enter the listing details manually.');
  }finally{clearTimeout(timer);setBusy('')}
 }
 async function publish(e){
  e.preventDefault();if(busy)return;
  if(!front||!fields.title?.trim()||!fields.brand?.trim())return warn('Add a front photo, title and brand.');
  setBusy('save');warn('');
  try{
   const {data,error}=await supabase.auth.getUser();
   if(error||!data?.user)throw Error('Sign in again before publishing.');
   const bucket=supabase.storage.from('item-images');
   const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[front.type];
   if(!ext)throw Error('Use a JPEG, PNG or WebP photo.');
   const {data:photo,error:uploadError}=await bucket.upload(photoKey(city,crypto.randomUUID(),ext),front);
   if(uploadError)throw Error('Photo upload failed. '+uploadError.message);
   const url=bucket.getPublicUrl(photo.path).data.publicUrl;
   const listing={uploaded_by:data.user.id,title:fields.title.trim(),brand:fields.brand.trim().toLowerCase(),
    credits,size:fields.size,category_gender:fields.categoryGender,color:fields.color?.trim().toLowerCase()||'multi',
    condition:fields.condition,cloth_image_url:url,styled_image_url:url,is_mock:false};
   for(const key of dimensions)if(fields[key])listing[key]=Number(fields[key]);
   const {data:row,error:saveError}=await supabase.from('items').insert(listing).select().single();
   if(saveError?.code==='PGRST204' || saveError?.code==='42703'){
    throw Error('A listing field is missing in the database. '+saveError.message);
   }
   if(saveError||!row)throw Error('Could not confirm the listing. Check My closet before retrying. '+(saveError?.message||''));
   if(city)saveCity(data.user.id,city);
   onAddProduct(row);
  }catch(err){warn(err.message||'Check My closet before retrying.')}finally{setBusy('')}
 }
 function select(key,label){
  return <label>{label}<select required {...bind(key)}><option value="">Choose…</option>{options[key].map(x=><option key={x}>{x}</option>)}</select></label>
 }
 return <form className="m-page m-upload" onSubmit={publish}>
 <h1>Curate your <i>closet.</i></h1><p>Add your front photo, title, brand, size, collection and condition. Other members will see your listing. Scanning is optional.</p>
 <fieldset className="m-shell" disabled={!!busy}><div>
 <Photo label="Front photo · required" file={front} required onChange={file=>{setFront(file);say('');setTag(null);const last=suggested.current;suggested.current={};update(p=>Object.fromEntries(Object.entries(p).filter(([k,v])=>last[k]!==v)))}}/>
 <Photo label="Brand tag · optional" file={tag} onChange={setTag}/>
 {tag&&<button type="button" onClick={()=>setTag(null)}>Remove tag</button>}
 <p>Optional · Scan sends both selected photos to Google Gemini via MOSS. Keep personal information out of frame.</p>
 <button type="button" className="m-secondary" disabled={!front} onClick={scan}>{busy==='scan'?'Scanning…':'Scan with MOSS Lens'}</button>
 <div role="status">{note}</div>
 {fields.details&&<p>Scan notes for your review only · {fields.details}</p>}
 </div><div>
 <label>Meetup city · public on this listing
 <select value={city} onChange={e=>setCity(e.target.value)}>
 <option value="">Other / leave unspecified</option>
 {Object.keys(cities).sort().map(c=><option key={c} value={c}>{c}, ON</option>)}
 </select></label>
 <small>Choose a city where you can meet. This also sets your feed preference on this device.</small>
 <label>Item title<input required placeholder="e.g. White graphic tee" {...bind('title')}/></label>
 <div className="m-row"><label>Brand<input required {...bind('brand')}/></label><label>Credits<input readOnly value={credits}/></label></div>
 <div className="m-row">{select('size','Size')}<label>Colour<input {...bind('color')}/></label></div>
 <div className="m-row">{select('categoryGender','Collection')}{select('condition','Condition')}</div>
 <p>Garment measurements · optional</p><small>Enter full circumferences in inches. Double flat widths. Leave unknowns blank.</small>
 <div className="m-row">{dimensions.map(k=><label key={k}>{k} (in)<input type="number" min=".1" max="200" step="0.1" {...bind(k)}/></label>)}</div>
 <button type="button" className="m-secondary" onClick={()=>openStudio({...fields,unit:'in',credits},profile)}>Preview 3D fit</button>
 <small>Approximate shape. Changes in the preview stay there.</small>
 {error&&<p role="alert" className="m-note">{error}</p>}
 <button className="m-cta">{busy==='save'?'Publishing…':'Publish to my closet'}</button>
 </div></fieldset></form>
}
