const repo='https://github.com/sarkiklamia/teach-the-machine'
const stages=['Prepare','Rank','Annotate','Confirm','Train','Evaluate'],symbols=['pool','rank','human','time','tune','research']
function rail(j){return `<div class="steps">${stages.map((x,i)=>`<button class="${j===i?'now':j>i?'done':''}" disabled>${icon(j>i?'tick':symbols[i],22)} ${x}</button>`).join('')}</div>`}
function explain(j,state){
 return ['Check the dataset and measure the CNN on 500 separate images.','VQNN estimates which images could help the model learn most. Its top choices are yours to label.','You are the teacher. Choose a class for every image and review your answers.','The other images need both a confident CNN prediction and a high reliability score from VPLNN (B1).','The CNN learns from your labels and any confirmed pseudo-labels. Both selectors stay fixed.','Compare accuracy on the same 500 images. It can go up or down.'][j]+(['ready','done'].includes(state.stage)?' '+modelNote(state.cycle):'')
}
function modelNote(t){return t===0?'M0 is the starting CNN, trained on 1,000 labeled images.':`M${t} is the CNN after ${t===1?'one completed learning cycle':t+' completed learning cycles'}.`}
function progressText(m){
 const text={clean:'Reading images with the CNN',F16:'Checking sensitivity to noise',F01_F02_F04_F15_F18:'Measuring uncertainty',F12_F14:'Comparing several classifiers',F09_F10:'Comparing image features',F11:'Measuring local similarity',vqnn:'Ranking images for you',F19:'Checking nearby labels',F20:'Testing transformed images',vplnn:'Estimating label reliability'}
 return text[m]||(m.startsWith('svm')?'Estimating class boundaries':m)
}
let quizItems=[]
function pictureQuiz(model,prev,choice){
 if(!prev)quizItems=Array.from({length:50},(_,i)=>i).sort(()=>Math.random()-.5).slice(0,5)
 const count=prev?.done||0
 const j=quizItems[count],d={done:count,human:prev?.human||0,machine:prev?.machine||0,model}
 if(prev){
  const p=model?lesson.final[j]:probabilities(lesson.logits[j+100])
  d.true=lesson.test[j];d.guess=topIndex(p);d.confidence=p[d.guess]
  d.done++;d.human+=Number(choice===d.true);d.machine+=Number(d.guess===d.true)
 }
 d.item=100+quizItems[d.done]
 return d
}
function mystery(d){return hosted?tile(d.item).replace('class="pixel"','class="pic pixel"'):`<img class=pic alt="Mystery image" src="${d.image}">`}
function challenge(){
 const source=hosted
  ? 'Each game draws five images from 50 original pixel illustrations made for this website. They also appear in the Quick Start evaluation. The CNN’s guesses were recorded on these drawings.'
  : 'Each game draws five real photos from the 2,000 CIFAR-10 images reserved for selector validation. The CNN runs on each photo when you answer.'
 page.innerHTML=heading('Challenge · 5 rounds','Human vs CNN','Choose a class for each 32 × 32 image. After you answer, see the correct label and the CNN’s guess.')+`
 <section id="arena" class="panel arena quizIntro">
 <div class="quizVisual cyan" aria-hidden="true">${icon('challenge',54)}${hosted?artRow():''}</div>
 <div><h2>Choose your opponent</h2>
 <p><b>M0</b> is the starting classifier. <b>M20</b> has completed 20 active learning cycles.</p>
 <div class="row"><button class="primary" onclick="quiz(20)">Play M20 →</button><button onclick="quiz(0)">Play M0</button></div>
 <div class="hint"><b>Where do the images come from?</b><br>${source} The game is separate from the official CIFAR-10 test.</div></div></section>`
}
let matchId=0
async function quiz(model,prev,choice){
 const seq=++matchId,f=new FormData()
 f.set('model',model)
 if(prev){f.set('game',prev.game);f.set('answer',choice)}
 const a=$('arena');a.className='panel arena';a.querySelectorAll('button').forEach(b=>b.disabled=true)
 let d
 try{d=hosted?pictureQuiz(model,prev,choice):await api('quiz',f)}catch(err){if($('arena')===a)challenge();throw err}
 if(seq!==matchId||$('arena')!==a)return
 const score=n=>`<div class=between><small>Round ${n} of 5</small><b>You &nbsp; ${d.human} &nbsp; · &nbsp; M${model} &nbsp; ${d.machine}</b></div>`
 const ask=()=>{
 a.innerHTML=score(d.done+1)+`<div class=grid><div class=center>${mystery(d)}</div><div><h2>What’s in the image?</h2><div class=classgrid>${classes.map(c=>`<button>${c}</button>`).join('')}</div></div></div>`
 a.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>quiz(model,d,i))
 }
 if(!prev)return ask()
 const done=d.done===5
 a.innerHTML=score(d.done)+`<div class=grid><div class=center>${mystery(prev)}</div><div><h2>${choice===d.true?'You got it!':'It was '+classes[d.true]+'.'}</h2><p>Correct label · <b>${classes[d.true]}</b></p><p>Your answer · ${classes[choice]}</p><p>M${model} guessed ${classes[d.guess]} with ${pct(100*d.confidence)} confidence.</p>${done?`<h3>${d.human===d.machine?'A tie!':d.human>d.machine?'You win!':'The CNN wins this time.'}</h3>`:''}<button id=next class=primary>${done?'Play again':'Next image →'}</button></div></div>`
 $('next').onclick=done?challenge:ask
}
