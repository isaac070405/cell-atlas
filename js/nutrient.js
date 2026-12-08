// Nutrient fate: the villus map, enterocyte views, gut hormone flows and body model, drawn as SVG into one container.
// Text and numbers sit in data/nutrient-fate.json; styles in css/nutrient.css. mount() builds the tab rows and returns show(id).
const cite=s=>s.replace(/\{(\d+)\}/g,(m,n)=>`<a href="https://doi.org/${REFDOI[n-1]}" target="_blank" rel="noopener">[${n}]</a>`);
let FROM=null,CUR='villus';
const NS='http://www.w3.org/2000/svg';
function el(tag,attrs,parent,txt){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(txt!==undefined)e.textContent=txt;if(parent)parent.appendChild(e);return e}
function arrow(g,x1,y1,x2,y2,color,dash){
  const a=Math.atan2(y2-y1,x2-x1),s=8,ex=x2-Math.cos(a)*s*0.6,ey=y2-Math.sin(a)*s*0.6;
  el('line',{x1,y1,x2:ex,y2:ey,stroke:color,'stroke-width':2.2,'stroke-dasharray':dash||'none'},g);
  const p=[[x2,y2],[x2-s*Math.cos(a-0.45),y2-s*Math.sin(a-0.45)],[x2-s*Math.cos(a+0.45),y2-s*Math.sin(a+0.45)]];
  el('polygon',{points:p.map(q=>q.join(',')).join(' '),fill:color},g);
}
const SHAPE={glucose:'hex',gal:'hex',fructose:'pent',glycerol:'bar',fa:'lipid',va:'dia',vd:'dia',ve:'dia',vk:'dia',aan:'tri',aap:'tri',aac:'tri',aaa:'tri',h2o:'drop',b1:'sq',b2:'sq',b3:'sq',b5:'sq',b6:'sq',b7:'sq',b9:'sq',b12:'sq',vc:'sq'};
function solute(g,x,y,nut,s){
  const N=NUT[nut]||{f:'#ddd',l:'#888'},st={fill:N.f,stroke:N.l,'stroke-width':1.3},k=SHAPE[nut]||'circle',P=a=>a.map(p=>p.join(',')).join(' ');
  if(k==='hex')el('polygon',{points:P([0,1,2,3,4,5].map(i=>[x+s*Math.cos(i*Math.PI/3),y+s*Math.sin(i*Math.PI/3)])),...st},g);
  else if(k==='pent')el('polygon',{points:P([0,1,2,3,4].map(i=>[x+s*Math.sin(i*2*Math.PI/5),y-s*Math.cos(i*2*Math.PI/5)])),...st},g);
  else if(k==='sq')el('rect',{x:x-s*.8,y:y-s*.8,width:s*1.6,height:s*1.6,rx:s*.12,...st},g);
  else if(k==='bar')el('rect',{x:x-s*.38,y:y-s*.9,width:s*.76,height:s*1.8,rx:s*.38,...st},g);
  else if(k==='tri')el('polygon',{points:P([[x,y-s],[x+s*.95,y+s*.8],[x-s*.95,y+s*.8]]),...st},g);
  else if(k==='dia')el('polygon',{points:P([[x,y-s],[x+s,y],[x,y+s],[x-s,y]]),...st},g);
  else if(k==='lipid')el('rect',{x:x-s*1.3,y:y-s*.55,width:s*2.6,height:s*1.1,rx:s*.55,...st},g);
  else if(k==='drop')el('path',{d:`M${x} ${y-s} Q${x+s} ${y+s*.1} ${x} ${y+s} Q${x-s} ${y+s*.1} ${x} ${y-s} Z`,...st},g);
  else el('circle',{cx:x,cy:y,r:s*.85,...st},g);
}

// ---- solute icons (lumen) and visual keys ----
const ION={na:['Na⁺',102,180],k:['K⁺',138,220],cl:['Cl⁻',181,100],ca:['Ca²⁺',100,180],mg:['Mg²⁺',72,150],zn:['Zn²⁺',74,135],cu:['Cu⁺',77,135],fe:['Fe²⁺',78,140],io:['I⁻',220,140],se:['Se',198,115],hco3:['HCO₃⁻',156,null],pi:['H₂PO₄⁻',200,null]};
const ISC=0.14;
const AAC={y:['#F2D14B','#B8941A'],b:['#6A9BE0','#2F5FA8'],r:['#E06B6B','#A83232'],g:['#6FBF73','#3C7A47']};
function tri(g,x,y,s,o){
  o=o||{};const [f,l]=AAC[o.c||'y'],hw=(o.wide?1.3:.95)*s,up=(o.tall?1.3:1)*s,dn=.8*s;
  const pts=o.inv?[[x,y+up],[x+hw,y-dn],[x-hw,y-dn]]:o.right?[[x-s,y+dn],[x+s,y+dn],[x-s,y-up*.9]]:[[x,y-up],[x+hw,y+dn],[x-hw,y+dn]];
  const at={points:pts.map(q=>q.join(',')).join(' '),fill:o.hollow?(o.light?'#FFF6C9':'none'):o.stripe?'url(#aastripe)':f,stroke:l,'stroke-width':o.thick?3.2:1.4};
  if(o.rot)at.transform=`rotate(${o.rot} ${x} ${y})`;
  const e=el('polygon',at,g);
  if(o.fuse)el('polygon',{points:[[x+s*1.5,y-up],[x+hw+s*1.5,y+dn],[x-hw+s*1.5,y+dn]].map(q=>q.join(',')).join(' '),fill:f,stroke:l,'stroke-width':1.4},g);
  if(o.line)el('line',{x1:x-s*.3,y1:y+dn*.2,x2:x+s*.3,y2:y+dn*.2,stroke:l,'stroke-width':1.4},g);
  if(o.dot)el('circle',{cx:x+hw*.9+(o.fuse?s*1.5:0),cy:y-up*.5,r:3,fill:AAC.g[0],stroke:AAC.g[1]},g);
  if(o.tip)el('circle',{cx:x,cy:y-up,r:3.4,fill:AAC.g[0],stroke:AAC.g[1]},g);
  if(o.t)el('text',{x:x+(o.fuse?s*.75:0),y:y+(o.inv?-s*.1:s*.35),'text-anchor':'middle','font-size':Math.max(8,s*.62),'font-weight':700,fill:o.tc||'#1d2a33'},g,o.t);
  return e;
}
function ionCircle(g,x,y,nut,dash){
  const I=ION[nut],N=NUT[nut],r=I[1]*ISC;
  el('circle',{cx:x,cy:y,r,fill:N.f,stroke:N.l,'stroke-width':1.6},g);
  const L=I[0].length;el('text',{x:x,y:y+3.4,'text-anchor':'middle','font-size':Math.max(7.5,Math.min(12,r*1.5/Math.max(2,L*.55))),'font-weight':700,fill:'#1d2a33'},g,I[0]);
  return r;
}
// draws two icons for a column nutrient, returns the half-height of the row
function soluteIcons(g,cx,cy,nut,vert){
  const P=(dx,dy)=>vert?[cx+dy,cy+dx]:[cx+dx,cy+dy],at=(dx,dy,f)=>{const q=P(dx,dy);f(q[0],q[1]);};
  const one=(dx,dy,k,sz)=>at(dx,dy,(x,y)=>solute(g,x,y,k,sz)),T=(dx,dy,o)=>at(dx,dy,(x,y)=>tri(g,x,y,o.s,o));
  if(ION[nut]){const r=ION[nut][1]*ISC,dx=r+5;at(-dx,0,(x,y)=>ionCircle(g,x,y,nut));at(dx,0,(x,y)=>ionCircle(g,x,y,nut));return r;}
  switch(nut){
    case 'glucose':one(-17,0,'glucose',14);one(17,0,'gal',14);return 14;
    case 'fructose':one(-17,0,'fructose',14);one(17,0,'fructose',14);return 14;
    case 'glycerol':one(-12,0,'glycerol',13);one(12,0,'glycerol',13);return 13;
    case 'fa':one(0,-8,'fa',9);one(0,8,'fa',9);return 17;
    case 'h2o':one(-14,0,'h2o',13);one(14,0,'h2o',13);return 13;
    case 'aan':T(-18,0,{s:13,c:'y'});T(18,0,{s:10,c:'g',hollow:1,t:'δ',tc:AAC.g[1]});return 14;
    case 'aap':T(-18,0,{s:12,c:'y'});{const a=P(-5,3),b=P(7,3);el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'var(--ink2)','stroke-width':2.4},g);}T(18,0,{s:12,c:'g',hollow:1,t:'δ',tc:AAC.g[1]});return 14;
    case 'aac':T(-18,0,{s:14,c:'b',t:'+',tc:'#fff'});T(18,0,{s:14,c:'b',t:'+',tc:'#fff'});return 14;
    case 'aaa':T(-18,0,{s:14,c:'r',inv:1,t:'−',tc:'#fff'});T(18,0,{s:14,c:'r',inv:1,t:'−',tc:'#fff'});return 14;
  }
  if(SHAPE[nut]==='sq'||SHAPE[nut]==='dia'){const sz=SHAPE[nut]==='dia'?15:12;one(-18,0,nut,sz);one(18,0,nut,sz);return sz;}
  one(-14,0,nut,11);one(14,0,nut,11);return 11;
}
function sIcon(g,x,y,c,sz){if(ION[c]){const N=NUT[c];el('circle',{cx:x,cy:y,r:ION[c][1]*0.07,fill:N.f,stroke:N.l,'stroke-width':1.3},g);}else solute(g,x,y,c,sz);}
function keyItems(items,title,note,per,RH){
  per=per||8;RH=RH||86;const lo=RH>100?60:44,rows=Math.ceil(items.length/per),W=1000,cw=W/per,H=60+rows*RH+(note?46:10);
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':title});
  el('rect',{x:0,y:0,width:W,height:H,fill:'var(--bg)'},svg);
  el('text',{x:16,y:26,'font-size':13,'font-weight':600,fill:'var(--ink)'},svg,title);
  items.forEach((it,i)=>{const c=i%per,r=(i/per)|0,x=cw*c+cw/2,y=72+r*RH;it.draw(svg,x,y);el('text',{x,y:y+lo,'text-anchor':'middle','font-size':10.5,fill:'var(--ink2)'},svg,it.t);if(it.t2)el('text',{x,y:y+lo+13,'text-anchor':'middle','font-size':9.5,fill:'var(--ink2)'},svg,it.t2);});
  if(note)note.split('|').forEach((t,k)=>el('text',{x:16,y:H-26+k*14,'font-size':10.5,fill:'var(--ink2)'},svg,t));
  return svg;
}
function drawKey(d){
  const p=PARENT[d.id]||d.parent||d.id,sh=(n,s)=>(g,x,y)=>solute(g,x,y,n,s);
  if(p==='carb-lipid')return keyItems([
    {t:'Glucose',t2:'hexagon',draw:sh('glucose',15)},{t:'Galactose',t2:'hexagon, other colour',draw:sh('gal',15)},{t:'Fructose',t2:'pentagon',draw:sh('fructose',15)},
    {t:'Fatty acid',t2:'rounded bar',draw:(g,x,y)=>solute(g,x,y,'fa',10)},{t:'Glycerol',t2:'short bar (not in brief)',draw:sh('glycerol',14)},{t:'Water',t2:'drop',draw:sh('h2o',14)}],
    'Visual key: carbohydrates and lipids','Glucose and galactose share SGLT1, so each column shows one of each colour.',6);
  if(p==='vitamins'){const W=['b1','b2','b3','b5','b6','b7','b9','b12','vc'],Lp=['va','vd','ve','vk'],nm={b1:'B1',b2:'B2',b3:'B3',b5:'B5',b6:'B6',b7:'B7',b9:'B9 folate',b12:'B12',vc:'C',va:'A',vd:'D',ve:'E',vk:'K'};
    return keyItems(W.map(n=>({t:'Vitamin '+nm[n],t2:'square',draw:sh(n,12)})).concat(Lp.map(n=>({t:'Vitamin '+nm[n],t2:'rhombus',draw:sh(n,15)}))),
      'Visual key: square = water-soluble vitamin, rhombus = lipid-soluble vitamin',null,7);}
  if(p==='minerals'){const ks=Object.keys(ION).sort((a,b)=>ION[a][1]-ION[b][1]);
    return keyItems(ks.map(n=>({t:ION[n][0]+'  '+ION[n][1]+' pm',t2:ION[n][2]?'atom '+ION[n][2]+' pm (dashed)':'no parent atom',draw:(g,x,y)=>{const a=ION[n][2];if(a)el('circle',{cx:x,cy:y,r:a*ISC,fill:'none',stroke:'var(--ink2)','stroke-width':1.2,'stroke-dasharray':'3 3'},g);ionCircle(g,x,y,n);}})),
      'Visual key: solid circle, radius proportional to ion radius',
      'Ion radii: Shannon (1976), six-coordinate. Neutral atom radii: Slater (1964). Standard text, not checked on PubMed.|Cations are smaller than their parent atom (fewer shells, more nuclear pull per electron). Anions are larger. Se, H₂PO₄⁻ and HCO₃⁻ are approximate (?).',6,124);}
  if(p==='amino-acids')return drawAAKey();
  return null;
}
function drawAAKey(){
  const W=1000,svg=el('svg',{viewBox:'0 0 1000 720',role:'img','aria-label':'Visual key for amino acids'});
  const defs=el('defs',{},svg),pt=el('pattern',{id:'aastripe',width:6,height:6,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},defs);
  el('rect',{width:6,height:6,fill:'#DDF0DD'},pt);el('line',{x1:0,y1:0,x2:0,y2:6,stroke:AAC.g[0],'stroke-width':3},pt);
  el('rect',{x:0,y:0,width:W,height:720,fill:'var(--bg)'},svg);
  const T=(x,y,t,sz,w,fill)=>el('text',{x,y,'font-size':sz||10.5,'font-weight':w||400,fill:fill||'var(--ink2)'},svg,t);
  T(16,24,'Visual key for amino acids',13,600,'var(--ink)');
  [['Colour and fill','Yellow solid: hydrophobic. Blue solid with +: basic. Red inverted ▼ with −: acidic. Green hollow or striped with δ: polar uncharged.'],
   ['Size','Tiny (1 carbon or H), small, medium, large (bulky chains and rings).'],
   ['Border and marks','Thick border: aromatic ring. Fused ▲▲: tryptophan. Tilted ▶: branched chain. Right angle ◢: proline. S or S–S: sulfur or disulfide.']].forEach(([h,t],i)=>{T(16,46+i*16,h+': ',10.5,600,'var(--ink)');T(130,46+i*16,t);});
  const G=[
   ['1 Hydrophobic / nonpolar',0,[['Gly','Glycine','Tiny hollow light yellow ▲','No side chain (–H)',{s:7,hollow:1,light:1}],['Ala','Alanine','Small solid yellow ▲','Methyl group',{s:10}],['Val','Valine','Medium tilted ▶','Branched V-shaped chain',{s:13,rot:90}],['Leu','Leucine','Large tilted ▶','Longer branched chain',{s:17,rot:90}],['Ile','Isoleucine','Large tilted ▶ with inner line','Asymmetric isomer of Leu',{s:17,rot:90,line:1}],['Met','Methionine','Large solid ▲ labelled S','Sulfur-containing chain',{s:17,t:'S'}],['Pro','Proline','Medium right-angle ◢ on backbone','Ring locked to backbone',{s:13,right:1}]]],
   ['2 Aromatic (thick border)',0,[['Phe','Phenylalanine','Large thick-border yellow ▲','Single hydrophobic ring',{s:17,thick:1}],['Trp','Tryptophan','Extra large fused ▲▲ + green dot','Fused double ring, polar N',{s:15,fuse:1,dot:1}],['Tyr','Tyrosine','Large thick-border ▲ + green tip','Ring with polar –OH',{s:17,thick:1,tip:1}]]],
   ['3 Positively charged / basic',1,[['Lys','Lysine','Large tall blue ▲ with +','Long chain, + amine',{c:'b',s:16,tall:1,t:'+',tc:'#fff'}],['Arg','Arginine','Extra large wide blue ▲ with +','Guanidinium group',{c:'b',s:20,wide:1,t:'+',tc:'#fff'}],['His','Histidine','Medium thick-border blue ▲ with (+)','Aromatic ring, partly charged',{c:'b',s:13,thick:1,t:'(+)',tc:'#fff'}]]],
   ['4 Negatively charged / acidic',1,[['Asp','Aspartate','Medium inverted red ▼ with −','Shorter acidic chain',{c:'r',s:13,inv:1,t:'−',tc:'#fff'}],['Glu','Glutamate','Large inverted red ▼ with −','Longer acidic chain',{c:'r',s:17,inv:1,t:'−',tc:'#fff'}]]],
   ['5 Polar uncharged (hollow or striped)',1,[['Ser','Serine','Small striped green ▲','Polar –OH',{c:'g',s:10,stripe:1}],['Thr','Threonine','Medium tilted striped ▶','Branched, polar –OH',{c:'g',s:13,stripe:1,rot:90}],['Cys','Cysteine','Small green ▲ labelled SH','Disulfide partner (S–S)',{c:'g',s:10,hollow:1,t:'SH',tc:AAC.g[1]}],['Asn','Asparagine','Medium hollow green ▲','Amide of Asp',{c:'g',s:13,hollow:1,t:'δ',tc:AAC.g[1]}],['Gln','Glutamine','Large hollow green ▲','Amide of Glu',{c:'g',s:17,hollow:1,t:'δ',tc:AAC.g[1]}]]]];
  const colY=[100,100];
  G.forEach(([h,col,rows])=>{
    const x0=col?520:16;let y=colY[col];
    T(x0,y,h,12,600,'var(--ink)');y+=14;
    rows.forEach(([code,name,desc,feat,o])=>{
      const cy=y+24;tri(svg,x0+34,cy,o.s,o);
      T(x0+78,cy-4,name+' ('+code+')',11,600,'var(--ink)');T(x0+78,cy+10,desc+'. '+feat+'.',10);
      y+=48;});
    colY[col]=y+14;
  });
  T(16,704,'Amino acid classes in the cells: yellow ▲ plus green hollow ▲ = neutral, linked pair = di- or tripeptide, blue ▲ + = cationic, red ▼ − = anionic. Key supplied by the course author, not from a cited paper.',10);
  return svg;
}
function glyphKind(b){
  const t=(b.n+' '+b.t).toLowerCase();
  if(b.n.trim().startsWith('?'))return 'unknown';
  if(b.c==='ves')return 'vesicle';
  if(b.c==='enz')return 'enzyme';
  if(b.c==='pri')return 'pump';
  if(b.c==='sec')return /exchang|antiport|exporter/.test(t)?'antiporter':'symporter';
  if(/diffusion|lipid bilayer/.test(t))return 'diffusion';
  if(/channel|aqua|aqp|pore/.test(t))return 'channel';
  return 'carrier';
}
function glyph(g,x,y,kind,cls,nut,side){
  const sc=`var(--${cls})`,A=side==='a',cf=A?'var(--lumen)':'var(--cell)',bf=A?'var(--cell)':'var(--lamina)';
  const S={fill:'var(--box)',stroke:sc,'stroke-width':2};
  const cleft=(x0,top)=>{const yy=top?y-17:y+17,tip=top?y-3:y+3;el('path',{d:`M${x0-9} ${yy} L${x0} ${tip} L${x0+9} ${yy} Z`,fill:top?cf:bf,stroke:sc,'stroke-width':1.6},g);};
  const ion=(cx0,cy0)=>el('circle',{cx:cx0,cy:cy0,r:3.4,fill:'var(--box)',stroke:sc,'stroke-width':1.4},g);
  if(kind==='channel'){
    el('rect',{x:x-24,y:y-17,width:14,height:34,rx:4,...S},g);el('rect',{x:x+10,y:y-17,width:14,height:34,rx:4,...S},g);
    solute(g,x,y-28,nut,5);el('line',{x1:x,y1:y-20,x2:x,y2:y+12,stroke:sc,'stroke-width':1.6,'stroke-dasharray':'3 3'},g);
  }else if(kind==='diffusion'){
    solute(g,x,y-24,nut,5.5);el('line',{x1:x,y1:y-14,x2:x,y2:y+16,stroke:sc,'stroke-width':1.8,'stroke-dasharray':'4 3'},g);
    el('polygon',{points:`${x-4},${y+13} ${x+4},${y+13} ${x},${y+20}`,fill:sc},g);
  }else if(kind==='carrier'){
    el('rect',{x:x-21,y:y-17,width:42,height:34,rx:10,...S},g);cleft(x,true);solute(g,x,y-11,nut,4.5);
    el('path',{d:`M${x-27} ${y-6} a7 7 0 1 0 1 12`,stroke:sc,'stroke-width':1.3,fill:'none'},g);
  }else if(kind==='symporter'){
    el('rect',{x:x-26,y:y-17,width:52,height:34,rx:10,...S},g);cleft(x-11,true);cleft(x+11,true);solute(g,x-11,y-11,nut,4);ion(x+11,y-11);
  }else if(kind==='antiporter'){
    el('rect',{x:x-26,y:y-17,width:52,height:34,rx:10,...S},g);cleft(x-11,true);cleft(x+11,false);solute(g,x-11,y-11,nut,4);ion(x+11,y+11);
  }else if(kind==='pump'){
    el('rect',{x:x-21,y:y-17,width:42,height:34,rx:10,...S},g);cleft(x,true);solute(g,x,y-11,nut,4.5);
    if(A){cleft(x,false);el('text',{x,y:y+14,'text-anchor':'middle','font-size':6.5,'font-weight':700,fill:sc},g,'ATP');}
    else{el('rect',{x:x-34,y:y-36,width:24,height:12,rx:5,fill:'var(--box)',stroke:sc,'stroke-width':1.4},g);el('text',{x:x-22,y:y-27,'text-anchor':'middle','font-size':7.5,'font-weight':700,fill:sc},g,'ATP');}
  }else if(kind==='vesicle'){
    const vy=A?y+24:y-24;
    el('path',{d:A?`M${x-5} ${y+3} Q${x-5} ${y+11} ${x-9} ${y+14} M${x+5} ${y+3} Q${x+5} ${y+11} ${x+9} ${y+14}`:`M${x-5} ${y-3} Q${x-5} ${y-11} ${x-9} ${y-14} M${x+5} ${y-3} Q${x+5} ${y-11} ${x+9} ${y-14}`,stroke:sc,'stroke-width':1.6,fill:'none'},g);
    el('circle',{cx:x,cy:vy,r:14,...S},g);
    solute(g,x-5,vy-2,nut,3.4);solute(g,x+5,vy-3,nut,3.4);solute(g,x,vy+5,nut,3.4);
  }else if(kind==='enzyme'){
    el('rect',{x:x-18,y:y-14,width:36,height:28,rx:6,...S},g);cleft(x,true);solute(g,x,y-9,nut,4);
    el('path',{d:`M${x-8} ${y+6} l4 4 l4 -4 l4 4 l4 -4`,stroke:sc,'stroke-width':1.4,fill:'none'},g);
  }else{
    el('rect',{x:x-20,y:y-16,width:40,height:32,rx:8,fill:'var(--box)',stroke:sc,'stroke-width':2,'stroke-dasharray':'4 3'},g);
    el('text',{x,y:y+6,'text-anchor':'middle','font-size':16,'font-weight':700,fill:'var(--ink2)'},g,'?');
  }
}
function wedge(g,x,y,cls){
  if(cls==='ves'||cls==='enz')return;
  const wide=cls==='pas'?'top':'bottom',px=x+40;
  el('polygon',{points:wide==='top'?`${px-5},${y-12} ${px+5},${y-12} ${px},${y+12}`:`${px},${y-12} ${px+5},${y+12} ${px-5},${y+12}`,fill:'var(--ink2)',opacity:.5},g);
}
function labelBox(g,cx,y,b,aux){
  const col=`var(--${b.c})`;
  el('rect',{x:cx-59,y,width:118,height:38,rx:8,fill:'var(--box)',stroke:col,'stroke-width':2,'stroke-dasharray':aux?'5 3':'none'},g);
  el('text',{x:cx,y:y+16,'text-anchor':'middle','font-size':12,'font-weight':600,fill:'var(--ink)'},g,b.n);
  el('text',{x:cx,y:y+30,'text-anchor':'middle','font-size':b.t.length>20?8.5:9.5,fill:'var(--ink2)'},g,b.t);
}
function bilayer(g,xa,xb,y){
  let h='',t='';
  for(let x=xa;x<=xb;x+=7){h+=`M${x} ${y-4}h.1M${x} ${y+4}h.1`;t+=`M${x} ${y-2}V${y+2}`;}
  el('path',{d:h,stroke:'var(--ink2)','stroke-width':4,'stroke-linecap':'round',opacity:.55,fill:'none'},g);
  el('path',{d:t,stroke:'var(--ink2)','stroke-width':1,opacity:.4,fill:'none'},g);
}
function microvilli(g,xa,xb,fill){
  let web='M'+xa+' 152';
  for(let x=xa;x<xb;x+=17)web+=' q8.5 -3 17 0';
  el('path',{d:web,stroke:'var(--ves)','stroke-width':1,fill:'none',opacity:.7,'stroke-dasharray':'3 2'},g);
  for(let x=xa+8;x<xb-8;x+=17){
    el('path',{d:`M${x-4} 109 q-1.5 -4 0 -7 M${x} 108 q0 -4 0 -8 M${x+4} 109 q1.5 -4 0 -7`,stroke:'var(--ves)','stroke-width':.9,fill:'none',opacity:.6},g);
    el('path',{d:`M${x-6} 140 V120 A6 6 0 0 1 ${x+6} 120 V140`,fill,stroke:'var(--ink2)','stroke-width':1},g);
    el('line',{x1:x,y1:118,x2:x,y2:154,stroke:'var(--pri)','stroke-width':1.6,opacity:.8},g);
    el('path',{d:`M${x-2} 126 L${x-5} 123 M${x+2} 126 L${x+5} 123 M${x-2} 134 L${x-5} 131 M${x+2} 134 L${x+5} 131`,stroke:'var(--sec)','stroke-width':.8,fill:'none',opacity:.8},g);
  }
}
function cellShape(g,x0,x1,fill,nucX){
  const w=x1-x0,r=Math.min(60,w/3);
  el('path',{d:`M${x0} 140 H${x1} V${420} Q${x1} 478 ${x1-r} 478 H${x0+r} Q${x0} 478 ${x0} 420 Z`,fill,stroke:'var(--ink2)','stroke-width':1.2},g);
  if(nucX!=null)el('ellipse',{cx:nucX,cy:410,rx:70,ry:44,fill:'var(--nuc)',stroke:'var(--ink2)','stroke-width':1},g);
  microvilli(g,x0+6,x1-6,fill);
}
function glyphLegend(){
  const svg=el('svg',{viewBox:'0 0 1000 126',role:'img','aria-label':'Transport protein symbols'});
  svg.style.cssText='flex:0 0 100%;width:100%;min-width:0;max-width:1000px;height:auto;margin-top:10px';
  const L=[['channel','pas','Channel'],['carrier','pas','Carrier (uniporter)'],['symporter','sec','Symporter'],['antiporter','sec','Antiporter'],['pump','pri','ATP pump'],['vesicle','ves','Vesicle fusion'],['enzyme','enz','Enzyme']];
  L.forEach(([k,c,t],i)=>{
    const x=62+i*128;
    el('rect',{x:x-56,y:6,width:112,height:44,fill:'var(--lumen)'},svg);el('rect',{x:x-56,y:50,width:112,height:44,fill:'var(--cell)'},svg);
    bilayer(svg,x-54,x+54,50);glyph(svg,x,50,k,c,'glucose','a');
    el('text',{x,y:102,'text-anchor':'middle','font-size':11,fill:'var(--ink2)'},svg,t);
  });
  el('text',{x:4,y:121,'font-size':10.5,fill:'var(--ink2)'},svg,'Lumen above, cytoplasm below. The grey wedge widens toward the higher concentration: passive proteins move solute down it, active ones against it.');
  return svg;
}

function box(g,cx,y,b,aux){
  const w=118,h=46,x=cx-w/2,col=`var(--${b.c})`;
  el('rect',{x,y,width:w,height:h,rx:9,fill:'var(--box)',stroke:col,'stroke-width':2.4,'stroke-dasharray':aux?'5 3':'none'},g);
  const tn=el('text',{x:cx,y:y+19,'text-anchor':'middle','font-size':12.5,'font-weight':600,fill:'var(--ink)'},g,b.n);
  if(b.t.length>20)el('text',{x:cx,y:y+34,'text-anchor':'middle','font-size':9,fill:'var(--ink2)'},g,b.t);
  else el('text',{x:cx,y:y+34,'text-anchor':'middle','font-size':10,fill:'var(--ink2)'},g,b.t);
}
function boxXs(n,cx){return n===1?[cx]:[cx-62,cx+62]}

function wrapLabel(s,max){
  if(s.length<=max)return [s];
  const m=s.length/2;let best=-1;
  for(let i=0;i<s.length;i++)if(s[i]===' '&&(best<0||Math.abs(i-m)<Math.abs(best-m)))best=i;
  return best<0?[s]:[s.slice(0,best),s.slice(best+1)];
}
function isRight(d){const p=PARENT[d.id]||d.parent||d.id;return p==='vitamins'||p==='minerals';}
function draw(d){return isRight(d)?drawH(d):drawV(d);}
function drawH(d){
  const n=d.cols.length,CW=268,M=d.margin||60,X0=M,GAP=36;
  const cells=[];{let x=M;for(let k=0;k<Math.ceil(n/2);k++){const m=Math.min(2,n-2*k),sg=n===1;cells.push({x0:x,x1:x+(sg?2:m)*CW,m:sg?2:m,single:sg});x+=(sg?2:m)*CW+GAP;}}
  const X1=cells[cells.length-1].x1,Hs=X1+M,W=1245;
  const XM1=330,XM2=881,XA=781,XB=224,XT=545,XI=965,CHX=1015,TW=92,BMX=128;
  const syn=Array.isArray(d.synergy)?d.synergy:(d.synergy?[d.synergy]:[]);
  const svg=el('svg',{viewBox:`0 0 ${W} ${Hs}`,role:'img','aria-label':d.title+' absorption in an enterocyte, lumen on the right'});
  el('rect',{x:0,y:0,width:W,height:Hs,fill:'var(--bg)'},svg);
  el('rect',{x:0,y:0,width:XM1+8,height:Hs,fill:'var(--lamina)'},svg);
  el('rect',{x:XM2+27,y:0,width:W-XM2-27,height:Hs,fill:'var(--lumen)'},svg);
  const CX=d.cols.map((_,i)=>cells[i>>1].single?cells[0].x0+CW:cells[i>>1].x0+CW*((i&1)+.5));
  const cellPath=(y0,y1,fill)=>{const r=Math.min(60,(y1-y0)/3);el('path',{d:`M${XM2} ${y0} V${y1} H${XM1+r} Q${XM1} ${y1} ${XM1} ${y1-r} V${y0+r} Q${XM1} ${y0} ${XM1+r} ${y0} Z`,fill,stroke:'var(--ink2)','stroke-width':1.2},svg);};
  const spans=[[-60,X0-GAP,'var(--cell2)',X0/2-6],[X1+GAP,Hs+60,'var(--cell2)',X1+M/2+6]];
  cells.forEach(c=>spans.push([c.x0,c.x1,'var(--cell)',null]));
  spans.forEach(([a,b,f,nx])=>{cellPath(a,b,f);if(nx!=null)el('ellipse',{cx:XM1+68,cy:nx,rx:44,ry:70,fill:'var(--nuc)',stroke:'var(--ink2)','stroke-width':1},svg);});
  const gA=el('g',{transform:`translate(${XM2+141} 0) rotate(90)`},svg),gB=el('g',{transform:`translate(${XM1+478} 0) rotate(90)`},svg);
  spans.forEach(([a,b,f])=>microvilli(gA,a+6,b-6,f));
  cells.forEach(c=>{bilayer(gA,c.x0+4,c.x1-4,140);bilayer(gB,c.x0+62,c.x1-62,478);});
  cells.forEach(c=>el('ellipse',{cx:XM1+68,cy:c.single?c.x0+85:c.m===2?c.x0+CW:c.x0+62,rx:42,ry:c.single?55:c.m===2?60:50,fill:'var(--nuc)',stroke:'var(--ink2)','stroke-width':1},svg));
  for(let k=0;k<=cells.length;k++)el('rect',{x:XM2-9,y:(k<cells.length?cells[k].x0-GAP/2:X1+GAP/2)-5,width:14,height:10,rx:2,fill:'var(--ink2)'},svg);
  el('path',{d:`M${BMX} 0 V${Hs}`,stroke:'var(--ink2)','stroke-width':1.5,'stroke-dasharray':'8 4',fill:'none'},svg);
  const lbl=(x,y,t,a)=>el('text',{x,y,'font-size':10.5,fill:'var(--ink2)','text-anchor':a||'start','letter-spacing':'.06em'},svg,t);
  lbl(8,16,'EXTRACELLULAR: LAMINA PROPRIA');lbl(W-10,16,'EXTRACELLULAR: LUMEN','end');lbl(BMX+6,Hs-8,'BASEMENT MEMBRANE');
  cells.forEach(c=>lbl(XM1+22,c.x0+14,'CYTOPLASM'));
  // tubes
  const tube=(a,b,type)=>{
    const y0=a===0?X0-40:CX[a]-CW/2+4,y1=b===n-1?X1+40:CX[b]+CW/2-4,f=type==='cap'?'#F4B6B0':'#EAD9B8',m=(y0+y1)/2;
    el('rect',{x:8,y:y0,width:TW,height:y1-y0,rx:30,fill:f,stroke:'var(--ink2)','stroke-width':1},svg);
    el('text',{x:8+TW/2,y:m-8,'text-anchor':'middle','font-size':14,'font-weight':600,fill:'#1d2a33'},svg,type==='cap'?'Capillary':'Lacteal');
    (type==='cap'?['to hepatic portal','vein, then liver']:['to lymph, thoracic','duct, then blood']).forEach((t,k)=>el('text',{x:8+TW/2,y:m+8+k*13,'text-anchor':'middle','font-size':10,fill:'#1d2a33'},svg,t));
  };
  let a0=0;for(let i=1;i<=n;i++){if(i===n||d.cols[i].dest!==d.cols[a0].dest){tube(a0,i-1,d.cols[a0].dest);a0=i;}}
  // paracellular
  const gaps={},gapN={};
  d.cols.forEach((c,i)=>{if(c.para){const cl=cells[i>>1],g=c.para==='L'?cl.x0-GAP/2:cl.x1+GAP/2;gapN[g]=(gapN[g]||0)+1;}});
  const parLbl={};
  d.cols.forEach((c,i)=>{if(c.para){const cl=cells[i>>1],gy=c.para==='L'?cl.x0-GAP/2:cl.x1+GAP/2;gaps[gy]=(gaps[gy]||0)+1;const y=gy+(gaps[gy]-1-(gapN[gy]-1)/2)*14,N=NUT[c.nut];
    el('circle',{cx:XM2+62,cy:y,r:4,fill:N.f,stroke:N.l,'stroke-width':1.5},svg);arrow(svg,XM2+57,y,TW+14,y,N.l,'7 5');
    if(!parLbl[gy]){parLbl[gy]=1;lbl(BMX+8,gy+(c.para==='L'?-6:16),'paracellular','start');}}});
  const chips=[],cwMax=syn.length?190:220;
  d.cols.forEach((c,i)=>{
    const cy=CX[i],N=NUT[c.nut],line=N.l;
    const L=wrapLabel(c.label,26),longest=Math.max(...L.map(t=>t.length)),cw=Math.min(cwMax,Math.max(130,longest*7.2+26)),two=L.length>1,ch=two?46:36;
    chips[i]={cy,cw,ch};
    el('rect',{x:CHX,y:cy-ch/2,width:cw,height:ch,rx:18,fill:N.f,stroke:line,'stroke-width':1.5},svg);
    L.forEach((t,k)=>el('text',{x:CHX+cw/2,y:two?cy-4+k*14:cy+4,'text-anchor':'middle','font-size':12,'font-weight':600,fill:'#1d2a33'},svg,t));
    const ir=soluteIcons(svg,XI,cy,c.nut,true);
    arrow(svg,CHX-2,cy,XI+ir+4,cy,line,'3 5');
    const ay=boxXs(c.apical.length,cy);
    c.apical.forEach((b,j)=>arrow(svg,XI-ir-4,cy+(ay[j]-cy)*0.3,XM2+48,ay[j],line));
    c.apical.forEach((b,j)=>{
      glyph(gA,ay[j],141,glyphKind(b),b.c,c.nut,'a');wedge(gA,ay[j],141,b.c);
      el('line',{x1:XM2-17,y1:ay[j],x2:XA+75,y2:ay[j],stroke:line,'stroke-width':2.2},svg);
      hBox(svg,XA,ay[j],b);
    });
    const mergeX=XA-75-20;
    c.apical.forEach((b,j)=>{
      if(c.apical.length===1)el('line',{x1:XA-75,y1:ay[j],x2:mergeX,y2:cy,stroke:line,'stroke-width':2.2},svg);
      else el('path',{d:`M${XA-75} ${ay[j]} H${XA-85} L${mergeX} ${cy}`,stroke:line,'stroke-width':2.2,fill:'none'},svg);
    });
    const by=boxXs(c.basal.length,cy),mainY=c.basal.map((b,j)=>[b,by[j]]).filter(([b])=>!b.aux).map(([,y])=>y);
    mainY.forEach(()=>el('line',{x1:mergeX,y1:cy,x2:440,y2:cy,stroke:line,'stroke-width':2.2},svg));
    mainY.forEach(y=>el('path',{d:`M440 ${cy} H405 L380 ${y} H${XM1+19}`,stroke:line,'stroke-width':2.2,fill:'none'},svg));
    const lines=c.inside,tw=Math.max(...lines.map(t=>t.length))*5.7+14,th=lines.length*13+8;
    el('rect',{x:XT-tw/2,y:cy-th/2,width:tw,height:th,rx:6,fill:'var(--cell)',opacity:.92},svg);
    lines.forEach((t,k)=>el('text',{x:XT,y:cy-th/2+13+k*13,'text-anchor':'middle','font-size':10.5,fill:'var(--ink)'},svg,t));
    if(c.vesicle){
      el('circle',{cx:XM1+42,cy,r:17,fill:'#9CCB9A',stroke:'#3C7A47','stroke-width':1.5},svg);
      el('path',{d:`M${XM1+34} ${cy-9} q9 4 0 8 t0 8`,stroke:'#D2661F','stroke-width':2,fill:'none'},svg);
    }
    c.basal.forEach((b,j)=>{
      glyph(gB,by[j],478,glyphKind(b),b.c,c.nut,'b');wedge(gB,by[j],478,b.c);
      if(!b.aux)el('line',{x1:XM1-17,y1:by[j],x2:XB+75,y2:by[j],stroke:line,'stroke-width':2.2},svg);
      hBox(svg,XB,by[j],b,b.aux);
      if(!b.aux)arrow(svg,XB-75,by[j],TW+12,by[j],line);
    });
  });
  [gA,gB].forEach(gr=>gr.querySelectorAll('text').forEach(t=>t.setAttribute('transform',`rotate(-90 ${t.getAttribute('x')} ${t.getAttribute('y')})`)));
  syn.forEach(y=>{
    const a=chips[y.from],b=chips[y.to],dir=b.cy>a.cy?1:-1,xm=CHX+Math.min(a.cw,b.cw)/2;
    const ya=a.cy+dir*a.ch/2+5,yb=b.cy-dir*b.ch/2-5;
    arrow(svg,xm,ya,xm,yb,'var(--ink)');
    y.label.forEach((t,k)=>el('text',{x:xm+10,y:(ya+yb)/2-4+k*12,'font-size':10,'font-weight':600,fill:'var(--ink)'},svg,t));
  });
  return svg;
}
function hBox(g,cx,cy,b,aux){
  const col=`var(--${b.c})`;
  el('rect',{x:cx-75,y:cy-20,width:150,height:40,rx:8,fill:'var(--box)',stroke:col,'stroke-width':2,'stroke-dasharray':aux?'5 3':'none'},g);
  el('text',{x:cx,y:cy-3,'text-anchor':'middle','font-size':12,'font-weight':600,fill:'var(--ink)'},g,b.n);
  el('text',{x:cx,y:cy+12,'text-anchor':'middle','font-size':b.t.length>26?8.5:b.t.length>20?9:9.5,fill:'var(--ink2)'},g,b.t);
}
function drawV(d){
  const n=d.cols.length,CW=268,M=d.margin||232,X0=M,GAP=36;
  const cells=[];{let x=M;for(let k=0;k<Math.ceil(n/2);k++){const m=Math.min(2,n-2*k),sg=n===1;cells.push({x0:x,x1:x+(sg?2:m)*CW,m:sg?2:m,single:sg});x+=(sg?2:m)*CW+GAP;}}
  const X1=cells[cells.length-1].x1,W=X1+M;
  const syn=Array.isArray(d.synergy)?d.synergy:(d.synergy?[d.synergy]:[]);
  const DY=52,root=el('svg',{viewBox:`0 0 ${W} ${700+DY}`,role:'img','aria-label':d.title+' absorption in an enterocyte'});
  const svg=el('g',{transform:`translate(0 ${DY})`},root);
  el('rect',{x:0,y:-DY,width:W,height:700+DY,fill:'var(--bg)'},svg);
  el('rect',{x:0,y:-DY,width:W,height:114+DY,fill:'var(--lumen)'},svg);
  el('rect',{x:0,y:470,width:W,height:230,fill:'var(--lamina)'},svg);
  const CX=d.cols.map((_,i)=>cells[i>>1].single?cells[0].x0+CW:cells[i>>1].x0+CW*((i&1)+.5));
  cellShape(svg,-60,X0-GAP,'var(--cell2)',M/2-6);
  cellShape(svg,X1+GAP,W+60,'var(--cell2)',X1+M/2+6);
  cells.forEach(c=>cellShape(svg,c.x0,c.x1,'var(--cell)',null));
  cells.forEach(c=>{bilayer(svg,c.x0+4,c.x1-4,140);bilayer(svg,c.x0+62,c.x1-62,478);});
  cells.forEach(c=>el('ellipse',{cx:c.single?c.x0+85:c.m===2?c.x0+CW:c.x0+62,cy:410,rx:c.single?55:c.m===2?60:50,ry:42,fill:'var(--nuc)',stroke:'var(--ink2)','stroke-width':1},svg));
  for(let k=0;k<=cells.length;k++)el('rect',{x:(k<cells.length?cells[k].x0-GAP/2:X1+GAP/2)-5,y:136,width:10,height:14,rx:2,fill:'var(--ink2)'},svg);
  el('path',{d:`M0 558 H${W}`,stroke:'var(--ink2)','stroke-width':1.5,'stroke-dasharray':'8 4',fill:'none'},svg);
  const lbl=(x,y,t,a)=>el('text',{x,y,'font-size':10.5,fill:'var(--ink2)','text-anchor':a||'start','letter-spacing':'.06em'},svg,t);
  lbl(14,22-DY,'EXTRACELLULAR: LUMEN');
  cells.forEach(c=>lbl(c.x0+10,430,'CYTOPLASM'));
  lbl(14,572,'BASEMENT MEMBRANE');lbl(14,684,'EXTRACELLULAR: LAMINA PROPRIA');
  const tube=(a,b,type)=>{
    const x0=a===0?X0-40:CX[a]-CW/2+4,x1=b===n-1?X1+40:CX[b]+CW/2-4;
    const f=type==='cap'?'#F4B6B0':'#EAD9B8';
    el('rect',{x:x0,y:600,width:x1-x0,height:62,rx:30,fill:f,stroke:'var(--ink2)','stroke-width':1},svg);
    const m=(x0+x1)/2;
    el('text',{x:m,y:628,'text-anchor':'middle','font-size':14,'font-weight':600,fill:'#1d2a33'},svg,type==='cap'?'Capillary':'Lacteal');
    el('text',{x:m,y:647,'text-anchor':'middle','font-size':11,fill:'#1d2a33'},svg,type==='cap'?'to hepatic portal vein, then liver':'to lymph, thoracic duct, then blood');
  };
  let a0=0;
  for(let i=1;i<=n;i++){if(i===n||d.cols[i].dest!==d.cols[a0].dest){tube(a0,i-1,d.cols[a0].dest);a0=i;}}
  const chips=[];const gaps={},gapN={},gapS={};
  d.cols.forEach((c,i)=>{if(c.para){const cl=cells[i>>1],g=c.para==='L'?cl.x0-GAP/2:cl.x1+GAP/2;gapN[g]=(gapN[g]||0)+1;}});
  const cwMax=syn.length?190:246;
  d.cols.forEach((c,i)=>{
    const cx=CX[i],N=NUT[c.nut],line=N.l;
    if(c.para){
      const cl=cells[i>>1],gx=c.para==='L'?cl.x0-GAP/2:cl.x1+GAP/2;gaps[gx]=(gaps[gx]||0)+1;gapS[gx]=c.para;const x=gx+(gaps[gx]-1-(gapN[gx]-1)/2)*14;
      el('circle',{cx:x,cy:82,r:4,fill:N.f,stroke:line,'stroke-width':1.5},svg);
      arrow(svg,x,87,x,598,line,'7 5');
    }
    const L=wrapLabel(c.label,26),longest=Math.max(...L.map(s=>s.length));
    const cw=Math.min(cwMax,Math.max(130,longest*7.2+26)),two=L.length>1,cy0=(two?24:30)-DY,ch=two?46:36;
    chips[i]={cx,cw};
    el('rect',{x:cx-cw/2,y:cy0,width:cw,height:ch,rx:18,fill:N.f,stroke:line,'stroke-width':1.5},svg);
    L.forEach((s,k)=>el('text',{x:cx,y:(two?43+k*14:53)-DY,'text-anchor':'middle','font-size':12,'font-weight':600,fill:'#1d2a33'},svg,s));
    const cb=cy0+ch;
    const ax=boxXs(c.apical.length,cx);
    const IY=58,ir=soluteIcons(svg,cx,IY,c.nut);
    arrow(svg,cx,cb,cx,IY-ir-3,line,'3 5');
    c.apical.forEach((b,j)=>arrow(svg,cx+(ax[j]-cx)*0.3,IY+ir+3,ax[j],96,line));
    c.apical.forEach((b,j)=>{
      glyph(svg,ax[j],141,glyphKind(b),b.c,c.nut,'a');wedge(svg,ax[j],141,b.c);
      el('line',{x1:ax[j],y1:162,x2:ax[j],y2:170,stroke:line,'stroke-width':2.2},svg);
      labelBox(svg,ax[j],170,b);
    });
    const mergeY=244;
    c.apical.forEach((b,j)=>{
      if(c.apical.length===1)el('line',{x1:ax[j],y1:208,x2:cx,y2:mergeY,stroke:line,'stroke-width':2.2},svg);
      else el('path',{d:`M${ax[j]} 208 V222 L${cx} ${mergeY}`,stroke:line,'stroke-width':2.2,fill:'none'},svg);
    });
    const bx=boxXs(c.basal.length,cx);
    const mainX=c.basal.map((b,j)=>[b,bx[j]]).filter(([b])=>!b.aux).map(([,x])=>x);
    mainX.forEach(x=>el('line',{x1:cx,y1:mergeY,x2:cx,y2:340,stroke:line,'stroke-width':2.2},svg));
    mainX.forEach(x=>el('path',{d:`M${cx} 340 V410 L${x} 436 V456`,stroke:line,'stroke-width':2.2,fill:'none'},svg));
    const lines=c.inside,tw=Math.max(...lines.map(s=>s.length))*5.7+14,th=lines.length*13+8;
    el('rect',{x:cx-tw/2,y:254,width:tw,height:th,rx:6,fill:'var(--cell)',opacity:.92},svg);
    lines.forEach((s,k)=>el('text',{x:cx,y:267+k*13,'text-anchor':'middle','font-size':10.5,fill:'var(--ink)'},svg,s));
    if(c.vesicle){
      el('circle',{cx,cy:392,r:17,fill:'#9CCB9A',stroke:'#3C7A47','stroke-width':1.5},svg);
      el('path',{d:`M${cx-9} ${394} q4 -9 8 0 t8 0`,stroke:'#D2661F','stroke-width':2,fill:'none'},svg);
    }
    c.basal.forEach((b,j)=>{
      glyph(svg,bx[j],478,glyphKind(b),b.c,c.nut,'b');wedge(svg,bx[j],478,b.c);
      if(!b.aux)el('line',{x1:bx[j],y1:498,x2:bx[j],y2:506,stroke:line,'stroke-width':2.2},svg);
      labelBox(svg,bx[j],506,b,b.aux);
      if(!b.aux)arrow(svg,bx[j],544,bx[j],598,line);
    });
  });
  Object.keys(gaps).forEach(g=>gapS[g]==='L'?lbl(+g+10,592,'paracellular','start'):lbl(+g-10,592,'paracellular','end'));
  syn.forEach(y=>{
    const a=chips[y.from],b=chips[y.to],dir=b.cx>a.cx?1:-1;
    const xa=a.cx+dir*a.cw/2+5,xb=b.cx-dir*b.cw/2-5;
    arrow(svg,xa,54-DY,xb,54-DY,'var(--ink)');
    y.label.forEach((t,k)=>el('text',{x:(xa+xb)/2,y:36-DY+k*11,'text-anchor':'middle','font-size':10,'font-weight':600,fill:'var(--ink)'},svg,t));
  });
  return root;
}

function pill(g,x,y,w,h,N,t1,t2){
  el('rect',{x,y,width:w,height:h,rx:h/2,fill:N.f,stroke:N.l,'stroke-width':1.6},g);
  el('text',{x:x+w/2,y:y+(t2?h/2-1:h/2+4),'text-anchor':'middle','font-size':12,'font-weight':600,fill:'#1d2a33'},g,t1);
  if(t2)el('text',{x:x+w/2,y:y+h/2+12,'text-anchor':'middle','font-size':9.5,fill:'#1d2a33'},g,t2);
}
function drawHormone(){
  const svg=el('svg',{viewBox:'0 0 1000 800',role:'img','aria-label':'Gut hormone signalling to the brain, pancreas and peripheral organs'});
  el('rect',{x:0,y:0,width:1000,height:800,fill:'var(--bg)'},svg);
  const lbl=(x,y,t,a)=>el('text',{x,y,'font-size':10.5,fill:'var(--ink2)','text-anchor':a||'start','letter-spacing':'.06em'},svg,t);
  // gut panel
  el('rect',{x:10,y:10,width:600,height:350,rx:10,fill:'var(--lamina)',stroke:'var(--rule)'},svg);
  el('path',{d:'M10 94 V20 Q10 10 20 10 H600 Q610 10 610 20 V94 Z',fill:'var(--lumen)'},svg);
  el('rect',{x:22,y:96,width:576,height:156,fill:'var(--cell)',stroke:'var(--ink2)','stroke-width':1.2},svg);
  lbl(22,26,'LUMEN');
  const EEC=[{cx:120,t:'L',chips:[['GLP-1','glp1'],['PYY','pyy']],s1:'Glucose, fatty acids',s2:'SGLT1 · FFARs',key:'glp1',to:['cap','vag']},
             {cx:300,t:'I',chips:[['CCK','cck']],s1:'Fatty acids, peptides',s2:'CD36 · FFAR1 · PEPT1',key:'cck',to:['cap','vag']},
             {cx:480,t:'EC',chips:[['5-HT','ht']],s1:'SCFA, stretch',s2:'FFAR2/3 · PIEZO2',key:'ht',to:['vag']}];
  for(let x=30;x<590;x+=13){ if(EEC.some(e=>Math.abs(x+4-e.cx)<26))continue; el('rect',{x,y:84,width:8,height:13,rx:4,fill:'var(--cell)',stroke:'var(--ink2)','stroke-width':1},svg);}
  const PILL={cap:{x:30,w:240,label:'Capillary (portal blood)',f:'#F4B6B0'},vag:{x:350,w:240,label:'Vagal afferent ending',f:'#C9D6F0'}};
  EEC.forEach(e=>{
    const N=NUT[e.key];
    pill(svg,e.cx-78,30,156,38,N,e.s1,e.s2);
    arrow(svg,e.cx,69,e.cx,94,N.l);
    el('path',{d:`M${e.cx-9} 96 H${e.cx+9} L${e.cx+38} 150 V224 Q${e.cx+38} 250 ${e.cx+12} 250 H${e.cx-12} Q${e.cx-38} 250 ${e.cx-38} 224 V150 Z`,fill:'#9B6FD0',stroke:'var(--ink2)','stroke-width':1.2},svg);
    el('ellipse',{cx:e.cx,cy:190,rx:18,ry:13,fill:'#5B3A8C'},svg);
    el('text',{x:e.cx,y:150,'text-anchor':'middle','font-size':13,'font-weight':700,fill:'#fff'},svg,e.t+' cell');
    [[-24,236],[-10,242],[6,238],[20,243],[-18,226],[14,228]].forEach(([dx,y])=>el('circle',{cx:e.cx+dx,cy:y,r:3.2,fill:'#E9DDF7'},svg));
    const w=e.chips.length===2?62:66,gap=6,x0=e.cx-(e.chips.length*w+(e.chips.length-1)*gap)/2;
    e.chips.forEach(([t,k],i)=>pill(svg,x0+i*(w+gap),258,w,24,NUT[k],t));
    e.to.forEach(d=>{
      const P=PILL[d],tx=Math.min(Math.max(e.cx,P.x+30),P.x+P.w-30);
      el('line',{x1:e.cx,y1:283,x2:tx,y2:312,stroke:N.l,'stroke-width':2},svg);
      arrow(svg,tx,306,tx,318,N.l);
    });
  });
  Object.values(PILL).forEach(P=>{el('rect',{x:P.x,y:320,width:P.w,height:32,rx:16,fill:P.f,stroke:'var(--ink2)'},svg);el('text',{x:P.x+P.w/2,y:341,'text-anchor':'middle','font-size':12.5,'font-weight':600,fill:'#1d2a33'},svg,P.label);});
  // brain
  el('rect',{x:650,y:10,width:340,height:350,rx:10,fill:'var(--box)',stroke:'var(--rule)'},svg);
  el('text',{x:665,y:34,'font-size':14,'font-weight':600,fill:'var(--ink)'},svg,'Brain');
  el('rect',{x:668,y:52,width:304,height:50,rx:8,fill:'var(--lumen)',stroke:'var(--ink2)'},svg);
  el('text',{x:820,y:73,'text-anchor':'middle','font-size':12.5,'font-weight':600,fill:'var(--ink)'},svg,'NTS, brainstem');
  el('text',{x:820,y:90,'text-anchor':'middle','font-size':10.5,fill:'var(--ink2)'},svg,'receives vagal input (CCK, GLP-1, 5-HT)');
  el('rect',{x:668,y:140,width:304,height:80,rx:8,fill:'var(--lumen)',stroke:'var(--ink2)'},svg);
  el('text',{x:820,y:162,'text-anchor':'middle','font-size':12.5,'font-weight':600,fill:'var(--ink)'},svg,'Hypothalamus, arcuate nucleus');
  el('text',{x:820,y:182,'text-anchor':'middle','font-size':10.5,fill:'var(--ink2)'},svg,'senses PYY, insulin and leptin');
  el('text',{x:820,y:198,'text-anchor':'middle','font-size':10.5,fill:'var(--ink2)'},svg,'anorexigenic signals up, orexigenic down');
  arrow(svg,820,102,820,138,'var(--ink2)');
  el('rect',{x:668,y:256,width:304,height:80,rx:8,fill:'var(--cell)',stroke:'var(--ink2)'},svg);
  el('text',{x:820,y:282,'text-anchor':'middle','font-size':12.5,'font-weight':600,fill:'var(--ink)'},svg,'Outcome');
  el('text',{x:820,y:302,'text-anchor':'middle','font-size':10.5,fill:'var(--ink2)'},svg,'satiety, lower food intake,');
  el('text',{x:820,y:317,'text-anchor':'middle','font-size':10.5,fill:'var(--ink2)'},svg,'thermogenesis (brown fat)');
  arrow(svg,820,220,820,254,'var(--ink2)');
  // vagal route
  el('path',{d:'M590 336 H624 V77 H648',stroke:NUT.ht.l,'stroke-width':2.2,fill:'none'},svg);arrow(svg,648,77,668,77,NUT.ht.l);
  // blood route to arcuate
  el('path',{d:'M200 352 V378 H640 V180',stroke:NUT.pyy.l,'stroke-width':2.2,fill:'none'},svg);arrow(svg,640,180,668,180,NUT.pyy.l);
  lbl(330,372,'PYY, GLP-1 in blood');
  // islet
  el('rect',{x:30,y:402,width:390,height:118,rx:10,fill:'var(--box)',stroke:'var(--rule)'},svg);
  el('text',{x:44,y:424,'font-size':14,'font-weight':600,fill:'var(--ink)'},svg,'Pancreatic islet');
  pill(svg,50,440,130,50,NUT.glu,'α cell','glucagon');
  pill(svg,240,440,160,50,NUT.ins,'β cell','insulin');
  arrow(svg,120,352,120,400,NUT.glp1.l);
  el('text',{x:128,y:395,'font-size':10.5,fill:'var(--ink2)'},svg,'GLP-1: insulin up, glucagon down');
  // insulin to brain
  el('path',{d:'M400 478 H760 V362',stroke:NUT.ins.l,'stroke-width':2.2,'stroke-dasharray':'7 5',fill:'none'},svg);arrow(svg,760,362,760,358,NUT.ins.l);
  lbl(560,470,'insulin to hypothalamus');
  // organs
  const O=[{x:30,w:310,t:'Liver',l:['Insulin: ↑ glycogen synthesis,','↓ glucose output','Glucagon: ↑ glycogenolysis,','↑ gluconeogenesis'],drop:240,note:'first organ reached by the portal blood'},
           {x:360,w:280,t:'Skeletal muscle',l:['Insulin: GLUT4 to the membrane,','↑ glucose uptake','↑ glycogen synthesis'],drop:500},
           {x:660,w:300,t:'Adipose tissue',l:['Insulin: ↑ glucose uptake,','↑ lipogenesis, ↓ lipolysis','Leptin release scales with fat mass'],drop:810}];
  const B=NUT.ins.l;
  el('path',{d:'M320 490 V548 M240 548 H810',stroke:B,'stroke-width':2.2,fill:'none'},svg);
  O.forEach(o=>{
    el('rect',{x:o.x,y:590,width:o.w,height:176,rx:10,fill:'var(--box)',stroke:'var(--rule)'},svg);
    el('text',{x:o.x+14,y:616,'font-size':14,'font-weight':600,fill:'var(--ink)'},svg,o.t);
    o.l.forEach((s,i)=>el('text',{x:o.x+14,y:640+i*18,'font-size':11.5,fill:'var(--ink)'},svg,s));
    if(o.note)el('text',{x:o.x+14,y:752,'font-size':10.5,fill:'var(--ink2)'},svg,o.note);
    el('line',{x1:o.drop,y1:548,x2:o.drop,y2:580,stroke:B,'stroke-width':2.2},svg);arrow(svg,o.drop,578,o.drop,590,B);
  });
  arrow(svg,110,490,110,588,NUT.glu.l);
  // leptin
  el('path',{d:'M945 590 V372',stroke:NUT.lep.l,'stroke-width':2.2,fill:'none'},svg);arrow(svg,945,372,945,362,NUT.lep.l);
  el('text',{x:937,y:480,'font-size':11,'font-weight':600,fill:'var(--ink)','text-anchor':'end'},svg,'leptin');
  return svg;
}
function drawTip(){
  const CX=500,CY=500,R0=380,R1=300,N=14,A=k=>Math.PI+k*Math.PI/N;
  const svg=el('svg',{class:'cap',viewBox:'0 0 1000 600',role:'img','aria-label':'Villus tip with two selectable nutrient subsets'});
  el('rect',{x:0,y:0,width:1000,height:600,fill:'var(--lumen)'},svg);
  const outer=`M${CX-R0} 600 V${CY} A${R0} ${R0} 0 0 1 ${CX+R0} ${CY} V600 Z`,inner=`M${CX-R1} 600 V${CY} A${R1} ${R1} 0 0 1 ${CX+R1} ${CY} V600 Z`;
  const pt=(r,a)=>arcPt(CX,CY,r,a).map(v=>v.toFixed(1)).join(' ');
  let br='',gl='';
  for(let a=Math.PI;a<=2*Math.PI+.001;a+=.04){br+=`M${pt(R0,a)}L${pt(R0+15,a)}`;gl+=`M${pt(R0+15,a)}L${pt(R0+22,a+.03)}`;}
  for(let y=CY;y<600;y+=8){br+=`M${CX-R0} ${y}h-15M${CX+R0} ${y}h15`;gl+=`M${CX-R0-15} ${y}l-7 2M${CX+R0+15} ${y}l7 2`;}
  el('path',{d:gl,stroke:'var(--ves)','stroke-width':1,opacity:.55,fill:'none'},svg);
  el('path',{d:br,stroke:'var(--ink2)','stroke-width':3,'stroke-linecap':'round',opacity:.75,fill:'none'},svg);
  el('path',{d:outer,fill:'var(--cell)',stroke:'var(--ink2)','stroke-width':2},svg);
  el('path',{d:inner,fill:'var(--lamina)',stroke:'var(--ink2)','stroke-width':1.4},svg);
  let dv='';
  for(let k=0;k<=N;k++)dv+=`M${pt(R1,A(k))}L${pt(R0,A(k))}`;
  [CY+40,CY+80].forEach(y=>{dv+=`M${CX-R0} ${y}H${CX-R1}M${CX+R1} ${y}H${CX+R0}`;});
  el('path',{d:dv,stroke:'var(--ink2)','stroke-width':1.2,opacity:.8,fill:'none'},svg);
  for(let k=0;k<N;k++){const a=A(k+.5),p=arcPt(CX,CY,R1+25,a);el('ellipse',{cx:p[0],cy:p[1],rx:11,ry:7,fill:'var(--nuc)',transform:`rotate(${(a*180/Math.PI+90).toFixed(0)} ${p[0].toFixed(1)} ${p[1].toFixed(1)})`},svg);}
  [CY+20,CY+60,CY+100].forEach(y=>{el('ellipse',{cx:CX-R1-40,cy:y,rx:7,ry:11,fill:'var(--nuc)'},svg);el('ellipse',{cx:CX+R1+40,cy:y,rx:7,ry:11,fill:'var(--nuc)'},svg);});
  // lamina propria content
  el('path',{d:`M${CX-62} 600 V${CY-120} A62 62 0 0 1 ${CX+62} ${CY-120} V600 Z`,fill:'#EAD9B8',stroke:'#8d7b55','stroke-width':1.4},svg);
  const cap=`M${CX-232} 600 V${CY} A232 232 0 0 1 ${CX+232} ${CY} V600`;
  el('path',{d:cap,stroke:'#D9665E',fill:'none','stroke-width':18},svg);el('path',{d:cap,stroke:'#F4B6B0',fill:'none','stroke-width':10},svg);
  el('path',{d:cap,stroke:'var(--lamina)',fill:'none','stroke-width':2.6,'stroke-dasharray':'2 8'},svg);
  [0.5,2.5,4.5,6.5,8.5,10.5,12.5].forEach(k=>{const a=A(k);el('path',{d:`M${pt(R1+2,a)}L${pt(232+8,a)}`,stroke:'#D9665E','stroke-width':6},svg);});
  [[400,430],[610,410],[380,540],[620,545]].forEach(([x,y])=>el('circle',{cx:x,cy:y,r:5,fill:'#9B6FD0',stroke:'#5B3A8C'},svg));
  el('text',{x:CX,y:500,'text-anchor':'middle','font-size':11,'font-weight':600,fill:'#3a2f1c','letter-spacing':'.08em',transform:`rotate(-90 ${CX} 500)`},svg,'CENTRAL LACTEAL');
  el('text',{x:500,y:22,'text-anchor':'middle','font-size':10.5,fill:'var(--ink2)','letter-spacing':'.06em'},svg,'EXTRACELLULAR: LUMEN');
  el('text',{x:500,y:72,'text-anchor':'middle','font-size':13,fill:'var(--ink2)'},svg,'Villus tip: enterocytes along the bend. Choose a subset.');
  const S=[
   {id:'syn-c-fe',k0:0,k1:7,nut:'fe',t:'Vitamin C + non-heme iron',s:['Ascorbate reduces Fe³⁺ to Fe²⁺,','so DMT1 takes up more iron'],chips:['vc','fe'],lx:30,a:'start',ax:231},
   {id:'syn-d-ca',k0:7,k1:14,nut:'vd',t:'Vitamin D + calcium',s:['Calcitriol raises TRPV6','and calbindin-D9k'],chips:['vd','ca'],lx:970,a:'end',ax:769}];
  S.forEach(h=>{
    const N2=NUT[h.nut],gr=el('g',{class:'hot',tabindex:0,role:'button','aria-label':h.t+': open close-up'},svg);
    const am=A((h.k0+h.k1)/2),p=arcPt(CX,CY,(R0+R1)/2,am);
    el('path',{d:sector(CX,CY,R1,R0,A(h.k0),A(h.k1)),fill:N2.f,stroke:N2.l,'stroke-width':2.6,opacity:.55,class:'hz'},gr);
    const ox=h.a==='start'?h.lx:h.lx,sg=h.a==='start'?1:-1;
    el('text',{x:ox,y:118,'text-anchor':h.a,'font-size':15,'font-weight':600,fill:'var(--ink)'},gr,h.t);
    h.s.forEach((t,i)=>el('text',{x:ox,y:136+i*15,'text-anchor':h.a,'font-size':11.5,fill:'var(--ink2)'},gr,t));
    h.chips.forEach((c,i)=>sIcon(gr,ox+sg*(10+i*30),160,c,8));
    el('path',{d:`M${ox+sg*60} 172L${h.ax} 226`,stroke:N2.l,'stroke-width':1.6,fill:'none'},gr);
    gr.addEventListener('click',()=>zoomTo(svg,p[0],p[1],h.id));
    gr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoomTo(svg,p[0],p[1],h.id);}});
  });
  return svg;
}
const ART={
 'organ-heart':g=>{
  const L=(d,w,c)=>el('path',{d,fill:'none',stroke:c,'stroke-width':w,'stroke-linecap':'round'},g);
  L('M-35 -45 C-40 -85 -38 -105 -32 -120',20,'#5B7FC8');
  L('M10 -45 C8 -100 55 -110 78 -80 C86 -66 82 -48 76 -36',24,'#D45A5A');
  L('M-4 -78 L-12 -108',8,'#D45A5A');L('M30 -92 L34 -118',8,'#D45A5A');L('M54 -98 L64 -122',8,'#D45A5A');
  L('M32 -44 C48 -72 88 -76 110 -58',17,'#6A8FD0');
  el('path',{d:'M-8 -46 C-58 -52 -90 -6 -82 42 C-75 84 -42 110 -22 120 C22 102 64 64 68 16 C72 -30 42 -50 -8 -46 Z',fill:'#B33A3A',stroke:'#7A2020','stroke-width':2.5},g);
  el('path',{d:'M-62 -22 C-95 -30 -108 5 -88 28 C-76 38 -62 25 -58 10 Z',fill:'#C85A5A',stroke:'#7A2020','stroke-width':2},g);
  el('path',{d:'M44 -38 C72 -52 98 -34 88 -8 C80 12 62 4 56 -12 Z',fill:'#C85A5A',stroke:'#7A2020','stroke-width':2},g);
  el('path',{d:'M-14 -42 C-34 0 -38 52 -22 108',fill:'none',stroke:'#E9A0A0','stroke-width':3},g);
  el('path',{d:'M20 -34 C40 6 34 52 8 96',fill:'none',stroke:'#E9A0A0','stroke-width':3},g);
  el('path',{d:'M-60 40 C-30 20 10 22 50 30',fill:'none',stroke:'#7A2020','stroke-width':2,opacity:.6},g);
 },
 'organ-smooth':g=>{
  [[-34,'#D98FA0'],[-12,'#C97B8E'],[10,'#D98FA0'],[32,'#C97B8E']].forEach(([y,f],i)=>{
   const sx=i%2?18:-18;
   el('path',{d:`M${-92+sx} ${y} C${-52+sx} ${y-17} ${52+sx} ${y-17} ${92+sx} ${y} C${52+sx} ${y+17} ${-52+sx} ${y+17} ${-92+sx} ${y} Z`,fill:f,stroke:'#7A3A4A','stroke-width':2.2,'stroke-linejoin':'round'},g);
   el('ellipse',{cx:sx,cy:y,rx:15,ry:5.5,fill:'#8E4A5E'},g);});
 },
 'organ-muscle':(g,detail)=>{
  const P=(d,f,w)=>el('path',{d,fill:f,stroke:'#6E2A25','stroke-width':w||2.2,'stroke-linejoin':'round'},g);
  P('M-9 -140 L9 -140 L7 -126 L-7 -126 Z','#E8DCC0','#8D7B55');
  P('M20 -118 C62 -100 82 -20 72 62 C66 102 42 120 20 124 C8 60 14 -40 20 -118 Z','#A8403A');
  P('M-14 -38 C-52 -8 -70 62 -50 106 C-40 126 -22 126 -8 120 C-14 60 -12 0 -14 -38 Z','#BC554C');
  P('M-8 -128 C-30 -88 -26 24 -9 104 L9 104 C26 24 30 -88 8 -128 Z','#D06C5C');
  el('path',{d:'M0 -124 L0 96',fill:'none',stroke:'#9A4A40','stroke-width':1.6},g);
  ['M34 -96 C58 -60 60 20 44 100','M46 -86 C68 -40 68 30 56 92','M-26 -10 C-44 20 -44 70 -30 108','M-36 6 C-52 30 -52 70 -42 96'].forEach(d=>el('path',{d,fill:'none',stroke:'#7A3028','stroke-width':1.5,opacity:.75},g));
  P('M-10 104 L10 104 L8 126 L-8 126 Z','#E8DCC0','#8D7B55');
  el('circle',{cx:0,cy:138,r:13,fill:'#F3EBD8',stroke:'#8D7B55','stroke-width':2.2},g);
  el('path',{d:'M0 151 L0 176',stroke:'#E0D2B0','stroke-width':7,'stroke-linecap':'round'},g);
  if(detail){
   const T=(x,y,t,a)=>el('text',{x,y,'text-anchor':a,'font-size':11,fill:'var(--ink)'},g,t);
   const Ln=(x1,y1,x2,y2)=>el('line',{x1,y1,x2,y2,stroke:'var(--ink2)','stroke-width':1,'stroke-dasharray':'2 2'},g);
   T(112,-60,'Vastus lateralis','start');Ln(108,-62,60,-50);
   T(-92,40,'Vastus medialis','end');Ln(-88,38,-48,50);
   T(70,-136,'Rectus femoris','start');Ln(66,-138,8,-110);
   T(-20,196,'Quadriceps femoris (vastus intermedius lies deep)','middle');
  }
 },
 'organ-liver':g=>{
  el('path',{d:'M-122 -15 C-112 -62 -40 -78 20 -68 C72 -62 114 -36 124 -4 C100 22 62 40 12 47 C-40 54 -97 42 -122 -15 Z',fill:'#9C4A35',stroke:'#5E2A1D','stroke-width':2.5},g);
  el('path',{d:'M22 -68 C28 -30 32 4 24 42',fill:'none',stroke:'#6E3524','stroke-width':3},g);
  el('path',{d:'M-100 -20 C-60 -40 -10 -40 20 -30',fill:'none',stroke:'#B86A52','stroke-width':3,opacity:.7},g);
  el('path',{d:'M-8 42 C-22 42 -26 66 -10 80 C4 86 16 70 10 50 Z',fill:'#7FA35A',stroke:'#4C6B30','stroke-width':2},g);
  el('path',{d:'M-30 -12 C-20 5 -10 25 -2 42',fill:'none',stroke:'#5B8FD4','stroke-width':4,'stroke-linecap':'round'},g);
  el('path',{d:'M-42 -14 C-32 8 -22 28 -12 44',fill:'none',stroke:'#D45A5A','stroke-width':4,'stroke-linecap':'round'},g);
 },
 'organ-kidney':g=>{
  el('path',{d:'M35 32 C52 62 22 92 32 128',fill:'none',stroke:'#D9B87A','stroke-width':9,'stroke-linecap':'round'},g);
  el('path',{d:'M32 -4 C70 -6 100 -4 118 -6',fill:'none',stroke:'#D45A5A','stroke-width':6,'stroke-linecap':'round'},g);
  el('path',{d:'M34 12 C70 14 100 16 118 14',fill:'none',stroke:'#5B7FC8','stroke-width':6,'stroke-linecap':'round'},g);
  el('path',{d:'M10 -95 C-55 -95 -75 -30 -65 25 C-55 80 -15 100 25 90 C55 82 60 45 35 30 C15 20 18 -10 35 -30 C62 -62 50 -95 10 -95 Z',fill:'#A84C3A',stroke:'#5E2A1D','stroke-width':2.5},g);
  el('path',{d:'M-5 -101 C-30 -118 -58 -106 -52 -92 C-32 -90 -16 -92 -5 -101 Z',fill:'#E8C86A',stroke:'#9A7A20','stroke-width':2},g);
  el('path',{d:'M33 -10 C14 -2 16 18 34 28 C26 14 28 4 33 -10 Z',fill:'#E7C9A0',stroke:'#9A7A50','stroke-width':1.5},g);
  el('path',{d:'M-40 -40 C-48 0 -42 40 -20 62',fill:'none',stroke:'#C87A68','stroke-width':3,opacity:.7},g);
 },
 'organ-brain':g=>{
  el('path',{d:'M-5 62 C-10 90 -8 115 -2 125 L24 125 C22 100 22 85 20 60 Z',fill:'#D0A0B0',stroke:'#8A5A70','stroke-width':2},g);
  el('path',{d:'M30 56 C55 46 100 50 106 76 C100 102 55 106 30 86 C20 76 22 62 30 56 Z',fill:'#D9A0B8',stroke:'#8A5A70','stroke-width':2.5},g);
  [64,72,80,88].forEach(y=>el('path',{d:`M34 ${y} C55 ${y-6} 85 ${y-6} 100 ${y+2}`,fill:'none',stroke:'#B07A92','stroke-width':1.6},g));
  el('path',{d:'M-115 10 C-125 -40 -90 -85 -35 -90 C10 -100 70 -85 100 -45 C125 -10 115 30 95 50 C70 62 40 56 20 62 C-20 72 -80 62 -115 10 Z',fill:'#E7B5C8',stroke:'#8A5A70','stroke-width':2.5},g);
  ['M-95 -10 q15 -30 35 -10 t35 -5 t35 -5 t30 5','M-100 22 q15 -25 35 -8 t35 -3 t35 -5 t30 4','M-70 -50 q15 -15 30 0 t30 -4 t30 3 t25 6','M-60 40 q12 -20 30 -6 t30 -2 t28 -4','M5 -30 q10 -18 24 -4 t24 2','M20 20 q10 -16 22 -4 t22 2'].forEach(d=>el('path',{d,fill:'none',stroke:'#B07A92','stroke-width':2.4,'stroke-linecap':'round'},g));
  el('path',{d:'M-8 -88 C-4 -50 -2 -10 8 30',fill:'none',stroke:'#8A5A70','stroke-width':2.2,opacity:.8},g);
 },
 'organ-eye':g=>{
  el('path',{d:'M62 10 C85 12 105 14 128 18 L128 40 C105 42 85 44 62 42 Z',fill:'#E8D9A0',stroke:'#9A8A50','stroke-width':2},g);
  el('circle',{r:76,fill:'#F4F1E6',stroke:'#8A8A7A','stroke-width':2.5},g);
  el('circle',{r:66,fill:'#DCEAF5',stroke:'none'},g);
  el('path',{d:'M-14 -68 A70 70 0 1 1 -14 68',fill:'none',stroke:'#D06A5A','stroke-width':7},g);
  el('path',{d:'M-76 -26 C-108 -22 -108 22 -76 26 C-84 10 -84 -10 -76 -26 Z',fill:'#DDEEF7',stroke:'#7A9AAA','stroke-width':2},g);
  el('path',{d:'M-64 -34 L-46 -10 L-52 -4 L-70 -30 Z',fill:'#5B8FD4',stroke:'#2F5FA8','stroke-width':1.6},g);
  el('path',{d:'M-64 34 L-46 10 L-52 4 L-70 30 Z',fill:'#5B8FD4',stroke:'#2F5FA8','stroke-width':1.6},g);
  el('ellipse',{cx:-40,cy:0,rx:12,ry:22,fill:'#F5E7A0',stroke:'#A89A30','stroke-width':2},g);
  el('circle',{cx:62,cy:-4,r:5,fill:'#E0B040'},g);
 },
 'organ-thyroid':g=>{
  el('rect',{x:-22,y:-78,width:44,height:170,rx:10,fill:'#E4E6EA',stroke:'#8A8F94','stroke-width':2},g);
  for(let y=-70;y<90;y+=17)el('line',{x1:-22,y1:y,x2:22,y2:y,stroke:'#8A8F94','stroke-width':1.6},g);
  [-1,1].forEach(sg=>el('path',{d:'M-10 -28 C-55 -62 -98 -32 -88 22 C-82 58 -46 72 -20 56 C-9 40 -9 8 -10 -28 Z',fill:'#C98F6A',stroke:'#7A5230','stroke-width':2.5,transform:`scale(${sg} 1)`},g));
  el('path',{d:'M-18 2 H18 V26 H-18 Z',fill:'#C98F6A',stroke:'#7A5230','stroke-width':2.2},g);
 },
 'organ-pancreas':g=>{
  el('path',{d:'M-78 -55 C-140 -42 -152 42 -88 78',fill:'none',stroke:'#E9A19B','stroke-width':22,'stroke-linecap':'round'},g);
  el('path',{d:'M-120 30 C-100 72 -50 80 -20 56 C10 36 40 22 70 16 C95 12 115 -5 125 -25 C130 -36 115 -44 105 -36 C85 -22 60 -16 30 -13 C-5 -9 -30 -6 -50 -26 C-70 -46 -105 -30 -120 30 Z',fill:'#E7C07A',stroke:'#9A7A30','stroke-width':2.5},g);
  el('path',{d:'M-100 18 C-55 22 0 4 104 -24',fill:'none',stroke:'#C9A050','stroke-width':3},g);
  [[-70,15],[-30,22],[10,10],[48,-2],[88,-12],[-50,38]].forEach(([a,b])=>el('circle',{cx:a,cy:b,r:6,fill:'#D0DCE8',stroke:'#5C7EA3','stroke-width':1.6},g));
 },
 'organ-bone':(g,detail)=>{
  const sh=[['path',{d:'M-12 -78 L10 -78 C12 -20 18 40 24 78 L-18 78 C-14 40 -14 -20 -12 -78 Z'}],['circle',{cx:34,cy:-104,r:21}],['path',{d:'M-12 -90 L26 -100 L36 -84 L8 -66 L-10 -76 Z'}],['path',{d:'M-34 -112 C-36 -126 -14 -130 -6 -118 L-8 -84 L-30 -84 C-38 -92 -38 -104 -34 -112 Z'}],['circle',{cx:11,cy:-60,r:7}],['path',{d:'M-26 74 C-42 84 -42 118 -22 124 C-8 128 0 120 2 112 C6 120 18 128 32 122 C50 112 46 82 28 74 Z'}]];
  sh.forEach(([t,a])=>el(t,{...a,fill:'#8D7B55',stroke:'#8D7B55','stroke-width':6,'stroke-linejoin':'round'},g));
  sh.forEach(([t,a])=>el(t,{...a,fill:'#EADFC9',stroke:'none'},g));
  el('path',{d:'M-4 -66 L4 -66 C6 -20 10 30 12 62 L-8 62 C-6 30 -6 -20 -4 -66 Z',fill:'#D9665E',opacity:.85},g);
  el('circle',{cx:4,cy:118,r:11,fill:'#F7F1E2',stroke:'#8D7B55','stroke-width':2},g);
  [[-30,-100],[34,-108],[28,-98],[-16,104],[22,104]].forEach(([a,b])=>el('circle',{cx:a,cy:b,r:2.4,fill:'#C9B890'},g));
  if(detail){
   const T=(x,y,t,a)=>el('text',{x,y,'text-anchor':a,'font-size':11,fill:'var(--ink)'},g,t);
   T(-50,-120,'Greater trochanter','end');T(62,-112,'Head','start');T(-30,0,'Shaft with marrow cavity','end');T(50,124,'Condyles and patella','start');
  }
 },
 'organ-adipose':g=>{
  [[-70,-20,34],[0,-30,40],[72,-18,36],[-35,35,38],[40,36,34]].forEach(([a,b,r])=>{el('circle',{cx:a,cy:b,r,fill:'#F3DC8A',stroke:'#B8982A','stroke-width':2},g);el('circle',{cx:a,cy:b,r:r*.62,fill:'#F7E9A8',stroke:'#C9A92E','stroke-width':1.4},g);el('ellipse',{cx:a+r*.7,cy:b-r*.1,rx:r*.1,ry:r*.28,fill:'#B08A30'},g);});
 }
};
const ICONK={'organ-heart':1.25,'organ-muscle':1.15,'organ-smooth':1.1,'organ-brain':1.25,'organ-eye':1.5,'organ-thyroid':1.4,'organ-liver':1.25,'organ-pancreas':1.2,'organ-kidney':1.5,'organ-bone':1.45,'organ-adipose':1.2};
function organIcon(g,id,x,y,k){
  const G=el('g',{transform:`translate(${x} ${y}) scale(${k||ICONK[id]||1})`},g);
  ART[id](G,true);
  return G;
}
function drawBody(){
  const svg=el('svg',{class:'cap',viewBox:'0 0 1000 820',role:'img','aria-label':'Human body model. Select an organ to see where each absorbed nutrient goes.'});
  el('rect',{x:0,y:0,width:1000,height:820,fill:'var(--bg)'},svg);
  const B={fill:'var(--cell2)',stroke:'var(--ink2)','stroke-width':1.6,'stroke-linejoin':'round'};
  el('ellipse',{cx:500,cy:92,rx:52,ry:64,...B},svg);
  el('path',{d:'M476 146 H524 L528 196 H472 Z',...B},svg);
  const R=[[0,188],[70,190],[118,208],[126,260],[116,340],[104,410],[96,455],[116,505],[126,560],[112,650],[98,735],[100,772],[38,778],[32,700],[20,610],[6,560],[0,548]];
  const half=R.map(([x,y])=>[500+x,y]),mir=R.slice().reverse().map(([x,y])=>[500-x,y]);
  el('path',{d:'M'+half.map(p=>p.join(' ')).join(' L')+' L'+mir.map(p=>p.join(' ')).join(' L')+' Z',...B},svg);
  [[[398,222],[352,430]],[[602,222],[648,430]]].forEach(([a,b])=>{el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'var(--ink2)','stroke-width':46,'stroke-linecap':'round'},svg);el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'var(--cell2)','stroke-width':42,'stroke-linecap':'round'},svg);});
  const put=(g,id,x,y,k,flip,rot)=>{const q=el('g',{transform:`translate(${x} ${y}) rotate(${rot||0}) scale(${flip?-k:k} ${k})`},g);ART[id](q);return q;};
  const shape={
   'organ-brain':g=>put(g,'organ-brain',498,56,.3),
   'organ-eye':g=>{el('ellipse',{cx:500,cy:108,rx:32,ry:10,fill:'#FAFAF5'},g);[486,514].forEach(x=>{el('circle',{cx:x,cy:108,r:7,fill:'#5B8FD4'},g);el('circle',{cx:x,cy:108,r:3,fill:'#1d2a33'},g);});},
   'organ-thyroid':g=>put(g,'organ-thyroid',500,176,.3),
   'organ-heart':g=>put(g,'organ-heart',522,262,.32),
   'organ-muscle':g=>put(g,'organ-muscle',572,648,.5),
   'organ-smooth':g=>put(g,'organ-smooth',500,520,.4),
   'organ-liver':g=>put(g,'organ-liver',455,338,.36),
   'organ-pancreas':g=>put(g,'organ-pancreas',515,384,.27),
   'organ-kidney':g=>{put(g,'organ-kidney',440,420,.2);put(g,'organ-kidney',560,420,.2,true);},
   'organ-adipose':g=>el('ellipse',{cx:500,cy:455,rx:56,ry:14,fill:'#F3DC8A'},g),
   'organ-bone':g=>{put(g,'organ-bone',428,636,.5);el('rect',{x:419,y:700,width:13,height:62,rx:5,fill:'#EADFC9',stroke:'#8D7B55','stroke-width':1.6},g);el('rect',{x:437,y:704,width:7,height:58,rx:3,fill:'#EADFC9',stroke:'#8D7B55','stroke-width':1.6},g);}
  };
  ORGANS.forEach(o=>{
    const gr=el('g',{class:'hot',tabindex:0,role:'button','aria-label':o.name+': open the nutrient list'},svg);
    const sh=el('g',{class:'hzb'},gr);shape[o.id](sh);
    const lx=o.lx,ax=o.side<0?lx+6:lx-6;
    el('line',{x1:ax,y1:o.ly,x2:o.cx+(o.side<0?-30:30),y2:o.cy,stroke:'var(--ink2)','stroke-width':1.2,'stroke-dasharray':'3 3'},gr);
    const a=o.side<0?'end':'start';
    el('text',{x:lx,y:o.ly-4,'text-anchor':a,'font-size':13.5,'font-weight':600,fill:'var(--ink)'},gr,o.name);
    const names=[...new Set(o.items.map(i=>i[2]))],sub=names.length>5?names.slice(0,5).join(', ')+' and '+(names.length-5)+' more':names.join(', ');
    el('text',{x:lx,y:o.ly+11,'text-anchor':a,'font-size':10.5,fill:'var(--ink2)'},gr,sub.length>46?sub.slice(0,44)+'…':sub);
    const go=()=>zoomTo(svg,o.cx,o.cy,o.id,230,184);
    gr.addEventListener('click',go);gr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});
  });
  el('text',{x:500,y:806,'text-anchor':'middle','font-size':11,fill:'var(--ink2)'},svg,'Select an organ to see which absorbed nutrients reach it, then a nutrient for its cellular mechanism.');
  return svg;
}
function drawOrgan(oid){
  const o=ORGANS.find(x=>x.id===oid),n=o.items.length,H=Math.max(460,100+n*76);
  const svg=el('svg',{class:'cap',viewBox:`0 0 1000 ${H}`,role:'img','aria-label':o.name+': nutrients that reach this organ'});
  el('rect',{x:0,y:0,width:1000,height:H,fill:'var(--bg)'},svg);
  el('rect',{x:16,y:16,width:350,height:H-32,rx:18,fill:'var(--lamina)',stroke:'var(--rule)'},svg);
  el('text',{x:34,y:46,'font-size':15,'font-weight':600,fill:'var(--ink)'},svg,o.name);
  const cy=H/2+8;organIcon(svg,o.id,191,cy,1);
  el('text',{x:620,y:36,'text-anchor':'middle','font-size':11,fill:'var(--ink2)','letter-spacing':'.06em'},svg,'NUTRIENTS THAT REACH THIS ORGAN: SELECT ONE FOR ITS CELLULAR MECHANISM');
  o.items.forEach(([go,nut,t,sub],i)=>{
    const N=NUT[nut],y=62+i*76,gr=el('g',{class:'hot',tabindex:0,role:'button','aria-label':t+': open the cellular mechanism'},svg);
    el('path',{d:`M366 ${cy} C410 ${cy} 400 ${y+30} 440 ${y+30}`,stroke:N.l,'stroke-width':1.6,fill:'none'},gr);
    el('rect',{class:'hz',x:440,y,width:520,height:60,rx:30,fill:N.f,stroke:N.l,'stroke-width':2.4,opacity:.95},gr);
    solute(gr,478,y+30,nut,13);
    el('text',{x:512,y:y+26,'font-size':14,'font-weight':600,fill:'#1d2a33'},gr,t);
    el('text',{x:512,y:y+44,'font-size':11,fill:'#1d2a33'},gr,sub);
    el('text',{x:940,y:y+35,'text-anchor':'end','font-size':11,'font-weight':600,fill:'#1d2a33'},gr,'cell level ›');
    const fn=()=>zoomTo(svg,700,y+30,go,330,130);
    gr.addEventListener('click',fn);gr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}});
  });
  return svg;
}
function drawFlow(F){
  const FH=Math.max(780,...(F.more||[]).map(m=>m.y+m.h+20));
  const svg=el('svg',{viewBox:`0 0 1000 ${FH}`,role:'img','aria-label':F.title});
  el('rect',{x:0,y:0,width:1000,height:FH,fill:'var(--bg)'},svg);
  el('rect',{x:F.ext.x,y:10,width:F.ext.w,height:110,rx:14,fill:'var(--lumen)'},svg);
  el('text',{x:F.ext.x+12,y:26,'font-size':10.5,fill:'var(--ink2)','letter-spacing':'.06em'},svg,F.ext.label);
  el('rect',{x:F.cell.x,y:F.cell.y,width:F.cell.w,height:F.cell.h,rx:18,fill:'var(--cell)',stroke:'var(--ink2)','stroke-width':2.2},svg);
  el('text',{x:F.cell.x+F.cell.w-12,y:F.cell.y+F.cell.h-10,'text-anchor':'end','font-size':10.5,fill:'var(--ink2)','letter-spacing':'.06em'},svg,F.cell.label);
  (F.more||[]).forEach(m=>{el('rect',{x:m.x,y:m.y,width:m.w,height:m.h,rx:12,fill:'var(--lamina)',stroke:'var(--rule)'},svg);el('text',{x:m.x+12,y:m.y+20,'font-size':10.5,fill:'var(--ink2)','letter-spacing':'.06em'},svg,m.label)});
  const KC={rec:'var(--sec)',kin:'var(--pri)',msg:'var(--pas)',ion:'var(--enz)',ves:'var(--ves)'};
  const N=F.nodes;Object.values(N).forEach(n=>{n.h=n.h||44});
  if(F.panel){
    const P=F.panel;
    P.items.forEach((it,i)=>{
      const y=P.y+i*(P.h+P.gap);
      el('rect',{x:P.x,y,width:P.w,height:P.h,rx:10,fill:'var(--box)',stroke:'var(--rule)'},svg);
      el('text',{x:P.x+14,y:y+24,'font-size':13,'font-weight':600,fill:'var(--ink)'},svg,it.t);
      it.s.forEach((s,k)=>el('text',{x:P.x+14,y:y+44+k*15,'font-size':11,fill:'var(--ink2)'},svg,s));
    });
  }
  F.edges.forEach(([a,b,o])=>{
    o=o||{};if(o.skip)return;
    let pts=o.pts;
    if(!pts){const A=N[a],B=N[b],ax=A.x+A.w/2,bx=B.x+B.w/2,ay=A.y+A.h,by=B.y;
      pts=ax===bx?[[ax,ay],[bx,by]]:[[ax,ay],[ax,(ay+by)/2],[bx,(ay+by)/2],[bx,by]];}
    const dash=o.d?'6 4':null;
    for(let i=0;i<pts.length-2;i++)el('line',{x1:pts[i][0],y1:pts[i][1],x2:pts[i+1][0],y2:pts[i+1][1],stroke:'var(--ink)','stroke-width':2,...(dash?{'stroke-dasharray':dash}:{})},svg);
    const p=pts[pts.length-2],q=pts[pts.length-1];arrow(svg,p[0],p[1],q[0],q[1],'var(--ink)',dash);
  });
  Object.values(N).forEach(n=>{
    if(n.pill){pill(svg,n.x,n.y,n.w,n.h,NUT[n.pill],n.t);return}
    el('rect',{x:n.x,y:n.y,width:n.w,height:n.h,rx:9,fill:'var(--box)',stroke:KC[n.k],'stroke-width':2.4},svg);
    el('text',{x:n.x+n.w/2,y:n.y+19,'text-anchor':'middle','font-size':12.5,'font-weight':600,fill:'var(--ink)'},svg,n.t);
    el('text',{x:n.x+n.w/2,y:n.y+34,'text-anchor':'middle','font-size':9.5,fill:'var(--ink2)'},svg,n.s);
  });
  (F.texts||[]).forEach(t=>el('text',{x:t.x,y:t.y,'text-anchor':t.a,'font-size':10.5,fill:'var(--ink2)'},svg,t.t));
  return svg;
}
function arcPt(cx,cy,r,a){return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];}
function sector(cx,cy,r1,r2,a1,a2){
  const p=(r,a)=>arcPt(cx,cy,r,a).map(v=>v.toFixed(1)).join(' ');
  return `M${p(r2,a1)} A${r2} ${r2} 0 0 1 ${p(r2,a2)} L${p(r1,a2)} A${r1} ${r1} 0 0 0 ${p(r1,a1)} Z`;
}
function zoomTo(svg,cx,cy,go,w0,h0){
  const nav=()=>{FROM=CUR;render(go);$id('tabs').scrollIntoView({block:'start'});};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){nav();return}
  const vb=svg.getAttribute('viewBox').split(' ').map(Number),w=w0||230,h=h0||184,to=[cx-w/2,cy-h/2,w,h],t0=performance.now(),dur=650;
  (function step(t){const k=Math.min(1,(t-t0)/dur),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    svg.setAttribute('viewBox',vb.map((v,i)=>v+(to[i]-v)*e).join(' '));
    if(k<1)requestAnimationFrame(step);else nav();})(t0);
}
function drawVillus(){
  const CXV=500,R0=150,T=30,R1=R0-T,CYV=190,BASE=700;
  const svg=el('svg',{class:'cap',viewBox:'0 0 1000 800',role:'img','aria-label':'Intestinal villus. Highlighted regions open the close-up for each nutrient class.'});
  const defs=el('defs',{},svg),cp=el('clipPath',{id:'vclip'},defs);
  const outer=`M${CXV-R0} ${BASE} V${CYV} A${R0} ${R0} 0 0 1 ${CXV+R0} ${CYV} V${BASE} Z`,inner=`M${CXV-R1} ${BASE} V${CYV} A${R1} ${R1} 0 0 1 ${CXV+R1} ${CYV} V${BASE} Z`;
  el('path',{d:inner},cp);
  el('rect',{x:0,y:0,width:1000,height:800,fill:'var(--bg)'},svg);
  el('rect',{x:0,y:0,width:1000,height:BASE,fill:'var(--lumen)'},svg);
  // mucosal floor and crypts
  el('rect',{x:0,y:BASE,width:1000,height:100,fill:'var(--cell2)',stroke:'var(--ink2)'},svg);
  [255,745].forEach(x=>el('path',{d:`M${x-22} ${BASE} V${BASE+24} A22 22 0 0 0 ${x+22} ${BASE+24} V${BASE}`,fill:'var(--lumen)',stroke:'var(--ink2)'},svg));
  el('path',{d:`M60 764H418V${BASE}M940 764H582V${BASE}`,stroke:'#D9665E','stroke-width':12,fill:'none'},svg);
  el('path',{d:`M60 764H418V${BASE}M940 764H582V${BASE}`,stroke:'#F4B6B0','stroke-width':6,fill:'none'},svg);
  el('rect',{x:30,y:781,width:940,height:14,rx:7,fill:'#EAD9B8',stroke:'#8d7b55'},svg);
  el('rect',{x:CXV-22,y:BASE,width:44,height:88,fill:'#EAD9B8',stroke:'#8d7b55'},svg);
  el('text',{x:954,y:757,'text-anchor':'end','font-size':10.5,fill:'var(--ink2)'},svg,'capillary trunk to the portal vein');
  el('text',{x:954,y:776,'text-anchor':'end','font-size':10.5,fill:'var(--ink2)'},svg,'lacteal trunk to lymph');
  // villus
  el('path',{d:outer,fill:'var(--cell)',stroke:'var(--ink2)','stroke-width':1.6},svg);
  el('path',{d:inner,fill:'var(--lamina)',stroke:'var(--ink2)','stroke-width':1},svg);
  // brush border bristles and cell borders
  let br='',tk='';
  for(let y=CYV;y<BASE-6;y+=5)br+=`M${CXV-R0} ${y}h-8M${CXV+R0} ${y}h8`;
  for(let a=Math.PI;a<=2*Math.PI+.001;a+=.07){const p=arcPt(CXV,CYV,R0,a),q=arcPt(CXV,CYV,R0+8,a);br+=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;}
  for(let y=CYV+10;y<BASE-6;y+=22)tk+=`M${CXV-R0} ${y}H${CXV-R1}M${CXV+R1} ${y}H${CXV+R0}`;
  for(let a=Math.PI+.1;a<=2*Math.PI;a+=.2){const p=arcPt(CXV,CYV,R0,a),q=arcPt(CXV,CYV,R1,a);tk+=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;}
  el('path',{d:br,stroke:'var(--ink2)','stroke-width':1.3,opacity:.7,fill:'none'},svg);
  el('path',{d:tk,stroke:'var(--ink2)','stroke-width':.8,opacity:.5,fill:'none'},svg);
  for(let y=CYV+16;y<BASE-14;y+=44){el('ellipse',{cx:CXV-R0+14,cy:y,rx:6.5,ry:10,fill:'var(--nuc)'},svg);el('ellipse',{cx:CXV+R0-14,cy:y+22,rx:6.5,ry:10,fill:'var(--nuc)'},svg);}
  for(let a=Math.PI+.25;a<2*Math.PI-.2;a+=.4){const p=arcPt(CXV,CYV,R0-15,a);el('ellipse',{cx:p[0],cy:p[1],rx:6.5,ry:9,fill:'var(--nuc)',transform:`rotate(${(a*180/Math.PI+90).toFixed(0)} ${p[0].toFixed(1)} ${p[1].toFixed(1)})`},svg);}
  const flask=(side,y,f,s)=>{const xo=side<0?CXV-R0:CXV+R0,xi=xo-side*-30,d2=side<0?1:-1;
    el('path',{d:`M${xo} ${y-3} L${xo+d2*12} ${y-10} Q${xo+d2*26} ${y-10} ${xo+d2*28} ${y} Q${xo+d2*26} ${y+10} ${xo+d2*12} ${y+10} L${xo} ${y+3} Z`,fill:f,stroke:s,'stroke-width':1.3},svg);};
  flask(-1,395,'#C9D77A','#7c8a2a');flask(1,415,'#C9D77A','#7c8a2a');
  flask(-1,625,'#B8CCD6','#5C7F94');flask(1,625,'#B8CCD6','#5C7F94');
  // lamina propria
  const g=el('g',{'clip-path':'url(#vclip)'},svg);
  el('rect',{x:CXV-22,y:105,width:44,height:BASE-105+10,rx:22,fill:'#EAD9B8',stroke:'#8d7b55','stroke-width':1.4},g);
  const cap=`M${CXV-82} ${BASE+10} V${CYV} A82 82 0 0 1 ${CXV+82} ${CYV} V${BASE+10}`;
  el('path',{d:cap,stroke:'#D9665E',fill:'none','stroke-width':16},g);el('path',{d:cap,stroke:'#F4B6B0',fill:'none','stroke-width':9},g);
  el('path',{d:cap,stroke:'var(--lamina)',fill:'none','stroke-width':2.4,'stroke-dasharray':'2 7'},g);
  [300,430,560].forEach(y=>{el('path',{d:`M${CXV-82} ${y}H${CXV-R1+2}M${CXV+82} ${y+30}H${CXV+R1-2}`,stroke:'#D9665E','stroke-width':6},g);});
  [300,374,448,522,596].forEach((y,i)=>{[452,548].forEach(x=>el('ellipse',{cx:x+(i%2?5:-5),cy:y,rx:3.4,ry:30,fill:'#D98FA0'},g));});
  el('path',{d:`M468 ${BASE} C478 610 456 530 466 450 S470 320 460 230`,stroke:'#5B8FD4','stroke-width':1.6,fill:'none'},g);
  el('path',{d:`M532 ${BASE} C522 610 544 530 534 450 S530 320 540 230`,stroke:'#5B8FD4','stroke-width':1.6,fill:'none'},g);
  [[446,380],[556,330],[446,560],[554,640],[442,250],[558,470]].forEach(([x,y])=>el('circle',{cx:x,cy:y,r:5,fill:'#9B6FD0',stroke:'#5B3A8C'},g));
  el('text',{x:CXV,y:430,'text-anchor':'middle','font-size':11,'font-weight':600,fill:'#3a2f1c','letter-spacing':'.08em',transform:`rotate(-90 ${CXV} 430)`},g,'CENTRAL LACTEAL');
  el('text',{x:CXV-95,y:420,'text-anchor':'middle','font-size':10,fill:'var(--ink)',transform:`rotate(-90 ${CXV-95} 420)`},g,'FENESTRATED CAPILLARY');
  el('text',{x:CXV+95,y:520,'text-anchor':'middle','font-size':10,fill:'var(--ink)',transform:`rotate(-90 ${CXV+95} 520)`},g,'FENESTRATED CAPILLARY');
  // keys
  const key=(x,y,items,title)=>{
    el('text',{x,y,'font-size':11,'font-weight':600,fill:'var(--ink)'},svg,title);
    items.forEach(([c,t],i)=>{el('rect',{x,y:y+10+i*19,width:12,height:12,rx:3,fill:c,stroke:'var(--ink2)'},svg);el('text',{x:x+19,y:y+20+i*19,'font-size':10.5,fill:'var(--ink2)'},svg,t);});};
  key(44,50,[['var(--cell)','Enterocyte with microvillous brush border'],['#C9D77A','Goblet cell (mucus)'],['#B8CCD6','Enteroendocrine cell (hormones)']],'Surface epithelium');
  key(730,50,[['#EAD9B8','Central lacteal: lipid transport'],['#F4B6B0','Fenestrated capillaries: water-soluble nutrients'],['#D98FA0','Smooth muscle fibres'],['#9B6FD0','Immune cells'],['#5B8FD4','Nerve fibres']],'Lamina propria core');
  // length bracket
  el('path',{d:`M20 ${CYV-150} h12 M20 ${BASE} h12 M26 ${CYV-150} V${BASE}`,stroke:'var(--ink2)','stroke-width':1.2,fill:'none'},svg);
  el('text',{x:14,y:370,'text-anchor':'middle','font-size':11,fill:'var(--ink2)',transform:'rotate(-90 14 370)'},svg,'villus length about 0.5 to 1.6 mm');
  // hotspots
  const H=[
   {id:'carb-lipid',n:1,t:'Carbohydrates + lipids',s:'sugars, fatty acids, glycerol',c:'glucose',rect:[-1,442,574],lx:296,ly:508,a:'end'},
   {id:'amino-acids',n:2,t:'Amino acids',s:'amino acids and peptides',c:'aan',rect:[-1,244,376],lx:296,ly:310,a:'end'},
   {id:'synergy',n:3,t:'Nutrients that absorb better together',s:'vitamin C + iron, calcium + vitamin D',c:'fe',arc:true,lx:500,ly:16,a:'middle'},
   {id:'vitamins',n:4,t:'Vitamins',s:'water-soluble and lipid-soluble',c:'b9',rect:[1,244,376],lx:704,ly:310,a:'start'},
   {id:'minerals',n:5,t:'Minerals',s:'electrolytes, trace minerals, water',c:'zn',rect:[1,442,574],lx:704,ly:508,a:'start'},
   {id:'gut-cells',n:6,t:'Signal regulation',s:'enteroendocrine cell: gut hormones',c:'glp1',rect:[-1,618,662],lx:296,ly:640,a:'end'}];
  H.forEach(h=>{
    const N=NUT[h.c],gr=el('g',{class:'hot',tabindex:0,role:'button','aria-label':h.t+': open close-up'},svg);
    let cx,cy;
    if(h.arc){const a1=Math.PI+.3,a2=Math.PI+2.7;el('path',{d:sector(CXV,CYV,R1,R0,a1,a2),fill:N.f,stroke:N.l,'stroke-width':2.6,opacity:.88,class:'hz'},gr);cx=CXV;cy=CYV-R0+15;}
    else{const [sd,y1,y2]=h.rect,x=sd<0?CXV-R0:CXV+R1;el('rect',{x,y:y1,width:T,height:y2-y1,fill:N.f,stroke:N.l,'stroke-width':2.6,opacity:.88,class:'hz'},gr);cx=x+T/2;cy=(y1+y2)/2;
      const ex=sd<0?x:x+T;el('line',{x1:ex,y1:cy,x2:h.lx+(sd<0?6:-6),y2:h.ly,stroke:N.l,'stroke-width':1.6},gr);}
    el('circle',{cx:h.arc?h.lx-0:h.lx+(h.a==='end'?-0:0),cy:h.arc?44:h.ly,r:0},gr);
    const bx=h.arc?h.lx:(h.a==='end'?h.lx-2:h.lx+2),by=h.arc?36:h.ly;
    el('text',{x:bx,y:h.arc?18:by-4,'text-anchor':h.a,'font-size':13,'font-weight':600,fill:'var(--ink)'},gr,h.n+'  '+h.t);
    el('text',{x:bx,y:h.arc?32:by+11,'text-anchor':h.a,'font-size':10.5,fill:'var(--ink2)'},gr,h.s);
    gr.addEventListener('click',()=>zoomTo(svg,cx,cy,h.id));
    gr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoomTo(svg,cx,cy,h.id);}});
  });
  return svg;
}
function drawMicrovillus(){
  const svg=el('svg',{viewBox:'0 0 1000 440',role:'img','aria-label':'Anatomy of an intestinal microvillus'});
  el('rect',{x:0,y:0,width:1000,height:440,fill:'var(--bg)'},svg);
  el('rect',{x:0,y:0,width:1000,height:272,fill:'var(--lumen)'},svg);el('rect',{x:0,y:272,width:1000,height:168,fill:'var(--cell)'},svg);
  const mv=(cx,w,main)=>{
    const l=cx-w/2,r=cx+w/2,top=40+(main?0:30),path=(i)=>`M${l+i} 272 V${top+w/2} A${w/2-i} ${w/2-i} 0 0 1 ${r-i} ${top+w/2} V272`;
    if(main){ // glycocalyx hairs
      let h='';for(let y=top+w/2;y<268;y+=9){h+=`M${l} ${y}q-9 -3 -17 1M${r} ${y+4}q9 -3 17 1`;}
      for(let a=Math.PI+.2;a<2*Math.PI-.1;a+=.22){const p=arcPt(cx,top+w/2,w/2,a),q=arcPt(cx,top+w/2,w/2+16,a+.08);h+=`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;}
      el('path',{d:h,stroke:'var(--ves)','stroke-width':1.4,fill:'none',opacity:.7},svg);
    }
    el('path',{d:path(0)+' Z',fill:'var(--cell)',stroke:'var(--ink2)','stroke-width':main?2:1.2,opacity:main?1:.75},svg);
    if(main)el('path',{d:path(9),fill:'none',stroke:'var(--ink2)','stroke-width':1.4},svg);
    for(let i=0;i<6;i++){const x=cx-15+i*6;el('line',{x1:x,y1:top+w/2+4,x2:x,y2:main?340:300,stroke:'var(--pri)','stroke-width':main?2.4:1.4,opacity:main?1:.6},svg);}
    if(main){let t='';for(let y=110;y<262;y+=22){t+=`M${cx-18} ${y}L${l+12} ${y-8}M${cx+18} ${y}L${r-12} ${y-8}`;}
      el('path',{d:t,stroke:'var(--sec)','stroke-width':2,fill:'none'},svg);}
  };
  mv(250,70,false);mv(750,70,false);mv(500,120,true);
  // enzymes in membrane
  [[440,150],[440,205],[560,170]].forEach(([x,y],i)=>el('rect',{x:i<2?x-14:x,y,width:14,height:18,rx:4,fill:'var(--enz)',opacity:.85},svg));
  // membrane bilayer between microvilli
  bilayer(svg,300,440,272);bilayer(svg,560,700,272);bilayer(svg,0,215,272);bilayer(svg,785,1000,272);
  // terminal web
  let tw='';[300,318,336].forEach((y,k)=>{tw+=`M120 ${y}`;for(let x=120;x<880;x+=38)tw+=` q19 ${k%2?4:-4} 38 0`;});
  el('path',{d:tw,stroke:'var(--ves)','stroke-width':1.6,fill:'none',opacity:.75},svg);
  let cl='';for(let x=140;x<880;x+=38)cl+=`M${x} 300V336`;
  el('path',{d:cl,stroke:'var(--ves)','stroke-width':1,opacity:.5,fill:'none','stroke-dasharray':'3 3'},svg);
  const lbl=(x,y,t,s,a)=>{el('text',{x,y,'text-anchor':a,'font-size':13,'font-weight':600,fill:'var(--ink)'},svg,t);el('text',{x,y:y+14,'text-anchor':a,'font-size':10.5,fill:'var(--ink2)'},svg,s);};
  const ln=(x1,y1,x2,y2)=>el('path',{d:`M${x1} ${y1}L${x2} ${y2}`,stroke:'var(--ink)','stroke-width':1.1,fill:'none'},svg);
  lbl(330,60,'Glycocalyx','carbohydrate coat with brush border enzymes','end');ln(336,60,452,95);
  lbl(330,182,'Brush border enzymes','embedded in the membrane','end');ln(336,176,430,160);
  lbl(640,86,'Plasma membrane','lipid bilayer, heads outward','start');ln(634,84,560,100);
  lbl(640,150,'Membrane tethers','link the actin core to the membrane','start');ln(634,148,548,172);
  lbl(640,214,'Actin core','bundle of actin filaments','start');ln(634,212,516,205);
  lbl(740,356,'Terminal web','filament network that anchors the rootlets','start');ln(734,352,690,322);
  el('text',{x:14,y:22,'font-size':10.5,fill:'var(--ink2)','letter-spacing':'.06em'},svg,'EXTRACELLULAR: LUMEN');
  el('text',{x:14,y:430,'font-size':10.5,fill:'var(--ink2)','letter-spacing':'.06em'},svg,'CYTOPLASM: ABSORPTIVE ENTEROCYTE');
  return svg;
}
function destOf(id){
  const e=D.find(x=>x.id===id);
  if(e&&e.cols)return [...new Set(e.cols.map(c=>c.dest))];
  if(BANDS[id])return [...new Set(BANDS[id].subs.flatMap(sb=>destOf(sb.id)))];
  return ['cap'];
}
function drawBand(key){
  const B=BANDS[key],n=B.subs.length,CH=44,top=64,H=top+n*2*CH+34,W=560;
  const svg=el('svg',{class:'cap2',viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':B.title});
  el('rect',{x:0,y:0,width:W,height:H,fill:'var(--lamina)'},svg);
  el('rect',{x:0,y:0,width:260,height:H,fill:'var(--lumen)'},svg);
  el('text',{x:20,y:30,'font-size':13,fill:'var(--ink2)'},svg,'Close-up of the epithelium. Choose a subset.');
  el('text',{x:20,y:48,'font-size':10.5,fill:'var(--ink2)','letter-spacing':'.06em'},svg,'LUMEN');
  const bot=top+n*2*CH;
  for(let i=0;i<2*n;i++)el('rect',{x:260,y:top+i*CH,width:120,height:CH,fill:'var(--cell)',stroke:'var(--ink2)','stroke-width':.8},svg);
  for(let y=top+4;y<bot-6;y+=11){
    el('path',{d:`M236 ${y+3} l-8 -2M236 ${y+3.5} l-9 1M236 ${y+4} l-8 4`,stroke:'var(--ves)','stroke-width':.8,fill:'none',opacity:.6},svg);
    el('rect',{x:236,y,width:24,height:7,rx:3.5,fill:'var(--cell)',stroke:'var(--ink2)'},svg);
    el('line',{x1:240,y1:y+3.5,x2:274,y2:y+3.5,stroke:'var(--pri)','stroke-width':1.4,opacity:.8},svg);
  }
  for(let i=0;i<2*n;i++)el('ellipse',{cx:350,cy:top+i*CH+CH/2,rx:11,ry:14,fill:'var(--nuc)'},svg);
  if(!B.noTubes){
    el('rect',{x:390,y:top,width:18,height:bot-top,fill:'#F4B6B0',stroke:'#D9665E','stroke-width':3},svg);
    el('rect',{x:414,y:top,width:18,height:bot-top,fill:'#EAD9B8',stroke:'#8d7b55','stroke-width':1.4},svg);
    el('text',{x:450,y:bot+22,'font-size':10.5,fill:'var(--ink2)'},svg,'');
    el('rect',{x:20,y:H-24,width:12,height:12,rx:3,fill:'#F4B6B0',stroke:'#D9665E'},svg);el('text',{x:38,y:H-14,'font-size':10.5,fill:'var(--ink2)'},svg,'capillary');
    el('rect',{x:110,y:H-24,width:12,height:12,rx:3,fill:'#EAD9B8',stroke:'#8d7b55'},svg);el('text',{x:128,y:H-14,'font-size':10.5,fill:'var(--ink2)'},svg,'lacteal');
  }
  B.subs.forEach((sb,i)=>{
    const y0=top+i*2*CH,mid=y0+CH,N=NUT[sb.nuts[0]];
    const gr=el('g',{class:'hot',tabindex:0,role:'button','aria-label':sb.t+': open close-up'},svg);
    el('rect',{x:260,y:y0,width:120,height:2*CH,fill:N.f,stroke:N.l,'stroke-width':2.6,opacity:.7,class:'hz'},gr);
    el('text',{x:20,y:mid-12,'font-size':14,'font-weight':600,fill:'var(--ink)'},gr,sb.t);
    sb.s.forEach((t,k)=>el('text',{x:20,y:mid+5+k*15,'font-size':11,fill:'var(--ink2)'},gr,t));
    sb.nuts.forEach((c,j)=>sIcon(gr,28+j*26,mid+38,c,6.5));
    el('path',{d:`M214 ${mid}H258`,stroke:N.l,'stroke-width':1.6},gr);
    if(!B.noTubes){
      const ds=destOf(sb.id);
      if(ds.includes('cap'))el('line',{x1:380,y1:mid-(ds.length>1?7:0),x2:392,y2:mid-(ds.length>1?7:0),stroke:'#D9665E','stroke-width':4},gr);
      if(ds.includes('lac'))el('line',{x1:380,y1:mid+(ds.length>1?7:0),x2:416,y2:mid+(ds.length>1?7:0),stroke:'#8d7b55','stroke-width':4},gr);
    }
    const go=()=>zoomTo(svg,320,mid,sb.id,140,112);
    gr.addEventListener('click',go);
    gr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});
  });
  return svg;
}
function render(id){
  const d=D.find(x=>x.id===id)||D.find(x=>x.id==='villus');CUR=d.id;
  if(onPage)onPage({id:d.id,sec:SECTIONS.findIndex(x=>x.groups.some(g=>g.ids.includes(d.parent||d.id)))});
  const navId=d.parent||d.id,si=SECTIONS.findIndex(x=>x.groups.some(g=>g.ids.includes(navId)));
  root.querySelectorAll('#nf-tabs button[data-id]').forEach(b=>b.setAttribute('aria-selected',b.dataset.id===navId));
  root.querySelectorAll('#nf-tabs button[data-sec]').forEach(b=>b.setAttribute('aria-selected',+b.dataset.sec===si));
  root.querySelectorAll('#nf-tabs .grp').forEach(g=>{g.hidden=+g.dataset.sec!==si});
  $id('ptitle').textContent=d.title;
  const fig=$id('fig');fig.innerHTML='';const multi=!d.hormone&&!d.flow&&!d.villus&&!d.tip&&!d.band&&!d.body&&!d.organ&&d.cols.length>=1;fig.classList.toggle('multi',multi);
  if(multi){for(let k=0;k<d.cols.length;k+=2){
    const syn=(Array.isArray(d.synergy)?d.synergy:d.synergy?[d.synergy]:[]).filter(y=>y.from>=k&&y.from<k+2&&y.to>=k&&y.to<k+2).map(y=>({...y,from:y.from-k,to:y.to-k}));
    const w=document.createElement('div');w.className='cellcard'+(isRight(d)?' wide':'');
    w.appendChild(draw({...d,cols:d.cols.slice(k,k+2),synergy:syn,margin:60}));fig.appendChild(w);}}
  else if(d.body)fig.appendChild(drawBody());
  else if(d.organ)fig.appendChild(drawOrgan(d.id));
  else if(d.band)fig.appendChild(drawBand(d.id));
  else if(d.tip)fig.appendChild(drawTip());
  else if(d.villus){fig.appendChild(drawVillus());const m=document.createElement('div');m.className='micro';m.appendChild(drawMicrovillus());fig.appendChild(m);}
  else fig.appendChild(d.hormone?drawHormone():d.flow?drawFlow(FLOWS[d.flow]):draw(d));
  if(!d.hormone&&!d.flow&&!d.villus&&!d.tip&&!d.band&&d.cols){const kk=drawKey(d);if(kk){const m=document.createElement('div');m.className='micro keyfig';m.appendChild(kk);fig.appendChild(m);}}
  fig.classList.remove('zin');void fig.offsetWidth;fig.classList.add('zin');
  const isAbs=si===0&&d.id!=='villus'&&!d.tip&&!d.band;const bk=$id('back');
  const backId=FROM&&FROM!==d.id?FROM:(d.back||((isAbs||d.tip||d.band)?'villus':null));
  bk.hidden=!backId;bk.dataset.go=backId||'villus';bk.textContent=backId==='villus'?'\u2190 Villus map':backId==='synergy'?'\u2190 Villus tip':backId==='body'?'\u2190 Body model':/^organ-/.test(backId||'')?'\u2190 Organ':'\u2190 Choose subset';
  const hn=$id('hint'),nc=d.cols?d.cols.length:0;hn.hidden=nc<3;hn.textContent=nc+' nutrients, 2 per enterocyte. The cells wrap to fit your screen width.';const lg=$id('legend');lg.hidden=!!d.hormone||!!d.villus||!!d.body||!!d.organ;lg.innerHTML=d.flow?LEG_FLOW:LEG_PATH;if(isAbs){const w=document.createElement('div');w.style.flex='0 0 100%';w.appendChild(glyphLegend());lg.appendChild(w);}
  const cards=$id('cards');cards.innerHTML='';
  (d.cardsList||d.cols.map(c=>({h:c.label,nut:c.nut,rows:c.card}))).forEach(c=>{
    const div=document.createElement('div');div.className='card';div.style.borderColor=NUT[c.nut].l;
    div.innerHTML=`<h3>${c.h}</h3><dl>${Object.entries(c.rows).map(([k,v])=>`<dt>${k}</dt><dd>${cite(v)}</dd>`).join('')}</dl>`;
    if(c.go){const b=document.createElement('button');b.type='button';b.className='go';b.textContent='Open close-up';b.onclick=()=>{FROM=CUR;render(c.go);$id('tabs').scrollIntoView({block:'start'});};div.appendChild(b);}
    cards.appendChild(div);
  });
  const refs=d.refs.length?' References: '+d.refs.map(n=>`{${n}}`).join(' ')+'.':'';
  $id('pnote').innerHTML=cite(d.note+refs)+(d.nz?'<br>'+cite(d.nz+(d.refs.length?' 參考文獻：'+d.refs.map(n=>`{${n}}`).join(' ')+'。':'')):'');
}

let root = null, onPage = null;
let LEG_PATH, NUT, CLS, REFS, REFDOI, D, BANDS, PARENT, FLOWS, ORGANS, SECTIONS, LEG_FLOW;
const $id = id => root.querySelector('#nf-' + id);

export function mount(el, data, cb) {
  root = el; onPage = cb;
  ({ NUT, CLS, REFS, REFDOI, D, BANDS, PARENT, FLOWS, ORGANS, SECTIONS, LEG_FLOW } = data);
  const tabs = $id('tabs');
  const secRow = document.createElement('div'); secRow.className = 'secs'; tabs.appendChild(secRow);
  SECTIONS.forEach((sec, si) => {
    const sb = document.createElement('button'); sb.type = 'button'; sb.role = 'tab'; sb.dataset.sec = si; sb.textContent = sec.name;
    sb.onclick = () => { FROM = null; render(sec.groups[0].ids[0]); }; secRow.appendChild(sb);
    sec.groups.forEach(g => {
      const row = document.createElement('div'); row.className = 'grp'; row.dataset.sec = si;
      if (g.name) { const gl = document.createElement('span'); gl.className = 'gl'; gl.textContent = g.name; row.appendChild(gl); }
      const gt = document.createElement('div'); gt.className = 'gtabs'; row.appendChild(gt);
      g.ids.forEach(id => { const d = D.find(x => x.id === id); const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.dataset.id = id; b.textContent = d.tab;
        b.onclick = () => { FROM = null; render(id); }; gt.appendChild(b); });
      tabs.appendChild(row);
    });
  });
  LEG_PATH = $id('legend').innerHTML = Object.entries(CLS).map(([k, v]) => `<span><i style="border-color:var(--${k})"></i>${v}</span>`).join('') + '<span>dashed arrow: paracellular route</span><span>dashed box: supporting pump, no solute flow</span><span>?: unresolved</span>';
  $id('refs').innerHTML = REFS.map(r => `<li>${r}</li>`).join('');
  $id('back').onclick = e => { const g = e.currentTarget.dataset.go || 'villus'; FROM = null; render(g); $id('tabs').scrollIntoView({ block: 'start' }); };
  return { show: id => { FROM = null; render(id); }, current: () => CUR };
}
