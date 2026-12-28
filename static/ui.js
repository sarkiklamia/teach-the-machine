const $=id=>document.getElementById(id), page=$('page'), classes="airplane automobile bird cat deer dog frog horse ship truck".split(' ')
const hosted=document.documentElement.dataset.mode==="tour"
let key=hosted?'':localStorage.lab||'',timer,s,labels=[],at=0,hide
function warn(m){$('notice').hidden=false;$('notice').textContent=m;clearTimeout(hide);hide=setTimeout(()=>$('notice').hidden=true,6500)}
window.onunhandledrejection=e=>warn(e.reason.message)
async function api(path,body,blob=false){
 const options={method:'GET',headers:{'x-session':key}}
 if(body!=null){
  options.method='POST'
  if(body instanceof FormData)options.body=body
  else{
   options.headers['Content-Type']='application/json'
   options.body=JSON.stringify(body)
  }
 }
 const res=await fetch('/'+path,options)
 if(!res.ok)throw Error((await res.json()).detail||'Request failed')
 return blob?res.blob():res.json()
}
const pct=n=>Number(n).toFixed(2)+'%', stats=obj=>'<div class=stats>'+Object.entries(obj).map(([k,v])=>`<div><b>${v}</b>${k}</div>`).join('')+'</div>', table=(headers,rows)=>`<div style="overflow:auto"><table><tr>${headers.map(h=>'<th>'+h+'</th>').join('')}</tr>${rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</table></div>`
function heading(tag,title,desc){return `<small>${tag}</small><h1>${title}</h1><p>${desc}</p>`}
let dataset
async function research(){
 dataset=(await (await fetch('cycles.csv')).text()).trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
 if(location.hash!=='#research')return
 page.innerHTML=heading('Recorded research · CIFAR-10','Does stricter filtering help?','Every strategy used VQNN to select 100 human labels per cycle. E4 stopped there. E5 added confident predictions. E6 also required VPLNN reliability. Drag the slider to compare them.')+`<section class=panel><small>20 cycles · validation accuracy (%)</small><div class=row><select aria-label="Research seed" id=seed onchange="plot()"><option value="">Five-seed mean</option>${[42,123,456,789,2026].map(x=>'<option>'+x+'</option>').join('')}</select><b style="color:#bd95ff">E4 · verified</b><b style="color:#6eaaff">E5 · confidence</b><b style="color:#60dfba">E6 · combined</b></div><div id=curve></div><label>Replay through cycle <b id=round></b><input type=range min=1 max=20 value=20 oninput="plot()" id=range></label><div id=compare></div><a class=muted href="cycles.csv">Recorded trajectories · download CSV ↓</a></section>
 <div class=grid><article class=panel><small>Validation · cycle 20 · five seeds</small><h2>The precision trade-off</h2><p>E5 accepted 1,864 images on average at 95.81% precision. E6 accepted 1,390 at 96.98%. Validation accuracy fell by 0.87 percentage points. Training exposure and future queries changed too.</p><p>All methods share VQNN, so this comparison cannot isolate its effect. Ships and airplanes accounted for 76% of E6 human acquisitions.</p></article>
 <article class=panel><small>Official test · E6 only · seed 42</small><h2>61.30% accuracy</h2><p>Cycle 20 · 6,130 of 10,000 correct · macro F1 61.07% · cross-entropy 1.122. The initial CNN reached 57.21% on a different validation split. Additional labels were used for selector development.</p>${hosted?'':'<p><a href="/report">Research report ↗</a></p>'}</article></div>
 <section class=panel><small>Official test · E6 · seed 42 · cycle 20</small><h2>Where the classifier struggled</h2><p>Each class contains 1,000 test images. Recall measures the fraction recognized correctly. These numbers are recorded in the final classification report.</p>
 ${table(['Class','Precision','Recall','F1'],classes.map((x,i)=>[x,...[[72.5,57.2,63.95],[83.45,61.5,70.81],[53.45,38.7,44.90],[39.5,55.3,46.08],[62.07,43.7,51.29],[49.13,53.6,51.27],[66.14,66.6,66.37],[69.4,66,67.66],[69.5,86.6,77.11],[62.03,83.8,71.29]][i].map(pct)]))}</section>
 <section class=panel><small>Development evidence · separate from the official test</small><h2>What the selectors learned</h2><p>In the 100-query internal comparison, margin sampling narrowly outperformed VQNN. A high rank estimates useful information without guaranteeing an accuracy gain.</p><p>On the 5,000 internal images, B1 precision at 5% coverage was 94.8% versus 96.8% for confidence. At 20% coverage it reached 89.3% versus 87.9%. Changing coverage can reverse the comparison.</p></section>`;plot()
}
function graph(series,min,max,n){
 const px=i=>55+700*i/n,py=v=>195-170*(v-min)/(max-min)
 return `<svg class=plot viewBox="0 0 785 230" role=img aria-label="Accuracy by cycle">${Array.from({length:5},(_,i)=>{let v=min+(max-min)*i/4;return `<path stroke="#29394e" d="M55 ${py(v)}H755"/><text x="3" y="${py(v)+5}">${v.toFixed(1)}</text>`}).join('')}${series.map(([a,color])=>`<polyline stroke="${color}" stroke-width="3" fill="none" points="${a.map((v,i)=>px(i)+','+py(v)).join(' ')}"/>${a.map((v,i)=>`<circle cx="${px(i)}" cy="${py(v)}" r="4" fill="${color}"><title>${pct(v)}</title></circle>`).join('')}`).join('')}<text x="54" y="221">Start</text><text x="680" y="221">+${n} cycles</text></svg>`
}
function plot(){
 const t=+$('range').value,seed=$('seed').value,series=[],rows=[]
 $('round').textContent=t
 ;['E4','E5','E6'].forEach((m,i)=>{
 const avg=(c,k)=>{const a=dataset.filter(r=>r[0]==m&&(!seed||r[1]==seed)&&+r[2]==c);return a.reduce((s,r)=>s+Number(r[k]),0)/a.length}
 series.push([[57.2111,...Array.from({length:t},(_,j)=>avg(j+1,5))],['#bd95ff','#6eaaff','#60dfba'][i]])
 rows.push([m,avg(t,3),avg(t,4),pct(avg(t,5))])
 })
 $('curve').innerHTML=graph(series,54,66,20);$('compare').innerHTML=table(['Workflow','Verified','Confirmed','Validation'],rows)
}
const quickNotice='<p class="hint" role="note"><strong>Quick Start is a small classroom demonstration.</strong> The full study used 20,000 candidates over 20 cycles. Confirmation requires five votes for the same class within seven cycles. A short run can finish with zero confirmed pseudo-labels.</p>'
function lab(){
 const recent=JSON.parse(localStorage.runs||'[]')
 page.innerHTML=heading('Live lab · E6','Teach the CNN','Choose where to begin. The CNN learns from your labels and confirmed predictions.')+`${rail(-1)}<div class="cards modes"><article>${artRow()}<small>01 / Recommended</small><h2>Quick Start</h2><p>Start with M0 and the first 100 images from our CIFAR-10 active learning pool. Label 10 images per cycle and train for one pass. Try up to 5 cycles.</p>${quickNotice}<button class=primary onclick="begin('100')">Start with M0 →</button></article>
 <article><div class="symbol purple">${icon("loop",42)}</div><small>02 / Saved E6</small><h2>Resume Research</h2><p>Continue from M4, the CNN after four research cycles. It keeps the votes and 19,600 remaining images. Label 100 per cycle and train for five passes.</p><button onclick="begin('research')">Restore cycle 4</button></article></div>
 ${recent.length?'<h2>Saved on this server</h2>'+recent.map(([id,t,n])=>`<button onclick="openRun('${id}')">${n} · ${new Date(t).toLocaleString()} →</button> `).join(''):''}
 <div class=bottomLinks><a href="#votes">Inspect the saved M4 votes before labeling →</a><a href="#teach">Try a short browser exercise →</a></div><details><summary>Where do the unlabeled images come from?</summary><p>We set aside 20,000 images from the CIFAR-10 training set for active learning. We hide their original labels during selection and training. Quick Start always uses the same first 100 eligible images. Resume Research starts after 400 images have already been labeled. Both modes measure progress on 500 separate images.</p></details>
 <details><summary>How the demonstration differs from the research</summary><p>The original E6 run used 20,000 candidates, 100 queries, five epochs and 20 rounds. Small pools change SVM and density features. Each live run uses 500 held-out internal images. Research validation used 9,000. Coverage varies naturally. Promotion requires five of seven votes. Ranking needs at least 51 images. After five cycles of 10 labels, at most 50 of the original 100 remain.</p></details>`
}
async function begin(src){
 if(!['100','research'].includes(src))return
 const f=new FormData()
 f.set('source',src)
 if(src==='100')f.set('config',JSON.stringify({budget:10,cycles:5}))
 if(window.launching)return
 window.launching=true
 const bs=[...page.querySelectorAll('button')]
 bs.forEach(b=>b.disabled=true)
 let result
 try{result=await api('start',f)}finally{window.launching=false;bs.forEach(b=>b.disabled=false)}
 localStorage.runs=JSON.stringify([[result.key,Date.now(),f.get('source')],...JSON.parse(localStorage.runs||'[]')])
 openRun(result.key)
}
function openRun(id){key=localStorage.lab=id;if(location.hash=='#session')refresh();else location.hash='session'}
async function act(action){
 await api('action',{action,cycle:s.cycle,labels:action==='review'?labels:[]});refresh()
}
function controls(){return `<div class=row><button onclick="download()">Export results ↓</button><a class=btn href="#play">Test this CNN</a><a class=btn href="#lab">All sessions</a></div>`}
async function download(){
 const link=document.createElement('a');link.href=URL.createObjectURL(await api('export',null,true));link.download='learning-cycle-'+s.cycle+'.zip';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
async function refresh(){
 clearTimeout(timer)
 const id=key
 try{s=await api('state')}catch(err){warn(err.message);if(location.hash=='#session')timer=setTimeout(refresh,6000);return}
 if(location.hash!='#session'||id!==key)return
 let m=s.history.at(-1),c=s.config,r=s.report,stage=s.stage
 const j=stage=='retry'?0:stage=='working'&&s.message.startsWith('Evaluating')?5:stage=='working'?({baseline:0,rank:1,review:3,train:4}[s.action]):({ready:s.history.length>1?5:1,annotate:2,review:3,done:5}[stage])
 page.innerHTML=`<div class=labhead><small>Live · ${s.source=='research'?'M4 continuation':'Interactive E6'} · ${stage}</small><a href="#lab">All sessions ↗</a></div><h1>${stage=='done'?'Experiment complete':'Teach the CNN'}</h1><p>CNN M${s.cycle} &nbsp; · &nbsp; ${c.budget} labels per cycle &nbsp; · &nbsp; ${c.epochs} training pass(es) &nbsp; · &nbsp; CNN ≥ ${Math.round(c.cnn_min*100)}% &nbsp; · &nbsp; B1 ≥ ${Math.round(c.b1_min*100)}%</p>
 ${rail(j)}${s.source==='research'&&s.cycle===4&&stage==='ready'?`<div class="panel decision"><div><small>Real checkpoint · four cycles completed</small><h2>584 images have four votes</h2><p>Label the 100 VQNN queries to continue training. To see how the automatic checks work first, explore the saved cycle. Return here via Saved sessions.</p></div><a class="btn" href="#votes">Inspect votes →</a></div>`:''}<p class="guide">${explain(j,s)}</p>
 ${m?stats({'Completed cycles':s.cycle+' / '+c.cycles,'Human labels · L':m.verified,'Pseudo-labels · P':m.pseudo,'In the pool · U':m.remaining,'Held-out accuracy':pct(m.accuracy)}):''}${s.source==='100'&&stage==='done'?quickNotice:''}<section id=task class=panel></section>
 <details ${stage=='ready'&&s.history.length==1?'open':''}><summary>Dataset validation · ${r.eligible} eligible</summary><p>${r.total} submitted · ${r.duplicates} duplicates · ${r.conflicts} protected or conflicting · ${s.external?'External uploads, provenance unverified':'Original acquisition partition'}</p><div class=preview>${s.preview.map(x=>`<img alt="Pool sample" src="${x}">`).join('')}</div></details><div id=results></div>`
 const panel=$('task')
 if(stage=='working'){
 panel.innerHTML=`<div class="progressPic">${icon(["pool","rank","human","time","tune","research"][j],36)}<h2>${progressText(s.message)}</h2></div><progress></progress><p>Work continues if you leave this page.</p><button onclick="act('cancel')">Cancel at next safe step</button>`
 clearTimeout(timer);timer=setTimeout(refresh,1700)
 }else if(stage=='retry')panel.innerHTML=`<p>${s.message}</p><button onclick="act('retry')">Retry ${s.action}</button>`
 else if(stage=='annotate'){
 labels=JSON.parse(localStorage[key+s.cycle]||'null')||s.labels||[];at=0;annotate()
 }else if(stage=='review'){
 const b=s.summary
 panel.innerHTML=`<small>Before training · cycle ${s.cycle+1}</small><h2>Temporal confirmation</h2>${stats({'Confident CNN':b.eligible,'Also pass B1':b.passed,'Waiting for votes':b.pending,'New pseudo-labels':b.promoted})}<p>Each image needs five votes for the same class in seven cycles. A class change resets the votes. ${s.cycle<4?`This is cycle ${s.cycle+1}. The earliest possible confirmation is cycle 5.`:`${b.promoted} new machine labels will join your ${c.budget} labels.`}</p>
 <p>Training set · ${b.verified} verified + ${b.pseudo} confirmed. Pseudo-label weight ${b.pseudo?Math.min(.5,b.verified/(2*b.pseudo)).toFixed(3):'0'}. Actual correctness is measured separately after training for built-in samples.</p>
 <div class=row><button class=primary onclick="act('train')">Fine-tune CNN for ${c.epochs} epoch(s) →</button><button onclick="act('edit')">Edit labels</button></div>
 <p class=muted>Up to 100 eligible images · oldest vote first · zeros include unused positions</p>${table(['ID','Class','Confidence','B1','Last seven','Decision'],s.decisions.map(d=>[d.id,d.label,pct(d.confidence*100),pct(d.score*100),votes(d.votes),d.promoted?'Promote':d.votes.includes(1)?'Provisional':'Hold']))}`
 }else panel.innerHTML=stage=='done'?'<h2>Final evaluation</h2><p>Session closed. You can review its results or test the saved CNN.</p>':`<h2>${s.message} · M${s.cycle}</h2><p>Use M${s.cycle} to score ${m.remaining} candidates. VQNN will select ${c.budget} images for your review. The other images will go through the confidence checks.</p><div class=row><button class=primary onclick="act('rank')">Rank candidates for cycle ${s.cycle+1} →</button><button onclick="act('finish')">Finish experiment</button></div>`
 if(m&&['done','ready'].includes(stage))results(m)
}
function annotate(){
 const b=s.cards,n=b.length,x=b[at],k=labels.filter(Number.isInteger).length
 $('task').innerHTML=`<div class=grid><div class=center><small>VQNN rank ${at+1} · ${n} selected</small><h2>What do you see?</h2><img class=pic alt="Unlabeled image ${x.name}" src="${x.image}"><p>ID ${x.name}</p></div><div><h3>${n-k} labels remaining</h3><p>VQNN ranks the pool by estimated learning value. The CNN’s guesses stay hidden while you label.</p><div class=classgrid>${classes.map((v,i)=>`<button class="${labels[at]===i?'selected':''}" onclick="choose(${i})">${v}</button>`).join('')}</div><div class=row><button onclick="move(-1)">Previous</button><button onclick="move(1)">Skip for now</button></div></div></div>
 <h3>Review your annotations</h3><div class=row>${b.map((v,i)=>`<button onclick="at=${i};annotate()"><img class=thumb alt="" src="${v.image}">${classes[labels[i]]||'Unlabeled'}</button>`).join('')}</div><button class=primary ${k<n?'disabled':''} onclick="act('review')">Confirm labels and inspect votes →</button>`
}
function move(i){at=(at+i+s.cards.length)%s.cards.length;annotate()}
function choose(i){labels[at]=i;localStorage[key+s.cycle]=JSON.stringify(labels);let next=s.cards.findIndex((_,j)=>!Number.isInteger(labels[j]));if(next>=0)at=next;annotate()}
function results(m){
 const h=s.history,d=m.accuracy-h[0].accuracy
 $('results').innerHTML=`<article class=panel><small>Independent monitoring · same 500 internal images</small><h2>${d>0?'+':''}${d.toFixed(2)} percentage points since starting</h2>
 ${h.length>1?graph([[h.map(v=>v.accuracy),'#6eaaff']],Math.min(...h.map(v=>v.accuracy))-1,Math.max(...h.map(v=>v.accuracy))+1,h.length-1):''}
 ${table(['Cycle','Accuracy','Macro F1','Cross-entropy','Epoch loss','Train + eval'],h.map(v=>[v.cycle,pct(v.accuracy),pct(v.f1),v.ce.toFixed(4),v.train_loss?.toFixed(4)||'—',v.seconds?v.seconds.toFixed(1)+' s':'—']))}
 <p>Training images ${m.verified+m.pseudo} · Confirmed precision ${m.correct==null||!m.pseudo?'unavailable':pct(100*m.correct/m.pseudo)} · Errors ${m.correct==null?'unknown':m.pseudo-m.correct}</p>
 <details><summary>Class distribution and confusion matrix</summary>${table(['Class','Queried','Pseudo',...classes],classes.map((c,i)=>[c,m.human[i],m.classes[i],...m.matrix[i]]))}<p>Rows are true classes. Columns after Pseudo show predicted counts.</p></details>
 ${h.length>1?`<h3>Image journey</h3><div class=row><input type=number aria-label="Image ID" id=jid value="${s.annotations[0].ids[0]}"><button onclick="journey()">Inspect observations</button></div><div id=path></div>`:''}
 ${controls()}</article>`
}
async function journey(){
 const data=await api('journey/'+Number($('jid').value))
 if(!$('path'))return
 $('path').innerHTML=`<img width=96 alt="Selected candidate" src="${data.image}">`+data.events.map(v=>`<details><summary>Cycle ${v.cycle} · ${v.pred} · utility ${v.utility.toFixed(4)} · ${v.queried?'Queried':v.promoted?'Promoted':v.B1==null?'Below confidence gate':'B1 '+v.B1.toFixed(3)+' · '+v.votes.join(' ')}</summary>${table(['Input','Raw value'],v.features.map((x,i)=>[data.features[i],x.toFixed(5)]))}</details>`).join('')
}
