const zones=['bust','waist','hips'];
const patterns={
  skirt:{label:'Skirt',base:18,allow:[null,2,4]},
  dress:{label:'Dress',base:24,allow:[4,3,4]},
  top:{label:'Top',base:15,allow:[4,3,null]},
  jacket:{label:'Jacket',base:30,allow:[10,8,null]},
  jeans:{label:'Jeans (upper fit)',base:22,allow:[null,2,4]}
};
const conditions={'New with tags':110,'Excellent':100,'Good':80,'Fair':60};
function measure(value,unit='cm'){
  if(typeof value!=='string' && typeof value!=='number')return null;
  if(!['cm','in'].includes(unit))return null;
  const cm=Number(value)*(unit==='in'?2.54:1);
  return Number.isFinite(cm)&&cm>=20&&cm<=300?cm:null;
}
function compare(kind,body,garment,stretch=0){
  const pat=patterns[kind];
  if(!pat||![0,5,10].includes(stretch))throw Error('Select a supported pattern and stretch.');
  return zones.flatMap((zone,i)=>{
    const target=pat.allow[i];
    if(target==null)return [];
    const b=measure(body[zone]),g=measure(garment[zone]);
    if(b==null||g==null)return [{zone,status:'Missing',gap:null}];
    const gap=Math.round((g-b)*10)/10;
    const maxGap=Math.round((g*(1+stretch/100)-b)*10)/10;
    let status=gap<0?(maxGap>=0?'Needs stretch':'Too small'):gap<target?'Close':gap>target+6?'Roomy':'Some room';
    return [{zone,status,gap,maxGap,target}];
  });
}
function value10(kind,condition){
  if(!Object.hasOwnProperty.call(patterns,kind)||!Object.hasOwnProperty.call(conditions,condition))return null;
  return Math.round(patterns[kind].base*conditions[condition]/100);
}
function quote(ask,offers){
  if(!Array.isArray(offers)||offers.length===0||![ask,...offers].every(x=>Number.isSafeInteger(x)&&x>0&&x<10000))throw Error('Check values');
  const gap=ask-offers.reduce((a,b)=>a+b,0);
  return gap===0?'Even exchange':gap>0?'Add '+(gap/10).toFixed(1)+' cr to your side':'Ask for '+(-gap/10).toFixed(1)+' cr back';
}
function inferKind(s){
  s=String(s).toLowerCase();
  if(/jean|pant|trouser/.test(s))return 'jeans';
  if(/skirt|mini|micro/.test(s)&&!s.includes('dress'))return 'skirt';
  if(/dress/.test(s))return 'dress';
  if(/jacket|moto|coat|blazer|hoodie/.test(s))return 'jacket';
  if(/blouse|top|shirt|bando|tee|sweater|cami|tank/.test(s))return 'top';
  return '';
}

// A 3D tailor's form. Coordinates are cm, y increases downward from the collar.
// Ellipse perimeter approximation, ring interpolation and orthographic projection.
// Garment surface follows a collision envelope. No fabric solver or implied body scan.
function axes(perimeter,ratio){
  const a=perimeter/(Math.PI*(3*(1+ratio)-Math.sqrt((3+ratio)*(1+3*ratio))));
  return [a,a*ratio];
}
function layer(rows,y){
  let i=1;
  while(i<rows.length-1 && rows[i][0]<y)i++;
  const [y0,a,b]=rows[i-1], [y1,c,d]=rows[i];
  const f=Math.max(0,Math.min(1,(y-y0)/(y1-y0)));
  return [a+(c-a)*f,b+(d-b)*f];
}
function drawForm(canvas,{kind,body,garment,angle,colour,report}){
  const ctx=canvas.getContext('2d'),W=420,H=474;
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.clearRect(0,0,W,H);
  const pi=Math.PI,r=angle*pi/180;
  const lower=kind==='skirt'||kind==='jeans',long=kind==='dress';
  const [b,w,h]=[body.bust,body.waist,body.hips];
  // An unmeasured station outside the pattern only defines the display stand.
  const chest=b||w*1.18,hip=h||w*1.24;
  const form=[[-7,5.3,5.3],[-2,5.3,5.3],[0,7,6],[4,chest*.188,8.3],[7,chest*.19,8.8],
    [12,...axes(chest*.95,.69)],[19,...axes(chest,.74)],[24,...axes(chest*.97,.75)],
    [32,...axes(.42*chest+.58*w,.74)],[39,...axes(w,.74)],[43,...axes(w*1.025,.73)],
    [51,...axes(.36*w+.64*hip,.72)],[59,...axes(hip,.71)],[65,...axes(hip*.99,.72)],[67,hip*.16,hip*.116]];
  const c=garment.bust,t=garment.waist,g=garment.hips;
  let cloth=lower?[]:[[0.3,7.8,6.7],[4,Math.max(c*.186,chest*.19)+.6,9],[8,c*.186,10],
    [13,...axes(c*.965,.72)],[19,...axes(c,.74)],[25,...axes(c*.99,.74)]];
  cloth.push([39,...axes(t,.74)],[42,...axes(t*1.03,.74)]);
  if(lower||long){
    cloth.push([59,...axes(g,.71)]);
    if(kind==='jeans')cloth.push([68,...axes(g*.99,.72)]);
    else cloth.push([long?91:77,...axes(g*(long?1.47:1.3),.73)]);
  }else cloth.push([kind==='jacket'?53:48,...axes(t*1.14,.76)]);
  const end=cloth[cloth.length-1][0];
  const scale=Math.min(3.62,141/Math.max(...[...form,...cloth].map(row=>row[1])));
  function project(x,y,z){let a=x*Math.cos(r)+z*Math.sin(r),d=z*Math.cos(r)-x*Math.sin(r);return [210+a*scale,233+scale*(y-46+d*.105),d]}
  function path(pts,fill,stroke,width=1){
    ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function ellipse(y,rx,ry,col){
    ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(210,project(0,y,0)[1],rx*scale,ry*scale,0,0,pi*2);ctx.fill();
  }
  ellipse(106,28,3.5,'#4b382816');ellipse(104,16,2.6,'#695339');ellipse(103.4,16,2.3,'#bc9256');
  const gold=ctx.createLinearGradient(202,0,218,0);
  ['#775235','#e5c481','#997444','#61472c'].forEach((c,i)=>gold.addColorStop(i/3,c));
  ctx.fillStyle=gold;ctx.fillRect(205,project(0,-9,0)[1],10,112*scale);
  ellipse(102,4,1,gold);
  const step=pi/40;
  function surface(rows,wear){
    let start=rows[0][0],stop=rows[rows.length-1][0];
    function vertex(a,y){
      const [A,B]=layer(rows,y),[F,G]=layer(form,y);
      let x=A,z=B,yy=y;
      if(wear){
        const wave=(long||kind==='skirt')?Math.max(0,(y-48)/(end-48)):0;
        const ripple=wave*(1.7*Math.cos(14*a)+.45*Math.sin(22*a));
        if(!lower&&y<12)yy+=Math.max(0,8*Math.cos(a)**6)*(1-y/12)*(Math.cos(a)>0?1:.34);
        x=Math.max(A+ripple,y<=67?F+.45:0);
        z=Math.max(B+ripple,y<=67?G+.45:0);
        yy+=wave*.5*Math.cos(14*a);
      }
      return project(x*Math.sin(a),yy,z*Math.cos(a));
    }
    // Paint visible surface strips from back to front, with a fixed studio light.
    const strips=[];
    for(let j=0;j<80;j++){
      const a=j*step,v=a+step*.5+r;
      if(Math.cos(v)<-.04)continue;
      strips.push([a,Math.cos(v)]);
    }
    strips.sort((a,b)=>a[1]-b[1]);
    for(let [a] of strips){
      let left=vertex(a,start),right=vertex(a+step,start);
      for(let y=start;y<stop;y+=1.5){
        const next=Math.min(stop,y+1.5),l=vertex(a,next),q=vertex(a+step,next);
        const phi=a+r+step/2;
        const pleat=wear&&(kind==='skirt'||long)?Math.max(0,(y-48)/(end-48))*.115*Math.sin(a*14):0;
        const light=.81+.185*Math.cos(phi+.48)+pleat+Math.sin(y*.18)*.018;
        const rgb=wear?colour:[216,202,178],tone='rgb('+rgb.map(k=>Math.min(255,Math.round(k*light))).join(',')+')';
        path([left,right,q,l],tone,tone,.86);
        left=l;right=q;
      }
    }
    function seam(y,col,width=1){
      const line=[];for(let j=-20;j<=20;j++)line.push(vertex(j*step-r,y));
      path(line,null,col,width);
    }
    for(const a of (wear?[-.93,.93,0,pi]:[0,pi,-1.56,1.56])){
      if(Math.cos(a+r)<0)continue;
      const line=[];for(let i=start;i<stop;i++)line.push(vertex(a,i));
      path(line,null,wear?'#371b1b46':'#75604566',a===0&&kind==='jacket'?2.8:1);
    }
    seam(stop-.35,'#39221765',1.3);seam(start,'#3e251867',1.5);
    if(wear){
      seam(stop-1.35,'#fff9eb99');
      if(lower||long){seam(39.3,'#45282666',1);seam(42,'#43281d65',1.2)}
      if(!lower && !long && Math.cos(r)>.1){
        for(let y=13;y<stop-2;y+=6){let [x,v]=vertex(0,y);ctx.fillStyle='#e2c995';ctx.beginPath();ctx.arc(x,v,2.1,0,2*pi);ctx.fill()}
      }
    }
  }
  surface(form,false);
  ellipse(-7,5.5,1.1,'#986f40');ellipse(-7.6,5.5,1.05,'#dbbf8d');ellipse(-10,2.15,2.55,gold);
  surface(cloth,true);
  ctx.font='bold 11px Arial';ctx.textAlign='left';
  for(const row of report){
    const y={bust:19,waist:39,hips:59}[row.zone],v=project(0,y,0)[1];
    const a=Math.max(layer(cloth,y)[0],layer(form,y)[0]);
    const x=210+scale*a, colour=row.gap<0?'#993d32':'#41563b';
    path([[x,v],[356,v]],null,colour,.8);ctx.fillStyle=colour;ctx.beginPath();ctx.arc(x,v,3,0,pi*2);ctx.fill();
    ctx.fillText(row.zone.toUpperCase(),361,v+4);
  }
}


let remembered=null;
export function forgetFit(){remembered=null}
export function openStudio(item={},profile={},tab='fit'){
 const demo=!!item.sample;
 const host=document.createElement('div');document.body.appendChild(host);
 const root=host.attachShadow({mode:'open'});
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const options=(obj,label)=>Object.keys(obj).map(k=>'<option value="'+k+'">'+(label?obj[k].label:k)+'</option>').join('');
 const types=options(patterns,true),wear=options(conditions,false);
 root.innerHTML=`<style>
 *{box-sizing:border-box}dialog{width:934px;max-width:96vw;max-height:94vh;background:#fcfbf6;border:0;color:#283728;padding:0;border-radius:24px;margin:auto;font:14px/1.46 Arial,sans-serif;box-shadow:0 24px 80px #18271740}
 dialog::backdrop{background:#172b1cd1}
 button,input,select{font:inherit;cursor:pointer;color:inherit;border:1px solid #cdd1c4;border-radius:14px;padding:9px 12px;background:#fffef9;min-width:0}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #9c584e}
 button:hover{border-color:#34472e}
 h1,h2,h3,p{margin:0}h1,h2{font:normal 36px/1.12 Georgia,serif;letter-spacing:-.04em}h2{font-size:26px}
 h3,.cap{font-size:10px;text-transform:uppercase;letter-spacing:.115em;font-weight:bold;color:#606e53}
 header,.row,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:9px}
 header{padding:21px 26px 17px;border-bottom:1px solid #d6d8cd}
 .word{font:400 38px/1 Georgia;color:#52643e;letter-spacing:-.045em;margin-right:13px}
 nav{background:#efeee5;border-radius:28px;padding:4px;display:flex}
 nav button{background:transparent;border:0;border-radius:24px;padding:9px 17px}
 button[aria-pressed=true],.dark{background:#354b33;color:white}
 #close{border-radius:50%;height:39px;width:39px;font-size:24px;padding:0}
 .box{display:grid;grid-template-columns:45% 55%;align-items:stretch}
 .stage{position:relative;padding:18px;background:radial-gradient(ellipse at 55% 36%,#fffdfa,#edeadd 95%);min-width:0}
 canvas{display:block;width:100%;max-height:425px;object-fit:contain;cursor:grab;touch-action:pan-y;user-select:none}
 canvas:active{cursor:grabbing}.stage .row{justify-content:center}
 #turn{padding:0;max-width:52%;accent-color:#4f623c}
 .controls{padding:22px 28px;min-width:0}
 .muted,small{font-size:12px;line-height:1.4;color:#5e685a;display:block}
 .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0}
 select{width:100%;background:#f5f4ed;font-size:13px;margin-top:3px}
 .inputs{display:grid;grid-template-columns:1fr 1fr 1fr 1.25fr;align-items:center;gap:6px;margin-top:8px;font-size:13px}
 input[type=number]{max-width:100%;padding:8px 7px;cursor:text}
 .metric{font-size:12px;font-weight:bold;text-align:center;line-height:1.3}
 .metric span{display:block;font-weight:400}
 .risk{color:#963d32}.note{background:#e9eddf;border-radius:13px;padding:12px;margin:13px 0;font-size:13px}
 .note.risk{background:#f9e4de}
 .tools{flex-wrap:wrap;display:flex;align-items:center;gap:12px;margin:12px 0}
 .tools button+button{margin-left:10px}.tools button{padding:2px 0;background:none;border:0;border-bottom:1px solid currentColor;border-radius:0;font-size:12px}
 .sub{margin-top:6px;color:#68715d;font-size:12px}
 .tag{background:#f6d0d8;border-radius:20px;display:inline-block;padding:6px 12px;font-size:11px;font-weight:bold}
 #swap{padding:27px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
 .card{padding:20px;border:1px solid #dedfd5;border-radius:18px;background:#f3f1e8}
 .card:nth-child(2){background:#f8e8eb}.card select{background:#fffef9}
 .price{font:34px Georgia;margin-top:14px}
 .formula{font-size:12px;margin-top:5px}.big{background:#354b33;color:#fffdf6;border-radius:16px;padding:22px;margin:14px 0}
 #extra label{display:block;margin-top:12px}.extra{margin-top:16px}button[hidden],[hidden]{display:none!important}
 @media(max-width:720px){dialog{max-height:96vh;border-radius:18px}header{padding:10px;position:sticky;top:0;background:#fcfbf6;z-index:3}nav button{font-size:12px;padding:7px 10px}.word{font-size:26px;margin:0}.box,.pair{display:block}
 .stage{padding:10px}.stage canvas{height:230px}.controls,#swap{padding:14px}.card{padding:14px;margin:9px 0}
 #close{width:30px;height:30px;font-size:19px}.opts{margin:10px 0}h1{font-size:27px}.inputs{font-size:12px}.controls select{padding:7px}.inputs input{width:100%}.price{font-size:25px}.stage .row button{font-size:12px;padding:6px 10px}}
 </style>
 <dialog aria-label="Moss fitting room and trade calculator">
 <header><span class="word">moss.</span><nav><button id="fitBtn">3D fit</button><button id="swapBtn">Fair trade</button></nav><button id="close" aria-label="Close studio">×</button></header>
 <section class="box" id="fit">
 <div class="stage"><div class="row"><span class="tag" id="origin"></span></div>
 <canvas width="840" height="948" role="img" aria-label="Rotatable dress form. Measurements and fit details appear in the table."></canvas>
 <div class="row"><button id="front">Front</button><input type="range" min="-180" max="180" step="1" value="-14" id="turn" aria-label="Rotate in degrees"><button id="side">Side</button></div>
 <p class="sub" style="text-align:center">Drag to rotate · Schematic silhouette</p></div>
 <div class="controls"><div class="cap">The fitting room</div><h1 id="name"></h1>
 <p class="sub">Use full circumferences. Double a flat width measured across a closed garment.</p>
 <div class="opts"><label>Pattern<select id="kind"><option value="">Choose a cut</option>${types}</select></label><label>Stretch allowance<select id="stretch"><option value="0">None assumed</option><option value="5">5% · light</option><option value="10">10% · flexible</option></select></label></div>
 <div class="row"><h3>Measurements</h3><select style="width:auto;margin:0" id="units" aria-label="Measurement unit"><option>cm</option><option>in</option></select></div>
 <div class="inputs"><b>Zone</b><b>You</b><b>Piece</b><b style="text-align:center">Room</b></div>
 ${zones.map(z=>'<div class="inputs" id="row'+z+'"><span style="text-transform:capitalize">'+z+'</span>'+['body','piece'].map(t=>'<input inputmode="decimal" type="number" step="any" placeholder="—" aria-label="'+t+' '+z+'" id="'+t+z+'">').join('')+'<div class="metric"></div></div>').join('')}
 <div class="tools"><button id="keep">Reuse in this tab</button><button id="clear">Clear mine</button><button id="reset">Restore piece</button></div>
 <div class="note" id="summary" role="status"></div>
 <small id="source"></small><small style="margin-top:8px">Estimates use garment minus body. The form shows the space needed, even if the fabric cannot stretch that far. Length, sleeves and exact drape are unverified. Reuse lasts until refresh or sign-out. Clear mine removes the saved fit.</small>
 </div></section>
 <section id="swap" hidden>
 <div class="cap">Moss exchange · pilot values</div><h1>Does the swap add up?</h1>
 <p class="sub">Compare suggested values. Adjust the cut and condition on each side.</p>
 <div class="pair">${['Their piece','Your offer'].map((title,i)=>'<section class="card"><h2>'+title+'</h2><p class="sub" id="label'+i+'"></p><div class="opts"><label>Cut<select id="k'+i+'">'+types+'</select></label><label>Condition<select id="c'+i+'">'+wear+'</select></label></div><div class="formula" id="f'+i+'"></div>'+(i?'<button class="extra" id="add">+ Bundle a second piece</button><div id="extra" hidden><div class="opts"><label>Second cut<select id="k2">'+types+'</select></label><label>Condition<select id="c2">'+wear+'</select></label></div><div class="formula" id="f2"></div></div>':'')+'<div class="price" id="p'+i+'"></div></section>').join('')}</div>
 <div class="big" role="status"><h2 id="balance"></h2><p id="math"></p></div>
 <p>Check for stains, wear and repairs together. If either person disagrees, change the bundle or decline.</p>
 <p class="sub">Example policy · Excellent is the baseline. New with tags adds 10%, good takes off 20%, and fair takes off 40%. Rounded to 0.1 credit. Brand, size, member status and personal measurements have no effect. No balances, messages or listings are changed.</p>
 </section></dialog>`;
 const dialog=$('dialog'),canvas=$('canvas'),kind=$('#kind'),unit=$('#units'),turn=$('#turn');
 const initial=item.kind||inferKind(item.title),data=item.measurements||item,original={},body={},piece={};
 kind.value=initial;
 const get=(k)=>$(k).value, set=(k,v)=>{$(k).textContent=v};
 set('#name',item.title||'Your piece');set('#origin',remembered?'Saved fit · this tab':demo?'Sample measurements':'Fit estimate');
 set('#source',demo?'Fictional example. Change the numbers to compare your own piece.':item.measured?'Seller-marked measurements. Confirm the tape readings before trading.':'Listing values may be estimates. Verify them with the seller before relying on this comparison.');
 for(let z of zones){
   body[z]=remembered ? remembered[z] : measure(profile[z],profile.unit||'in');
   original[z]=piece[z]=measure(data[z],item.unit||'in');
 }
 const reference={XXS:[76,58,84],XS:[81,63,89],S:[86,68,94],M:[91,73,99],L:[99,81,107],XL:[107,89,115]}[item.size]
 if(!demo&&Array.isArray(reference)&&(item.category_gender||item.categoryGender)==='Womenswear'){
  const estimate=document.createElement('button')
  estimate.textContent='Try a sample '+item.size+' fit'
  estimate.onclick=()=>{
    if(!kind.value){set('#source','Select a cut first.');return}
    zones.forEach((z,i)=>{
      const ease=patterns[kind.value].allow[i]
      if(ease!==null&&piece[z]==null)piece[z]=reference[i]+ease
    })
    set('#source','Illustrative size and cut only. Blank garment values use generic estimates. These are not brand measurements. Restore piece to undo.')
    populate();render()
  }
  $('#reset').after(estimate)
 }
 function populate(){
   for(let z of zones)for(let [t,d] of [['body',body],['piece',piece]])$('#'+t+z).value=d[z]==null?'':+(d[z]/(unit.value==='in'?2.54:1)).toFixed(2);
 }
 const palette={skirt:[222,152,163],top:[246,231,209],jacket:[118,81,63],jeans:[74,100,128],dress:[239,202,111]};
 function render(){
   let k=kind.value,rows=k?compare(k,body,piece,+get('#stretch')):[];
   for(let z of zones){
     let row=$('#row'+z),entry=rows.find(x=>x.zone===z);row.hidden=!entry;
     if(!entry)continue;
     let el=row.querySelector('.metric');el.textContent=entry.status;el.className='metric'+(entry.gap<0?' risk':'');
     if(entry.gap!=null){const span=document.createElement('span');span.textContent=(entry.gap>0?'+':'')+(entry.gap/(unit.value==='in'?2.54:1)).toFixed(1)+' '+unit.value;el.append(span)}
   }
   const missing=rows.some(x=>x.gap==null),red=rows.filter(x=>x.gap<0);
   $('#summary').className='note'+(red.length?' risk':'');
   set('#summary',!k?'Choose a cut to start.':missing?'Enter the missing measurements. No fit estimate is available for blank or invalid fields.':red.length?'Check '+red.map(x=>x.zone).join(' and ')+'. '+(red.some(x=>x.maxGap<0)?'The piece is smaller even with the selected stretch.':'It needs stretch to reach these measurements.'):rows.some(x=>x.status==='Close')?'Close fit. Check movement and fabric before swapping.':'This piece has extra room at the measured points. Compare it with a favourite you own.');
   if(!k||missing){
    const c=canvas.getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,420,474);c.fillStyle='#516449';c.font='24px Georgia';c.textAlign='center';c.fillText('Waiting for measurements',210,236);return;
   }
   const b={...body},g={...piece};
   for(let z of zones)if(!rows.some(x=>x.zone===z)){b[z]=null;g[z]=null}
   drawForm(canvas,{kind:k,body:b,garment:g,angle:+turn.value,colour:palette[k],report:rows});
 }
 for(let z of zones)for(let [t,d] of [['body',body],['piece',piece]]){
   let el=$('#'+t+z);el.oninput=()=>{d[z]=measure(el.value,unit.value);if(t==='body')set('#keep','Reuse in this tab');render()};
 }
 $('#stretch').onchange=render;
 kind.onchange=()=>{if(kind.value)$('#k0').value=kind.value;render();balance()};
 unit.onchange=()=>{populate();render()};
 $('#keep').onclick=()=>{remembered={...body};set('#keep','Saved for this tab')};
 $('#clear').onclick=()=>{forgetFit();set('#keep','Reuse in this tab');set('#origin','Enter measurements');for(let z of zones)body[z]=null;populate();render()};
 $('#reset').onclick=()=>{Object.assign(piece,original);populate();render()};
 turn.oninput=render;$('#front').onclick=()=>{turn.value=0;render()};$('#side').onclick=()=>{turn.value=90;render()};
 let drag=null;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,+turn.value]};
 canvas.onpointermove=e=>{if(drag){turn.value=((drag[1]+(e.clientX-drag[0])*.9+180)%360+360)%360-180;render()}};
 canvas.onlostpointercapture=()=>{drag=null};
 let bundle=false;
 set('#label0',(item.title||'Selected piece')+(!demo&&item.credits?' · listed at '+item.credits+' cr':''));
 set('#label1','Start with any item from your closet.');
 $('#k0').value=initial||'dress';$('#k1').value='top';$('#k2').value='top';
 for(let i=0;i<3;i++)$('#c'+i).value=i===0&&Object.prototype.hasOwnProperty.call(conditions,item.condition)?item.condition:'Excellent';
 function balance(){
   const values=[0,1,2].map(i=>{
    const k=get('#k'+i),c=get('#c'+i),v=value10(k,c);
    set('#f'+i,(patterns[k].base/10).toFixed(1)+' base × '+conditions[c]+'% = '+(v/10).toFixed(1)+' cr');
    return v;
   });
   const other=values[0],mine=values[1]+(bundle?values[2]:0);
   set('#p0',(other/10).toFixed(1)+' cr');set('#p1',(mine/10).toFixed(1)+' cr');
   set('#balance',quote(other,bundle?values.slice(1):[values[1]]));
   set('#math','Their value '+(other/10).toFixed(1)+' cr · Your value '+(mine/10).toFixed(1)+' cr');
 }
 all('#swap select').forEach(e=>e.onchange=balance);
 $('#add').onclick=()=>{bundle=!bundle;$('#extra').hidden=!bundle;set('#add',bundle?'− Remove second piece':'+ Bundle a second piece');balance()};
 function choose(t){for(let k of ['fit','swap']){$('#'+k).hidden=t!==k;$('#'+k+'Btn').setAttribute('aria-pressed',String(t===k))}dialog.scrollTop=0}
 $('#fitBtn').onclick=()=>choose('fit');$('#swapBtn').onclick=()=>choose('swap');
 $('#close').onclick=()=>dialog.close();dialog.onclose=()=>host.remove();
 choose(tab);populate();render();balance();dialog.showModal();
 return host;
}

export {compare,measure,quote,value10,axes};


