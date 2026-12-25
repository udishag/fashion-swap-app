// Public by design. Only add item records and copies of photos explicitly cleared for public use.
// Keep the photos in frontend/public/edit. Nothing from a private closet belongs in this file.
// Example shape (replace every value before use)
// { id: 'real-item-id', title: 'Denim jacket', brand: 'Vintage', size: 'M',
//   condition: 'Gently worn', style: 'Utility', category: 'Outerwear', credits: 6, photo: '/edit/denim.jpg' }
export const approved = [];

export function publicEdit(rows, looks) {
  const ids = new Set();
  if (!rows.length) return looks.filter(x=>x.clothImage || x.styledImage).map(p=>({
    id: 'look-'+p.id, title:p.title, brand:p.brand, size:p.size, style:p.style || 'Style inspiration',
    category:'Lookbook', photo:p.clothImage || p.styledImage, preview:true
  }));
  return rows.map(row=>{
    const {id,title,brand,size,condition,style,category,credits,photo} = row;
    if (!id || ids.has(String(id)) || !title || !category || !Number.isFinite(credits) ||
        credits<0 || !/^\/edit\/[\w-]+\.(webp|png|jpe?g)$/i.test(photo)) {
      throw Error('Check public item identifiers, photos and credits.');
    }
    ids.add(String(id));
    return {id:String(id),title,brand,size,condition,style:style||'',category,credits,photo,unit:row.unit||'in',bust:row.bust,waist:row.waist,hips:row.hips,kind:row.kind,measured:row.measured===true};
  });
}
export function intent(kind,id,items) {
  if(kind==='trade' && items.some(p=>String(p.id)===String(id) && !p.preview)) return {kind,id:String(id)};
  return {kind:kind==='upload'?'upload':'login'};
}
export function reviewStatus(row,userId,pick) {
  if(!row || !row.uploaded_by || !userId || String(row.id)!==String(pick?.id)) return 'unavailable';
  if(row.uploaded_by===userId) return 'own';
  if(row.available===false || row.is_available===false || row.is_traded===true || row.deleted_at ||
     (row.status && !['available','active','listed'].includes(row.status))) return 'unavailable';
  if(row.title!==pick.title || Number(row.credits)!==pick.credits) return 'changed';
  return 'review';
}
