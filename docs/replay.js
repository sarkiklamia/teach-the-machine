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
function how(){
 const nodes=[['Image pool','Start with 1,000 verified medoids. Keep eligible images in one pool. Reserve 500 internal images, 50 per class, for monitoring.'],['CNN','136,930 parameters. 32 × 32 RGB → 24, 48, 96, 96 convolution channels with batch normalization and ReLU. Three pools and global averaging produce 96 features. Dropout 0.3 precedes ten logits.'],['Features','Uncertainty, SVM proximity, geometry, committee disagreement, expected gradient, noise sensitivity and class deficit. Standardize using the original selector scalers. Smaller pools change distances and relative scores.'],['VQNN','3,585 parameters. 14 → 64 → 32 → 16 → sigmoid. ReLU layers and initial dropout 0.1. Learned by MSE on utility ranks from ten contexts using a lightweight classifier. Ranking is approximate. Margin sampling remained competitive.'],['Human','Request the highest scores, resolving ties by numeric ID. Your submitted labels join L. These images cannot also enter P.'],['VPLNN','1,089 parameters. When CNN confidence reaches 0.95, add agreement with 20 verified neighbors and consistency over ten transformations. B1 uses 16 → 32 → 16 → logistic output, trained with binary cross-entropy. Require reliability ≥ 0.90. Both selectors stay frozen.'],['Confirmation','Keep the last seven votes. Reset on a predicted class change. Five passes promote a permanent label to P. Other examples remain available for future queries.'],['Update','Fine-tune all CNN layers with fresh AdamW, learning rate 0.0003, decay 0.01, random crops, flips and label smoothing 0.05. Evaluate, then rescore the remaining pool.']]
 page.innerHTML=heading('Method','Follow one learning cycle','Select a stage to see which model acts and what happens next.')+`<div class=panel><div class=row>${nodes.map(([n],i)=>`<button id="step${i}">${i+1} · ${n}</button>`).join('')}</div><div id=explain></div></div>
 <div class=grid><div class=panel><small>Illustration only</small><h2>Five votes out of seven</h2><h3>✓ &nbsp; ✓ &nbsp; × &nbsp; ✓ &nbsp; ✓ &nbsp; × &nbsp; ✓</h3><p>With the same predicted class, the fifth pass in round seven confirms a pseudo-label. Repeated errors are still possible.</p></div>
 <div class=panel><small>Mathematics</small>${[['Prediction','Confidence = max p. Margin uncertainty = 1 − (largest p − second largest p). Entropy = −Σ p log(p) / log(10).'],['Query training','Gain = reward loss before − loss after adding one image. Rank the ten-context averages, then minimize mean squared rank error.'],['Reliability training','BCE = −y log r − (1−y) log(1−r), with y = 1 for correct CNN predictions.'],['CNN loss','CE = −Σ smoothed target × log p. Batch loss = Σ w CE / Σ w. Verified weight 1, automatic weight min(0.5, |L| / (2|P|)) for nonempty P.']].map(([n,t])=>`<details><summary>${n}</summary>${t}</details>`).join('')}</div></div><a class="btn primary" href="#research">View results →</a>`

 nodes.forEach(([n,t],i)=>$('step'+i).onclick=()=>{nodes.forEach((_,j)=>$('step'+j).className=i===j?'selected':'');$('explain').innerHTML=`<h2>${n}</h2><p>${t}</p>`})
 $('step0').click()
}
let dataset
async function research(){
 dataset=(await (await fetch('cycles.csv')).text()).trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
 if(location.hash!=='#research')return
 page.innerHTML=heading('Recorded research · CIFAR-10','Does stricter filtering help?','All three strategies used VQNN. Across five seeds, adding B1 improved pseudo-label precision while reducing the number accepted.')+`<section class=panel><small>20 cycles · validation accuracy (%)</small><div class=row><select aria-label="Research seed" id=seed onchange="plot()"><option value="">Five-seed mean</option>${[42,123,456,789,2026].map(x=>'<option>'+x+'</option>').join('')}</select><b style="color:#7140b4">E4 · verified</b><b style="color:#204fd5">E5 · confidence</b><b style="color:#007664">E6 · combined</b></div><div id=curve></div><label>Replay through cycle <b id=round></b><input type=range min=1 max=20 value=20 oninput="plot()" id=range></label><div id=compare></div><a class=muted href="cycles.csv">Recorded trajectories · download CSV ↓</a></section>
 <div class=grid><article class=panel><small>Validation · cycle 20 · five seeds</small><h2>The precision trade-off</h2><p>E5 accepted 1,864 images on average at 95.81% precision. E6 accepted 1,390 at 96.98%. Validation accuracy fell by 0.87 percentage points. Training exposure and future queries changed too.</p><p>All methods share VQNN, so this comparison cannot isolate its effect. Ships and airplanes accounted for 76% of E6 human acquisitions.</p></article>
 <article class=panel><small>Official test · E6 only · seed 42</small><h2>61.30% accuracy</h2><p>Cycle 20 · 6,130 of 10,000 correct · macro F1 61.07% · cross-entropy 1.122. The initial CNN reached 57.21% on a different validation split. Additional labels were used for selector development.</p><p><a href="https://github.com/sarkiklamia/teach-the-machine/blob/main/MODEL_CONTRACTS.md">Model contracts ↗</a></p></article></div>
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

function showReplay(){
 $('tabs').innerHTML='<a href="#how">How it works</a><a href="#research">Research</a>'
 if(location.hash=='#how')how()
 else if(location.hash=='#research')research()
 else location.hash='research'
}
window.onhashchange=showReplay
showReplay()
