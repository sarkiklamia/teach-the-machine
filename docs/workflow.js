const nav={workflow:'Workflow',lab:'Live lab',challenge:'Challenge',play:'Playground',research:'Research'}
const paths={
workflow:'M8 3h8v5H8z M12 8v4H5v4m7-4h7v4M2 16h6v5H2zM16 16h6v5h-6z',
lab:'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M7 14h10',
challenge:'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 6m11-6h4q0 7-5 6m-5 4v5m-5 1h10',
play:'M5 3h14a2 2 0 0 1 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2zM3 17l5-5 4 4 4-6 5 6M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
research:'M4 3v17h17M8 15l4-5 3 2 6-7',
pool:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
cnn:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
rank:'M3 6h10M3 12h7M3 18h4M17 20V5m-4 4 4-4 4 4',
human:'M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2a7 5 0 0 1 10-5m1 4 2 2 6-7',
shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
tag:'M3 3h9l10 10-9 9L3 12zM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
tick:'M21 11v1a9 9 0 1 1-6-8M8 11l4 4 9-11',
tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z',
loop:'M21 10A9 9 0 0 0 5 6L3 9m0-6v6h6m-6 5a9 9 0 0 0 16 4l2-3m0 6v-6h-6',
next:'M9 5l7 7-7 7',arrow:'M4 12h16m-6-6 6 6-6 6',go:'M6 4v16l14-8z',
upload:'M4 15v5h16v-5M12 16V3M6 9l6-6 6 6',close:'M6 6l12 12M6 18 18 6'}
const icon=(id,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const steps=[
['pool','Image pool','Unlabeled CIFAR-10 images','ice','Start with the unknown','We set aside 20,000 CIFAR-10 training images and hid their labels. The CNN had already learned from 1,000 representative images called medoids. The public exercise uses original drawings.',{'Input':'32 × 32 RGB','Classes':'10','Local Quick Start':'100 images','Resume Research':'19,600 images'},'After each round, only images still waiting for a label return to the pool.'],
['cnn','CNN','Predict classes & extract features','cyan','Convolutional neural network','The CNN looks for patterns such as edges, textures and shapes. It turns each image into ten class probabilities and a compact description for the two selectors.',{'Parameters':'136,930','Conv. channels':'24 → 48 → 96 → 96','Image features':'96 values','Output':'10 probabilities'},'M0 is the starting CNN. M1 is the same network after one learning cycle. Only the CNN updates each round.'],
['rank','VQNN','Rank images for review','blue','Vector querying neural network','Which labels would help the CNN learn? VQNN scores every candidate using 14 features. The highest-ranked images go to a human. The rest take the purple path.',{'Parameters':'3,585','Layers':'14 → 64 → 32 → 16 → 1','Activation':'ReLU, then sigmoid','Training':'MSE · learning rate 0.0005'},'VQNN learned from measured changes in CNN performance. A high score estimates usefulness and cannot guarantee a gain. Its weights stay fixed.'],
['human','Human annotation','You choose the class','blue','Teach by example','Inspect each selected image and choose one of the ten classes. You can change your answers before the CNN starts training.',{'Research budget':'100 per cycle','Quick start':'10 per cycle','Choices':'10 classes'},'The lab hides the original answer. Your label becomes the training target, so a mistake can teach the model the wrong class.'],
['tick','Verified labels','Human-labeled set · L','blue','Labels you provide','These images stay in the training set. Both selectors use the verified examples as references when the next cycle begins.',{'Starting set':'1,000 medoids','Added in 20 cycles':'2,000 images','Training weight':'1.0 each'},'The research run used dataset labels to simulate a human. The lab uses your answers.'],
['shield','CNN + VPLNN','Check prediction reliability','purple','Vector pseudo-labeling neural network · B1','Can the CNN trust its prediction? For unqueried images with at least 95% CNN confidence, VPLNN estimates whether the predicted class is correct.',{'Parameters':'1,089','Layers':'16 → 32 → 16 → 1','Training':'Binary cross-entropy','Required scores':'CNN ≥ 95% · B1 ≥ 90%'},'B1 is the selected VPLNN. It adds neighbor agreement and consistency across image transformations to the 14 shared features. Each pass earns one vote.'],
['time','Temporal check','5 votes in 7 cycles','purple','Wait for consistent evidence','A single confident guess is risky. Both scores must pass together in at least five of the last seven cycles for the same class.',{'Window':'7 cycles','Minimum':'5 votes','Class changes':'Reset history'},'An image that falls short stays in the pool. It can earn another vote or be selected for a human in a later round.'],
['tag','Pseudo-labels','Machine-labeled set · P','purple','Learn from confident guesses','Once confirmed, the CNN’s predicted class becomes a training label. The image leaves the pool and keeps its assigned class.',{'Final E6 · seed 42':'1,357 confirmed','Weight per image':'At most 0.5','Used as verified':'Never'},'A pseudo-label can still be wrong. We limit its influence and keep it separate from the human reference set.'],
['tune','CNN fine-tuning','Learn from both sets','mint','Update the classifier','Start from the current CNN and train all its layers on the accumulated human labels and confirmed pseudo-labels. The two selectors stay frozen.',{'Optimizer':'AdamW · 0.0003','Batch size':'64','Research schedule':'5 epochs per cycle','Pseudo weight':'min(0.5, L / (2P)) for P > 0'},'One epoch is one pass through the training set. In Quick Start, one pass produces the next checkpoint.'],
['research','Evaluation','Measure progress & repeat','mint','Check what changed','Compare the updated model to its previous checkpoint on the same held-out images. A new cycle recalculates the features of the remaining pool.',{'Local monitoring':'500 separate images','Research validation':'9,000 images','Official test':'10,000 images','E6 test accuracy':'61.30% · seed 42'},'The official test result belongs to the original M20. Each lab activity uses its own evaluation set.']]
const ordered=[0,1,2,3,4,5,6,7,8,9]
const art=(name,desc='')=>`<img class="art" alt="${desc}" src="${name}.png">`
const artRow=()=>`<div class="artrow">${Object.keys(examples).map(x=>art(x)).join('')}</div>`
function votes(v){return '<span class="votes">'+v.map(x=>`<i class="${x?'yes':''}">${x?'✓':'·'}</i>`).join('')+'</span>'}
function diagram(i){
 if(i===1||i===8)return `<div class="inference">${art('jet','Pixel art airplane')}<svg viewBox="0 0 212 108" aria-label="Four convolutional blocks" role="img"><defs><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#39ffea" stop-opacity=".72"/><stop offset="1" stop-color="#1895ff" stop-opacity=".18"/></linearGradient></defs>
 <path d="M0 54H210 M0 54L40 10 180 36 210 54 180 72 40 98Z" fill="none" stroke="#63f4ff" stroke-opacity=".52" stroke-dasharray="3 4"/>
 ${[76,61,48,38].map((h,j)=>[0,1,2].map(k=>`<g transform="translate(${18+j*46+k*6} 54) skewY(-22)"><rect x="0" y="${-h/2+5}" width="${h*.39}" height="${h}" rx="3" stroke="#7be1ff" fill="url(#glass)"/>${Array.from({length:5},(_,r)=>`<path d="M2 ${-h*.33+r*h/6+5}h${h*.39-4}" stroke="#d7ffff" opacity=".32"/>`).join('')}</g>`).join('')).join('')}</svg><div class="output">${[21,54,100,35,14].map(w=>`<i style="width:${w}%"></i>`).join('')}</div></div><div class=caption><span>32 × 32</span><span>4 convolution blocks</span><span>10 classes</span></div>`
 if([2,5].includes(i)){
 const layers=i===2?[14,64,32,16,1]:[16,32,16,1], x=j=>22+j*275/(layers.length-1), y=(j,k)=>46+11*(k-(Math.min(layers[j],7)-1)/2)
 return `<svg class=network viewBox="0 0 320 112">${layers.map((n,j)=>Array.from({length:Math.min(n,7)},(_,k)=>j?Array.from({length:Math.min(layers[j-1],7)},(_,l)=>`<line x1="${x(j-1)}" y1="${y(j-1,l)}" x2="${x(j)}" y2="${y(j,k)}" stroke="currentColor" opacity=".25"/>`).join(''):'').join('')).join('')}${layers.map((n,j)=>Array.from({length:Math.min(n,7)},(_,k)=>`<circle cx="${x(j)}" cy="${y(j,k)}" r="3.4" fill="currentColor"/>`).join('')+`<text x="${x(j)}" y="105" text-anchor="middle" fill="currentColor" font-size="12">${n}</text>`).join('')}</svg>`}
 if(i===6||i===7)return `<div class="center">${votes([1,1,0,1,0,1,1])}<p>Example · 5 votes → confirmed</p></div>`
 if(i===9)return `<div class="center"><strong>57.21% → 61.72%</strong><p>M0 to M20 · research validation · seed 42</p></div>`
 return artRow()
}
function node(i){
 const [symbol,title,description,tone]=steps[i]
 return `<button class="node ${tone}" data-node="${i}" onclick="inspect(${i},true)" aria-controls="inspector"><span class="ico">${icon(symbol,22)}</span><span><b>${title}</b><em>${description}</em></span>${icon('next',16)}</button>`
}
function workflow(){
 page.innerHTML=`<div class="intro"><div><h1>The active learning loop</h1><p>People label the most useful images. The CNN can label others after repeated checks. Click a step to explore.</p></div><a class="btn primary" href="#lab">${icon('go',17)} ${hosted?'Try the live lab':'Start live lab'}</a></div>
 <section class="workspace"><div class="canvas"><svg id="wires" aria-hidden="true"></svg>
 <div class="flow">${node(0)}${node(1)}${node(2)}${node(3)}${node(4)}<span class=others>Others</span>${node(5)}${node(6)}${node(7)}${node(8)}${node(9)}</div>
 <button class="repeat" onclick="inspect(0,true)">${icon('loop',16)} Next cycle</button>
 </div><article id="inspector" aria-live="polite"></article></section>`
 inspect(1)
 observer=new ResizeObserver(connect)
 observer.observe(document.querySelector('.flow'));connect()
}
let observer
function connect(){
 const svg=$('wires');if(!svg)return
 const base=svg.getBoundingClientRect(), pos=i=>{let b=document.querySelector('[data-node="'+i+'"]').getBoundingClientRect();return {x:b.left-base.left+b.width/2,y:b.top-base.top+b.height/2,l:b.left-base.left,r:b.right-base.left,t:b.top-base.top,b:b.bottom-base.top}}
 const path=(d,color,loop=false)=>`<path d="${d}" stroke="${color}" stroke-width="1.6" ${loop?'stroke-dasharray="4 5"':''}/><path d="${d}" stroke="${color}" stroke-width="2.6" class="signal"/>`
 const arrow=(x,y,c,side=false)=>`<path d="M-4 -5L0 0 4 -5" stroke="${c}" stroke-width="1.8" transform="translate(${x} ${y}) rotate(${side?90:0})"/>`
 const p=pos(0),e=pos(9),r=base.width-Math.max(base.width*.036,9)
 svg.innerHTML=[[0,1,'#62c5df'],[1,2,'#639aff'],[2,3,'#639aff'],[3,4,'#639aff'],[2,5,'#ba90ff'],[5,6,'#ba90ff'],[6,7,'#ba90ff'],[4,8,'#58ddbb'],[7,8,'#58ddbb'],[8,9,'#58ddbb']].map(([a,b,c])=>{
 const A=pos(a),B=pos(b),mid=(A.b+B.t)/2,end=B.t-4
 if(a===2&&b===5)return path('M'+A.r+' '+A.y+'H'+(B.l-4),c)+'<path stroke="'+c+'" stroke-width="1.8" d="M'+(B.l-10)+' '+(A.y-4)+'l5 4-5 4"/>'
 return path('M'+A.x+' '+A.b+'V'+mid+'H'+B.x+'V'+end,c)+arrow(B.x,end,c)
 }).join('')+path('M'+e.r+' '+e.y+'H'+(r-12)+'q12 0 12 -12V'+(p.y+12)+'q0 -12 -12 -12H'+(p.r+4),'#457b82',true)+arrow(p.r+4,p.y,'#57b2a8',true)
}
function inspect(i,manual=false){
 const [symbol,title,desc,tone,full,text,params,note]=steps[i]
 document.querySelectorAll('.node').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.node===i))
 const el=$('inspector')
 el.className=tone
 el.innerHTML=`<div class="between"><small>Step ${String(i+1).padStart(2,'0')} / 10</small><div class="pager"><button aria-label="Previous step" onclick="inspect(${(i+9)%10})">${icon('next',17)}</button><button aria-label="Next step" onclick="inspect(${(i+1)%10})">${icon('next',17)}</button><button class=close aria-label="Close step" onclick="closeStep()">${icon('close',18)}</button></div></div>
 <h2>${i===5?'VPLNN':title}</h2><div class=fullname>${full}</div>
 <div class="picture">${diagram(i)}</div><p>${text}</p>
 <h4>${[1,2,5].includes(i)?'Model parameters':'At a glance'}</h4>
 <dl>${Object.entries(params).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
 <div class=hint>${note}</div>
 <a class="learn" href="#${[1,8].includes(i)?'play':i===9?'research':[6,7].includes(i)?'challenge':'lab'}">${[1,8].includes(i)?'Compare CNN predictions':i===9?'See the research':[6,7].includes(i)?'Try the challenge':'Explore the lab'} ${icon('arrow',17)}</a>`
 if(manual&&matchMedia('(max-width:850px)').matches){document.body.classList.add('detail');el.querySelector('.close').focus({preventScroll:true})}
 el.scrollTop=0
}
function closeStep(){document.body.classList.remove('detail');document.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('detail'))closeStep()})
