import {dictionary,decode,unpack} from './codec.mjs'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const root=new URL(window.ATLAS_DATA,document.baseURI),fmt=n=>n.toLocaleString('en-US'),groups=['control','gvhd'],names=['Ctrl','GVHD']
const palette=['#287e70','#e18b49','#4868ae','#bf5573','#76a441','#8964b5','#4fa5bc','#cf9b16','#a8624b','#ca73b6','#235471','#69c4a3','#d65145','#7a865a','#7a9dd7','#86547b','#506067','#a06d29','#418fa4','#956bde']
const cache=new Map(),input=$('#analysis-gene')
let tissues,t,tab='rna',mod='rna',g='all',ann='celltype',gene='Cd3d',epoch=0,ds,cleanup=[],selected=-1
function clear(){for(const f of cleanup)f();cleanup=[];$('#content').replaceChildren();$('#analysis-options').hidden=true}
function message(s='',error=false){$('#notice').className=error?'error':'';$('#notice').textContent=s}
function fail(e){console.error(e);message('Unable to load this view. '+e.message,true)}
async function json(path){const r=await fetch(path);if(!r.ok)throw Error('File unavailable: '+path);return r.json()}
async function dataset(key){
 if(cache.has(key))return cache.get(key)
 const d=JSON.parse(new TextDecoder().decode(await unpack(new URL(key+'/index.json.gz',root))))
 if(d.key!==key||d.genes.length!==d.ng||d.x.length!==d.n||d.y.length!==d.n)throw Error('Mismatched data index')
 d.lower=d.genes.map(x=>x.toLowerCase())
 d.bounds=[d.x,d.y].map(axis=>axis.reduce(([lo,hi],x)=>[Math.min(lo,x),Math.max(hi,x)],[Infinity,-Infinity]))
 if(cache.size>=3)cache.delete(cache.keys().next().value)
 cache.set(key,d);return d
}
async function values(d,j){
 const b=Math.floor(j/d.width),url=file=>new URL(d.key+'/'+file+'.bin',root)
 const [dict,bytes]=await Promise.all([d.dict||unpack(url('values')).then(raw=>d.dict=dictionary(raw,d.n)),unpack(url(b))])
 const v=new Float64Array(d.n)
 decode(bytes,dict,Math.min(d.width,d.ng-b*d.width),(h,ids,vals)=>{for(let i=0;i<ids.length;i++)v[ids[i]]=vals[i]},j%d.width)
 return v
}
function rowsFor(d,layer,v){
 const a=d.ann[layer], sets=[...new Set(d.group)].sort(),rows=[]
 for(let i=0;i<a.labels.length;i++)for(const k of sets)rows.push({type:a.labels[i],group:groups[k],n:0,sum:0,positive:0})
 for(let i=0;i<d.n;i++){
  const row=rows[a.code[i]*sets.length+(sets.length===1?0:d.group[i])]
  row.n++;if(v){row.sum+=v[i];if(v[i]>0)row.positive++}
 }
 for(const r of rows){r.mean=r.n&&v?r.sum/r.n:null;r.pct=r.n&&v?100*r.positive/r.n:null;r.status=!r.n?'no_observations':v?'measured':'not_measured';r.key=d.key}
 return rows
}
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function csv(rows){return new Blob(['\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})}
function drawMap(canvas,d,layer,which,hero=false){
 const a=d.ann[layer],sp=layer!=='celltype_new',counts=a.labels.map(()=>0)
 const points=[]
 for(let i=0;i<d.n;i++)if(which==='all'||d.group[i]===Number(which)){points.push(i);counts[a.code[i]]++}
 let zoom=1,dx=0,dy=0,active=-1,drag
 const [[x0,x1],[y0,y1]]=d.bounds
 function paint(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
  const r=hero?2:Math.max(2,devicePixelRatio);canvas.width=w*r;canvas.height=h*r
  const c=canvas.getContext('2d');c.scale(r,r);c.fillStyle=hero?'transparent':'#fff';c.fillRect(0,0,w,h)
  const z=.91*zoom*Math.min(w/(x1-x0||1),h/(y1-y0||1))
  const radius=Math.min(3,Math.max(.78,Math.sqrt(w*h/d.n)*.45))*Math.sqrt(zoom)
  for(const i of points){
   const x=w/2+dx+(d.x[i]-(x1+x0)/2)*z,y=h/2+dy+(d.y[i]-(y1+y0)/2)*z*(sp?1:-1)
   if(x<0||x>w||y<0||y>h)continue
   c.fillStyle=active>=0&&active!==a.code[i]?'#e6eae9':palette[a.code[i]%palette.length]
   if(sp){const side=Math.max(.9,z*1.02);c.fillRect(x-side/2,y-side/2,side,side)}
   else{c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill()}
  }
 }
 const obs=new ResizeObserver(paint);obs.observe(canvas);paint()
 if(hero)return
 cleanup.push(()=>obs.disconnect())
 const legend=$('.legend')
 a.labels.forEach((label,i)=>{
  if(!counts[i])return
  const b=document.createElement('button');b.innerHTML='<b></b><span></span><small></small>';b.firstChild.style.background=palette[i%palette.length]
  b.children[1].textContent=label;b.lastChild.textContent=fmt(counts[i]);b.title=label+' · '+fmt(counts[i])
  b.onclick=()=>{active=active===i?-1:i;for(const item of legend.children)item.setAttribute('aria-pressed',item===b&&active!==-1);paint()};legend.append(b)
 })
 const reset=()=>{zoom=1;dx=dy=0;active=-1;all('.legend button').forEach(b=>b.setAttribute('aria-pressed',false));paint()}
 $('#reset').onclick=reset
 for(const b of all('[data-z]'))b.onclick=()=>{const old=zoom;zoom=Math.min(15,Math.max(.5,zoom*Number(b.dataset.z)));dx*=zoom/old;dy*=zoom/old;paint()}
 canvas.onpointerdown=e=>{drag=[e.clientX-dx,e.clientY-dy];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];paint()}}
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null
 $('#png').onclick=()=>{const out=document.createElement('canvas');out.width=canvas.width+460;out.height=Math.max(canvas.height+100,100+a.labels.length*45);const c=out.getContext('2d');c.fillStyle='white';c.fillRect(0,0,out.width,out.height);c.drawImage(canvas,0,85);c.fillStyle='#163c32';c.font='bold 30px Arial';c.fillText(t.name+' · '+(sp?'Stereo-seq':'UMAP')+' · '+(which==='all'?'Ctrl + GVHD':names[which])+' · '+layer,28,50);c.font='23px Arial';a.labels.forEach((v,i)=>{c.fillStyle=palette[i%palette.length];c.fillRect(canvas.width+14,95+45*i,20,20);c.fillStyle='#254138';c.fillText(v+'  '+counts[i],canvas.width+45,113+45*i,400)});out.toBlob(b=>save(b,d.key+'-'+layer+'-'+which+'.png'))}
 $('#obs').onclick=()=>save(csv([['Index','Group','X','Y',layer],...points.map(i=>[i+1,names[d.group[i]],d.x[i],d.y[i],a.labels[a.code[i]]])]),d.key+'-'+layer+'-'+which+'.csv')
}
function atlas(d,layer){
 $('#content').innerHTML='<div class="figure-area"><div class="atlas-plot"><canvas role="img" aria-label="Annotated tissue plot"></canvas><div class="legend"></div></div><div class="figure-meta"><span></span><button class="button subtle" data-z="0.77" aria-label="Zoom out">−</button><button class="button subtle" data-z="1.3" aria-label="Zoom in">+</button><button id="reset" class="button subtle">Reset</button><button id="png" class="button subtle">PNG</button><button id="obs" class="button subtle">CSV</button></div></div><p class="list-caption"></p>'
 $('.figure-meta span').textContent=(mod==='rna'?'UMAP':'Stereo-seq')+' · '+(g==='all'?'Both groups':names[g])+' · '+layer
 $('.list-caption').textContent='Select a label to highlight it. Drag to pan.'+(mod==='spatial'?' Each bin uses the stored x and y coordinates, with y increasing downwards.':' Coordinates from '+d.coord+' are fixed across groups.')
 drawMap($('.atlas-plot canvas'),d,layer,g)
}
async function analyze(data,layer,id){
 const d=data[0],spatial=mod==='spatial',paired=data.length===2
 const matches=ds.genes.filter(x=>x.toLowerCase()===gene.toLowerCase())
 input.value=gene
 if(!ds.genes.includes(gene)&&matches.length>1){message('Several matches. Select an exact gene symbol.');return}
 if(!matches.length){message('No matching gene in this dataset. Search for a different symbol.',true);return}
 const symbol=ds.genes.includes(gene)?gene:matches[0]
 gene=input.value=symbol;message('Loading '+symbol+'…')
 const [vecs,{mountBars},{mountFeaturePlots}]=await Promise.all([
  Promise.all(data.map(d=>{const j=d.genes.indexOf(symbol);return j<0?null:values(d,j)})),
  import('../viewer/assets/analysis-bars-BdgNlRzm.js'),import('../viewer/assets/analysis-plots-k9HYsdfi.js')])
 if(id!==epoch)return
 const pointsByGroup={},measured=new Set(),rows=[];let max=0
 for(const [j,current] of data.entries()){
  const a=current.ann[layer],v=vecs[j];rows.push(...rowsFor(current,layer,v))
  for(let i=0;i<current.n;i++){
   const k=groups[current.group[i]],value=v?v[i]:null
   if(v){max=Math.max(max,value);measured.add(k)}
   ;(pointsByGroup[k]??=[]).push({x:current.x[i],y:current.y[i],id:'#'+(i+1),value,type:a.labels[a.code[i]]})
  }
 }
 const sets=groups.filter(k=>pointsByGroup[k])
 if(paired){
  const labelSet=[...new Set(rows.map(r=>r.type))].sort()
  const byLabel=new Map(rows.map(r=>[JSON.stringify([r.type,r.group]),r]))
  rows.splice(0,rows.length,...labelSet.flatMap(type=>sets.map((group,i)=>byLabel.get(JSON.stringify([type,group]))||{type,group,n:0,mean:null,pct:null,status:'no_observations',key:data[i].key})))
 }
 const unavailable=sets.filter(k=>!measured.has(k))
 message(unavailable.length?'Gene is not measured in '+unavailable.map(k=>names[groups.indexOf(k)]).join(' and ')+'. Missing values are shown as N/A.':max?'':'No expression detected for this gene in the selected data.')
 $('#content').innerHTML='<section class="analysis-result"><div class="analysis-result-head"><h4 id="chart-title"></h4><button class="button subtle" id="csv">Download CSV</button></div><p class="analysis-muted" id="method"></p><div class="analysis-bars"></div><details class="analysis-details"><summary>Expression by group and annotation</summary><div class="analysis-table-scroll"><table><thead><tr><th>Annotation</th><th>Group</th><th>Mean</th><th>Observations</th><th>Detected</th></tr></thead><tbody id="numbers"></tbody></table></div></details></section><section class="analysis-result"><h4 id="feature"></h4><p class="analysis-muted" id="subtitle"></p><div class="analysis-map-host"></div></section>'
 $('#chart-title').textContent=gene+' · Mean expression by '+(mod==='rna'?'cell type':'bin annotation')
 $('#method').textContent=d.unit+' · '+layer+' · Zeros included. '+(new Set(rows.map(r=>r.type)).size>6?'Use the slider to view more labels.':'')
 $('#feature').textContent=gene+(mod==='rna'?' · UMAP FeaturePlot':' · Spatial FeaturePlot')
 $('#subtitle').textContent=!spatial?'Shared axes and color scale. Zoom and pan are linked.':paired?'Independent sections in their original coordinates. The expression scale is shared. Sections are not aligned.':'Expression in the selected section. The scale is specific to this section.'
 const lines=[['Tissue','Dataset','Gene','Layer','Annotation field','Label','Group','Mean','N','Detected (%)','Status']]
 for(const r of rows){
  const gn=names[groups.indexOf(r.group)],tr=$('#numbers').insertRow()
  for(const s of [r.type,gn,r.mean===null?'N/A':+r.mean.toPrecision(6),r.n,r.pct===null?'—':r.pct.toFixed(2)+'%'])tr.insertCell().textContent=s
  lines.push([t.name,r.key,symbol,d.unit,layer,r.type,gn,r.mean,r.n,r.pct,r.status])
 }
 const key=data.map(x=>x.key).join('+')
 $('#csv').onclick=()=>save(csv(lines),key+'-'+symbol.replace(/[^a-z0-9_.-]/ig,'_')+'-'+layer+'.csv')
 const bars=$('.analysis-bars')
 let disposeBars,span
 const fitBars=()=>{const next=bars.clientWidth<500?2:bars.clientWidth<750?4:6
  if(next===span)return
  span=next;disposeBars?.();disposeBars=mountBars(bars,rows,sets,d.unit)}
 fitBars()
 const resizeBars=new ResizeObserver(fitBars);resizeBars.observe(bars)
 cleanup.push(()=>{resizeBars.disconnect();disposeBars?.()})
 cleanup.push(mountFeaturePlots($('.analysis-map-host'),{groups:sets,modality:mod,dataset:{unit:d.unit,yDown:true,coordinateUnit:'Section coordinates'}},{pointsByGroup,max,measured},null,fail))
 $('#content').dataset.ready=key+'|'+symbol+'|'+layer
}
function update(){render().catch(fail)}
async function render(){
 const id=++epoch;clear();ds=null;delete $('#content').dataset.ready;message('Loading data…')
 if(!t.spatial&&mod==='spatial'){mod='rna';if(tab==='spatial')tab='rna';g='all'}
 if(mod==='spatial'&&tab!=='analysis'&&g==='all')g='0'
 const analysis=tab==='analysis',sp=mod==='spatial'
 $('#mod').value=mod;$('#mod option[value=spatial]').disabled=!t.spatial
 $('#modbox').hidden=$('#search').hidden=!analysis;$('#groups').hidden=analysis&&!sp;$('#annbox').hidden=!sp
 $('#ann option[value=celltype]').textContent=t.key==='Brain_data'?'Anatomical region':'Cell type'
 $('#ann').value=ann;$('#tissue').textContent=t.name;$('#tissue-en').textContent=sp?'Stereo-seq':'10x Genomics'
 $('#count').textContent='';input.disabled=true
 for(const b of all('[data-tab]')){b.setAttribute('aria-pressed',b.dataset.tab===tab);b.disabled=b.dataset.tab==='spatial'&&!t.spatial;b.title=b.disabled?'No spatial section for this tissue':''}
 for(const b of all('[data-g]')){b.hidden=sp&&!analysis&&b.dataset.g==='all';b.setAttribute('aria-pressed',b.dataset.g===g)}
 for(const b of all('.organ'))b.setAttribute('aria-pressed',b.dataset.key===t.key)
 const keys=sp?(g==='all'?t.spatial:[t.spatial[+g]]):[t.key]
 const data=await Promise.all(keys.map(dataset));if(id!==epoch)return
 const d=data[0],features=data.length===1?d.genes:[...new Set(data.flatMap(x=>x.genes))]
 ds={genes:features,lower:data.length===1?d.lower:features.map(x=>x.toLowerCase())};input.disabled=false
 const layer=sp?ann:'celltype_new'
 $('#count').textContent=fmt(sp?data.reduce((n,x)=>n+x.n,0):analysis||g==='all'?d.n:d.group.filter(k=>k===+g).length)+(sp?' bins':' cells')+' · '+fmt(features.length)+' genes'
 message()
 if(analysis)await analyze(data,layer,id);else atlas(d,layer)
}
function search(value){gene=value.trim();$('#analysis-options').hidden=true;update()}
$('#search').onsubmit=e=>{e.preventDefault();search(input.value)}
function suggest(){
 const box=$('#analysis-options'),q=input.value.trim().toLowerCase();box.replaceChildren();selected=-1
 if(!q||!ds){box.hidden=true;return}
 let top=[],more=[]
 ds.lower.forEach((v,i)=>{if(v===q)top.unshift(i);else if(v.startsWith(q)&&top.length<12)top.push(i);else if(more.length<10&&v.includes(q))more.push(i)})
 for(let i of [...top,...more].slice(0,10)){let li=document.createElement('li'),btn=document.createElement('button');btn.type='button';btn.textContent=ds.genes[i];btn.onclick=()=>search(btn.textContent);li.append(btn);box.append(li)}
 box.hidden=!box.childElementCount
}
input.oninput=suggest;input.onfocus=suggest
input.onkeydown=e=>{const box=$('#analysis-options');if(box.hidden)return
 if(e.key==='Escape')box.hidden=true
 if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();selected=(selected+(e.key==='ArrowDown'?1:-1)+box.childElementCount)%box.childElementCount;[...box.children].forEach((el,i)=>el.setAttribute('aria-selected',i===selected));box.children[selected].scrollIntoView({block:'nearest'})}
 if(e.key==='Enter'&&selected>=0){e.preventDefault();search(box.children[selected].textContent)}}
document.addEventListener('click',e=>{if(!$('#search').contains(e.target))$('#analysis-options').hidden=true})
for(const b of all('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab;if(tab!=='analysis'&&mod!==tab){mod=tab;g=mod==='rna'?'all':'0'}else if(tab==='analysis'&&mod==='spatial')g='all';update()}
for(const b of all('[data-g]'))b.onclick=()=>{g=b.dataset.g;update()}
$('#mod').onchange=e=>{mod=e.target.value;g='all';update()}
$('#ann').onchange=e=>{ann=e.target.value;update()}
async function init(){
 tissues=await json('./assets/catalog.json');t=tissues[0]
 let cells=0,bins=0
 for(const item of tissues){
  const btn=document.createElement('button');btn.className='organ';btn.dataset.key=item.key
  btn.innerHTML='<i class="organ-dot"></i><span class="organ-name"><strong></strong><small></small></span>';btn.querySelector('strong').textContent=item.name;btn.querySelector('small').textContent=item.spatial?'Single-cell + spatial':'Single-cell only';btn.onclick=()=>{t=item;update()};$('#tissues').append(btn)
  cells+=item.ctrl+item.gvhd;bins+=(item.b||0)+(item.g||0)
  for(const line of [[item.name,'Single-cell',fmt(item.ctrl),fmt(item.gvhd),fmt(item.genes)],...(item.spatial?[[item.name,'Spatial',fmt(item.b),fmt(item.g),fmt(item.bg)+' / '+fmt(item.gg)]]:[])]){
   const tr=$('#coverage tbody').insertRow();for(const x of line)tr.insertCell().textContent=x
  }
 }
 $('#stats').textContent=fmt(cells)+' cells · '+fmt(bins)+' spatial bins · '+tissues.filter(t=>t.spatial).length*2+' sections'
 await render()
 const h=await dataset('Colon_data');drawMap($('#hero'),h,'celltype_new','all',true)
 $('#hero-note').textContent='Colon · '+fmt(h.n)+' cells · Integrated UMAP'
}
init().catch(fail)
