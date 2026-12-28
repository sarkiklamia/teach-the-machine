const $=id=>document.getElementById(id), page=$('page'), classes="airplane automobile bird cat deer dog frog horse ship truck".split(' '), nav={home:'Home',how:'How it works',lab:'Live laboratory',research:'Research',play:'Playground'}
let key=localStorage.lab||'',timer,s,labels=[],at=0,hide
function warn(m){$('notice').hidden=false;$('notice').textContent=m;clearTimeout(hide);hide=setTimeout(()=>$('notice').hidden=true,6500)}
window.onunhandledrejection=e=>warn(e.reason.message)
async function api(path,body,blob=false){
 const res=await fetch('/'+path,{method:body?'POST':'GET',headers:{'x-session':key,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:JSON.stringify(body)})
 if(!res.ok)throw Error((await res.json()).detail||'Request failed')
 return blob?res.blob():res.json()
}
const pct=n=>Number(n).toFixed(2)+'%', stats=obj=>'<div class=stats>'+Object.entries(obj).map(([k,v])=>`<div><b>${v}</b>${k}</div>`).join('')+'</div>', table=(headers,rows)=>`<div style="overflow:auto"><table><tr>${headers.map(h=>'<th>'+h+'</th>').join('')}</tr>${rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</table></div>`
const start='<a class="btn primary" href="#lab">Start a live experiment &nbsp; →</a>'
function heading(tag,title,desc){return `<small>${tag}</small><h1>${title}</h1><p>${desc}</p>`}
function home(){
 page.innerHTML=`<section class=hero><div><span class=tag>CIFAR-10 &nbsp; / &nbsp; Active learning</span><h1>Teach the<br><em>Machine</em></h1><b>What if one neural network could learn which examples another should study?</b><p>Choose labels for real images, fine-tune a CNN and measure what changed on a separate set of images.</p><div class=row>${start}<a href="#how" class=btn>Explore the architecture</a></div></div>
 <div class=board><div class=row><small>Sample gallery</small><small>RGB · 32 × 32</small></div><div class=mosaic>${Array.from({length:35},(_,i)=>`<img alt="" src="/tile/${i}">`).join('')}</div><div class=row><span>01 &nbsp; CNN</span>→<span>02 &nbsp; VQNN</span>+<span>03 &nbsp; VPLNN</span></div></div></section>
 <small>Learning to learn through human and artificial intelligence</small><h2>Three networks, two decisions</h2>
 <div class=cards><article><small>01 / CNN</small><h3>Predict a class</h3><p>The classifier sees the image and assigns a probability to each of ten classes.</p></article><article><small>02 / VQNN</small><h3>What should you label?</h3><p>A query network ranks images by estimated learning value. You supply the class.</p></article><article><small>03 / VPLNN</small><h3>Which labels can we trust?</h3><p>A reliability network checks confident predictions. Repeated agreement allows automatic labels.</p></article></div>
 <h2>Recorded E6 result · seed 42</h2>${stats({'Learning cycles':20,'Verified images':'3,000','Confirmed labels':'1,357','Official accuracy':'61.30%'})}
 <p>On 10,000 official test images, the complete model recognized 6,130. Stricter filtering improved pseudo-label precision on average but did not improve validation accuracy. <a href="#research">Explore the evidence →</a></p>
 <p class=muted>Sarkik Lamia · Oulad Dahman Zainab · Khoumais Malak &nbsp; / &nbsp; Supervised by Anass Belcaid</p>`
}
function how(){
 const nodes=[['Image pool','Start with 1,000 verified medoids. Keep eligible images in one pool. Reserve 500 internal images, 50 per class, for monitoring.'],['CNN','136,930 parameters. 32 × 32 RGB → 24, 48, 96, 96 convolution channels with batch normalization and ReLU. Three pools and global averaging produce 96 features. Dropout 0.3 precedes ten logits.'],['Features','Uncertainty, SVM proximity, geometry, committee disagreement, expected gradient, noise sensitivity and class deficit. Standardize using the original selector scalers. Smaller pools change distances and relative scores.'],['VQNN','3,585 parameters. 14 → 64 → 32 → 16 → sigmoid. ReLU layers and initial dropout 0.1. Learned by MSE on utility ranks from ten contexts using a lightweight classifier. Ranking is approximate. Margin sampling remained competitive.'],['Human','Request the highest scores, resolving ties by numeric ID. Your submitted labels join L. These images cannot also enter P.'],['VPLNN','1,089 parameters. When CNN confidence reaches 0.95, add agreement with 20 verified neighbors and consistency over ten transformations. B1 uses 16 → 32 → 16 → logistic output, trained with binary cross-entropy. Require reliability ≥ 0.90. Both selectors stay frozen.'],['Confirmation','Keep the last seven votes. Reset on a predicted class change. Five passes promote a permanent label to P. Other examples remain available for future queries.'],['Update','Fine-tune all CNN layers with fresh AdamW, learning rate 0.0003, decay 0.01, random crops, flips and label smoothing 0.05. Evaluate, then rescore the remaining pool.']]
 page.innerHTML=heading('Method','Follow one learning cycle','Select a stage to see which model acts and what happens next.')+`<div class=panel><div class=row>${nodes.map(([n],i)=>`<button id="step${i}">${i+1} · ${n}</button>`).join('')}</div><div id=explain></div></div>
 <div class=grid><div class=panel><small>Illustration only</small><h2>Five votes out of seven</h2><h3>✓ &nbsp; ✓ &nbsp; × &nbsp; ✓ &nbsp; ✓ &nbsp; × &nbsp; ✓</h3><p>With the same predicted class, the fifth pass in round seven confirms a pseudo-label. Repeated errors are still possible.</p></div>
 <div class=panel><small>Mathematics</small>${[['Prediction','Confidence = max p. Margin uncertainty = 1 − (largest p − second largest p). Entropy = −Σ p log(p) / log(10).'],['Query training','Gain = reward loss before − loss after adding one image. Rank the ten-context averages, then minimize mean squared rank error.'],['Reliability training','BCE = −y log r − (1−y) log(1−r), with y = 1 for correct CNN predictions.'],['CNN loss','CE = −Σ smoothed target × log p. Batch loss = Σ w CE / Σ w. Verified weight 1, automatic weight min(0.5, |L| / (2|P|)) for nonempty P.']].map(([n,t])=>`<details><summary>${n}</summary>${t}</details>`).join('')}</div></div>${start}`

 nodes.forEach(([n,t],i)=>$('step'+i).onclick=()=>{nodes.forEach((_,j)=>$('step'+j).className=i===j?'selected':'');$('explain').innerHTML=`<h2>${n}</h2><p>${t}</p>`})
 $('step0').click()
}
let dataset
async function research(){
 dataset=(await (await fetch('/cycles.csv')).text()).trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
 if(location.hash!=='#research')return
 page.innerHTML=heading('Recorded research · CIFAR-10','Does stricter filtering help?','All three strategies used VQNN. Across five seeds, adding B1 improved pseudo-label precision while reducing the number accepted.')+`<section class=panel><small>20 cycles · validation accuracy (%)</small><div class=row><select aria-label="Research seed" id=seed onchange="plot()"><option value="">Five-seed mean</option>${[42,123,456,789,2026].map(x=>'<option>'+x+'</option>').join('')}</select><b style="color:#7140b4">E4 · verified</b><b style="color:#204fd5">E5 · confidence</b><b style="color:#007664">E6 · combined</b></div><div id=curve></div><label>Replay through cycle <b id=round></b><input type=range min=1 max=20 value=20 oninput="plot()" id=range></label><div id=compare></div><a class=muted href="/cycles.csv">Recorded trajectories · download CSV ↓</a></section>
 <div class=grid><article class=panel><small>Validation · cycle 20 · five seeds</small><h2>The precision trade-off</h2><p>E5 accepted 1,864 images on average at 95.81% precision. E6 accepted 1,390 at 96.98%. Validation accuracy fell by 0.87 percentage points. Training exposure and future queries changed too.</p><p>All methods share VQNN, so this comparison cannot isolate its effect. Ships and airplanes accounted for 76% of E6 human acquisitions.</p></article>
 <article class=panel><small>Official test · E6 only · seed 42</small><h2>61.30% accuracy</h2><p>Cycle 20 · 6,130 of 10,000 correct · macro F1 61.07% · cross-entropy 1.122. The initial CNN reached 57.21% on a different validation split. Additional labels were used for selector development.</p><p><a href="/report">Report · chapters 7, 8 and 13 ↗</a></p></article></div>
 <section class=panel><small>Official test · E6 · seed 42 · cycle 20</small><h2>Where the classifier struggled</h2><p>Each class contains 1,000 test images. Recall measures the fraction recognized correctly. These numbers are recorded in the final classification report.</p>
 ${table(['Class','Precision','Recall','F1'],classes.map((x,i)=>[x,...[[72.5,57.2,63.95],[83.45,61.5,70.81],[53.45,38.7,44.90],[39.5,55.3,46.08],[62.07,43.7,51.29],[49.13,53.6,51.27],[66.14,66.6,66.37],[69.4,66,67.66],[69.5,86.6,77.11],[62.03,83.8,71.29]][i].map(pct)]))}</section>
 <section class=panel><small>Development evidence · separate from the official test</small><h2>What the selectors learned</h2><p>In the 100-query internal comparison, margin sampling narrowly outperformed VQNN. A high rank estimates useful information without guaranteeing an accuracy gain.</p><p>On the 5,000 internal images, B1 precision at 5% coverage was 94.8% versus 96.8% for confidence. At 20% coverage it reached 89.3% versus 87.9%. Changing coverage can reverse the comparison.</p></section>`;plot()
}
function graph(series,min,max,n){
 const px=i=>55+700*i/n,py=v=>195-170*(v-min)/(max-min)
 return `<svg class=plot viewBox="0 0 785 230" role=img aria-label="Accuracy by cycle">${Array.from({length:5},(_,i)=>{let v=min+(max-min)*i/4;return `<path stroke="#dce3ee" d="M55 ${py(v)}H755"/><text x="3" y="${py(v)+5}">${v.toFixed(1)}</text>`}).join('')}${series.map(([a,color])=>`<polyline stroke="${color}" stroke-width="3" fill="none" points="${a.map((v,i)=>px(i)+','+py(v)).join(' ')}"/>${a.map((v,i)=>`<circle cx="${px(i)}" cy="${py(v)}" r="4" fill="${color}"><title>${pct(v)}</title></circle>`).join('')}`).join('')}<text x="54" y="221">Start</text><text x="680" y="221">+${n} cycles</text></svg>`
}
function plot(){
 const t=+$('range').value,seed=$('seed').value,series=[],rows=[]
 $('round').textContent=t
 ;['E4','E5','E6'].forEach((m,i)=>{
 const avg=(c,k)=>{const a=dataset.filter(r=>r[0]==m&&(!seed||r[1]==seed)&&+r[2]==c);return a.reduce((s,r)=>s+Number(r[k]),0)/a.length}
 series.push([[57.2111,...Array.from({length:t},(_,j)=>avg(j+1,5))],['#7140b4','#204fd5','#007664'][i]])
 rows.push([m,avg(t,3),avg(t,4),pct(avg(t,5))])
 })
 $('curve').innerHTML=graph(series,54,66,20);$('compare').innerHTML=table(['Workflow','Verified','Confirmed','Validation'],rows)
}
function lab(){
 const recent=JSON.parse(localStorage.runs||'[]')
 page.innerHTML=heading('Interactive · E6','Live learning laboratory','Start from a frozen snapshot. You provide the labels and decide when to update the CNN.')+`<div class=cards><article><small>01 / Recommended</small><h2>Quick Start</h2><p>100 images · 3 labels per cycle · 1 epoch · up to 7 rounds. About 30 seconds of CPU work per early round on our laptop.</p><button class=primary onclick="begin('100')">Start with M0 →</button></article>
 <article><small>02 / Your dataset</small><h2>Custom experiment</h2><p>Choose a larger built-in sample or upload images as CSV or ZIP. Set the budget and thresholds before starting.</p><button onclick="$('setup').hidden=false;$('setup').scrollIntoView()">Configure experiment</button></article>
 <article><small>03 / Saved E6</small><h2>Resume research</h2><p>Continue from M4 with real votes, 19,600 candidates and 100 labels per round. First ranking may be cached. Later rounds take several minutes.</p><button onclick="begin('research')">Restore cycle 4</button></article></div>
 <form class=panel id=setup hidden><h2>Experiment configuration</h2><div class=grid><label>Candidate pool<select name=source onchange="$('up').hidden=this.value!='upload'"><option>100</option><option>500</option><option>1000</option><option value=upload>CSV or ZIP</option></select></label><label hidden id=up>Upload up to 16 MB<input type=file name=file accept=".csv,.zip"></label></div>
 <p>51–1,000 RGB images at 32 × 32. CSV uses image_id followed by red, green and blue planes in row order. ZIP accepts PNG and JPEG. Use IDs like img_001 for external images. Exact duplicates and protected matches are excluded. External provenance remains unknown.</p><p><a href="/sample?n=0">CSV template ↓</a> &nbsp; <a href="/sample">100-image example ↓</a></p>
 <div class=cards>${[['budget','Labels per cycle',3,1,100],['epochs','Epochs per cycle',1,1,5],['cycles','Maximum rounds',7,1,20],['seed','Training seed',42,0,999999],['cnn_min','CNN minimum',.95,.5,1],['b1_min','B1 minimum',.9,.5,1]].map(([k,n,v,min,max])=>`<label>${n}<input type=number name=${k} required value=${v} min=${min} max=${max} step=${min===.5?.01:1}></label>`).join('')}</div><button class=primary>Validate and measure M0</button></form>
 ${recent.length?'<h2>Saved on this server</h2>'+recent.map(([id,t,n])=>`<button onclick="openRun('${id}')">${n} · ${new Date(t).toLocaleString()} →</button> `).join(''):''}
 <details><summary>How the demonstration differs from the research</summary><p>The original E6 run used 20,000 candidates, 100 queries, five epochs and 20 rounds. Small pools change SVM and density features. Each live run uses 500 held-out internal images. Research validation used 9,000. Coverage varies naturally. Promotion requires five of seven votes. Pools smaller than 51 stop.</p></details>`
 $('setup').onsubmit=ev=>{ev.preventDefault();begin(null,new FormData(ev.target))}
}
async function begin(src,f=new FormData()){
 if(src)f.set('source',src)
 else {const cfg={};for(let [k,v] of f)if(!['file','source'].includes(k))cfg[k]=Number(v)
 f.set('config',JSON.stringify(cfg))}
 if(f.get('source')!=='upload')f.delete('file')
 let result=await api('start',f)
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
 const j=stage=='working'?({baseline:0,rank:1,review:3,train:4}[s.action]):({ready:s.history.length>1?5:1,annotate:2,review:3,done:5}[stage])
 page.innerHTML=`<div class=labhead><small>Live · ${s.source=='research'?'M4 continuation':'Interactive E6'} · ${stage}</small><a href="#lab">All sessions ↗</a></div><h1>${stage=='done'?'Experiment complete':'Learning laboratory'}</h1><p>CNN M${s.cycle} &nbsp; · &nbsp; ${c.budget} labels per cycle &nbsp; · &nbsp; ${c.epochs} epoch(s) &nbsp; · &nbsp; Seed ${c.seed} &nbsp; · &nbsp; Gates ${c.cnn_min} / ${c.b1_min}</p>
 <div class=steps>${['Prepare','Rank','Annotate','Confirm','Train','Evaluate'].map((x,i)=>`<span class="${j==i?'now':''}">${i+1} &nbsp; ${x}</span>`).join('')}</div>
 ${m?stats({'Completed cycles':s.cycle+' / '+c.cycles,'Verified L':m.verified,'Confirmed P':m.pseudo,'Remaining U':m.remaining,'Held-out accuracy':pct(m.accuracy)}):''}<section id=task class=panel></section>
 <details ${stage=='ready'&&s.history.length==1?'open':''}><summary>Dataset validation · ${r.eligible} eligible</summary><p>${r.total} submitted · ${r.duplicates} duplicates · ${r.conflicts} protected or conflicting · ${s.external?'External uploads, provenance unverified':'Original acquisition partition'}</p><div class=preview>${s.preview.map(x=>`<img alt="Pool sample" src="${x}">`).join('')}</div></details><div id=results></div>`
 const panel=$('task')
 if(stage=='working'){
 panel.innerHTML=`<h2>${s.message}</h2><progress></progress><p>Job ${s.job} · Updates continue if you leave this page.</p><button onclick="act('cancel')">Cancel at next safe step</button>`
 clearTimeout(timer);timer=setTimeout(refresh,1700)
 }else if(stage=='retry')panel.innerHTML=`<p>${s.message}</p><button onclick="act('retry')">Retry ${s.action}</button>`
 else if(stage=='annotate'){
 labels=JSON.parse(localStorage[key+s.cycle]||'null')||s.labels||[];at=0;annotate()
 }else if(stage=='review'){
 const b=s.summary
 panel.innerHTML=`<small>Before training · cycle ${s.cycle+1}</small><h2>Temporal confirmation</h2><p>${b.eligible} cleared the CNN gate. ${b.passed} passed both gates. ${b.pending} remain provisional. ${b.promoted} will enter training as new pseudo-labels.</p>
 <p>Training set · ${b.verified} verified + ${b.pseudo} confirmed. Pseudo-label weight ${b.pseudo?Math.min(.5,b.verified/(2*b.pseudo)).toFixed(3):'0'}. Actual correctness is measured separately after training for built-in samples.</p>
 <div class=row><button class=primary onclick="act('train')">Fine-tune CNN for ${c.epochs} epoch(s) →</button><button onclick="act('edit')">Edit labels</button></div>
 <p class=muted>Up to 100 eligible images · oldest vote first · zeros include unused positions</p>${table(['ID','Class','Confidence','B1','Last seven','Decision'],s.decisions.map(d=>[d.id,d.label,pct(d.confidence*100),pct(d.score*100),d.votes.join(' '),d.promoted?'Promote':d.votes.includes(1)?'Provisional':'Hold']))}`
 }else panel.innerHTML=stage=='done'?'<h2>Final evaluation</h2><p>Session closed. You can review its results or test the saved CNN.</p>':`<h2>${s.message}</h2><p>Use M${s.cycle} to score ${m.remaining} candidates. VQNN will select ${c.budget} images for your review. Reliability uses the same frozen snapshot.</p><div class=row><button class=primary onclick="act('rank')">Rank candidates for cycle ${s.cycle+1} →</button><button onclick="act('finish')">Finish experiment</button></div>`
 if(m&&['done','ready'].includes(stage))results(m)
}
function annotate(){
 const b=s.cards,n=b.length,x=b[at],k=labels.filter(Number.isInteger).length
 $('task').innerHTML=`<div class=grid><div class=center><small>Query ${at+1} / ${n}</small><h2>What do you see?</h2><img class=pic alt="Unlabeled image ${x.name}" src="${x.image}"><p>ID ${x.name}</p></div><div><h3>${n-k} labels remaining</h3><div class=classgrid>${classes.map((v,i)=>`<button class="${labels[at]===i?'selected':''}" onclick="choose(${i})">${v}</button>`).join('')}</div><div class=row><button onclick="move(-1)">Previous</button><button onclick="move(1)">Skip for now</button></div></div></div>
 <h3>Review your annotations</h3><div class=row>${b.map((v,i)=>`<button onclick="at=${i};annotate()"><img class=thumb alt="" src="${v.image}">${classes[labels[i]]||'Unlabeled'}</button>`).join('')}</div><button class=primary ${k<n?'disabled':''} onclick="act('review')">Confirm labels and inspect votes →</button>`
}
function move(i){at=(at+i+s.cards.length)%s.cards.length;annotate()}
function choose(i){labels[at]=i;localStorage[key+s.cycle]=JSON.stringify(labels);let next=s.cards.findIndex((_,j)=>!Number.isInteger(labels[j]));if(next>=0)at=next;annotate()}
function results(m){
 const h=s.history,d=m.accuracy-h[0].accuracy
 $('results').innerHTML=`<article class=panel><small>Independent monitoring · same 500 internal images</small><h2>${d>0?'+':''}${d.toFixed(2)} pp since starting</h2>
 ${h.length>1?graph([[h.map(v=>v.accuracy),'#204fd5']],Math.min(...h.map(v=>v.accuracy))-1,Math.max(...h.map(v=>v.accuracy))+1,h.length-1):''}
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
async function play(){
 page.innerHTML=heading('Model playground','One image, different CNNs','Compare actual class probabilities. A more confident prediction can still be wrong.')+`<div class=panel><form id=try class=row><label>Built-in image (0–99)<input name=index type=number min=0 max=99 value=0></label><label>Or RGB 32 × 32<input type=file name=file accept="image/png,image/jpeg"></label><button class=primary>Predict</button></form><div id=prediction></div></div>`
 $('try').onsubmit=async ev=>{ev.preventDefault();let f=new FormData(ev.target);if(!f.get('file').size)f.delete('file')
 const d=await api('predict',f)
 if(!$('prediction'))return
 $('prediction').innerHTML=`<img width=112 alt="Input" src="${d.image}"><div class=cards>${Object.entries(d.predictions).map(([n,p])=>`<article><small>${n}</small><h2>${classes[p.indexOf(Math.max(...p))]}</h2>${p.map((x,i)=>`${classes[i]} · ${pct(x*100)}<div class=bar><i style="width:${100*x}%"></i></div>`).join('')}</article>`).join('')}</div>`}
 $('try').requestSubmit()
}
function route(){
 $('notice').hidden=true
 clearTimeout(timer);window.scrollTo(0,0)
 let tab=location.hash.slice(1)||'home'
 $('tabs').innerHTML=Object.entries(nav).map(([k,n])=>`<a class="${(tab=='session'?'lab':tab)==k?'on':''}" href="#${k}">${n}</a>`).join('')
 const views={home,how,lab,research,play,session:key?refresh:lab}
 ;(Object.hasOwn(views,tab)?views[tab]:home)()
}
window.onhashchange=route;route()
