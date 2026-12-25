import blush from './blush.webp';
import navy from './navy.webp';
import ivory from './ivory.webp';
// Illustrative inputs for the calculator only. These photos aren't a listing or sizing source.
export const samples=[
 [blush,'Blush swing jacket','Coquette','S',94,98],
 [navy,'Midnight swing jacket','Preppy','M',100,104],
 [ivory,'Ivory cap-sleeve jacket','Minimalist','L',106,110]
].map(([photo,title,style,size,bust,waist],i)=>({
 id:'swing-'+i,photo,title,style,size,bust,waist,unit:'cm',kind:'jacket',category:'Outerwear',
 sample:true,preview:true,condition:'Excellent',credits:3,brand:'Sample',tags:[['Vintage'],['Streetwear'],['Clean girl']][i]
}));
