const render='https://moss-backend-api.onrender.com';
export function apiBase(value){
 const url=String(value||'').trim().replace(/\/+$/,'').replace(/\/api$/,'');
 return /^https:\/\//i.test(url)||import.meta.env?.DEV&&url?url:render;
}
export const scoring=apiBase(import.meta.env?.VITE_ML_API_URL);
const lens=apiBase(import.meta.env?.VITE_VISION_API_URL);
export async function analyze(front,tag,signal){
 const body=new FormData();
 body.append('image_front',front);
 if(tag)body.append('image_back',tag);
 const r=await fetch(lens+'/api/analyze-item',{method:'POST',body,signal});
 if(r.status===503&&(await r.clone().json().catch(()=>null))?.code==='lens_config')throw Error('Lens is not configured yet.');
 if(!r.ok)throw Error(({404:'This server does not have Lens enabled.',413:'Choose photos under 6 MB each.',415:'Use JPEG, PNG or WebP.',429:'Scan limit reached. Try again later.',503:'Lens is starting up. Try again shortly.'})[r.status]||'Lens is unavailable ('+r.status+').');
 const data=await r.json().catch(()=>null);
 if(!data||data.error)throw Error('Lens could not read this photo.');
 const result={};
 for(const k of ['title','brand','color','categoryGender','condition','size','details']){
  const v=data[k];
  if(typeof v==='string'&&v.trim()&&!/^(unknown|n\/a|null)$/i.test(v.trim()))result[k]=v.trim();
 }
 for(const k of ['bust','waist','hips']){
  const v=Number(data.estimated_measurements?.[k]);
  if(v>0&&v<=200)result[k]=String(Math.round(v*10)/10);
 }
 if(!Object.keys(result).length)throw Error('No details detected.');
 return result;
}
