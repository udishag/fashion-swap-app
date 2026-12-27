// Approximate city centres only. Never collect device coordinates.
export const cities = {
 Toronto:[43.65,-79.38], Kingston:[44.23,-76.49], Mississauga:[43.59,-79.64],
 Brampton:[43.73,-79.76], Hamilton:[43.26,-79.87], Waterloo:[43.46,-80.52],
 Kitchener:[43.45,-80.49], Ottawa:[45.42,-75.69], London:[42.98,-81.25],
 Guelph:[43.54,-80.25], Oshawa:[43.9,-78.86], Markham:[43.86,-79.34],
 Vaughan:[43.84,-79.5], Oakville:[43.45,-79.68], Peterborough:[44.31,-78.32],
 Belleville:[44.16,-77.38], Windsor:[42.32,-83.04], Barrie:[44.39,-79.69],
 Burlington:[43.33,-79.8], Pickering:[43.84,-79.09], Ajax:[43.85,-79.02]
}
export const validCity = x => Object.hasOwn(cities,x) ? x : ''
export function savedCity(id){
 try{return validCity(localStorage.getItem('moss.city.'+id))}catch{return ''}
}
export function saveCity(id,city){
 try{localStorage.setItem('moss.city.'+id,validCity(city))}catch{}
}
// Keep public pickup city with the immutable listing photo, compatible with existing items.
export const photoKey=(city,id,ext)=>'public/'+(validCity(city)?'meet-'+city+'-':'')+id+'.'+ext
export const pickup=url=>validCity(String(url).match(/\/public\/meet-([A-Za-z]+)-/)?.[1])
export function distance(a,b){
 if(!validCity(a)||!validCity(b))return null
 const [x,y]=cities[a], [u,v]=cities[b], r=Math.PI/180
 return Math.round(12742*Math.asin(Math.sqrt(Math.sin((x-u)*r/2)**2+
 Math.cos(x*r)*Math.cos(u*r)*Math.sin((y-v)*r/2)**2)))
}
export function match(score,km){
 if(score==null||score===''||!Number.isFinite(+score))return null
 const factor=km==null?1:Math.max(.05,Math.exp(-Math.max(0,km-15)/55))
 return Math.round(Math.min(100,Math.max(0,+score))*factor)
}
export const tier=km=>km==null?1:km<=50?0:2
