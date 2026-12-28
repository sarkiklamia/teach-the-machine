// Exercise the public UI logic with lightweight stand-ins for the page elements.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const files=path=>fs.readFileSync('docs/'+path,'utf8')
const el=()=>({innerHTML:'',value:'',classList:{remove(){}},remove(){},querySelectorAll:()=>[],
 getBoundingClientRect:()=>({top:0,width:150,height:100,left:0,bottom:100,right:150})})
const nodes={},get=id=>nodes[id]??=el()
const document={documentElement:{dataset:{mode:'tour'}},body:el(),getElementById:get,
 querySelectorAll:q=>q==='footer a'?[el(),el()]:[],querySelector:el}
const ctx=vm.createContext({document,window:{scrollTo(){}},location:{hash:'#lab'},localStorage:{getItem(){},setItem(){},removeItem(){}},
 clearTimeout,setTimeout,addEventListener(){},ResizeObserver:class{observe(){} disconnect(){}},fetch:async url=>({text:async()=>files(url)})})
for(const [,file] of files('index.html').matchAll(/<script src="([^"?]+)/g))
 vm.runInContext(files(file),ctx,{filename:file})
const content=()=>get('page').innerHTML
assert.match(content(),/Start labeling/)
const go=hash=>{ctx.location.hash='#'+hash;ctx.route()}
go('teach')
assert.equal(content().match(/title="Rank /g).length,100)
ctx.labelScreen()
for(let i=0;i<10;i++)ctx.markDrawing(i)
assert.match(content(),/10 \/ 10 labeled/)
ctx.trainingScreen()
assert.match(content(),/Train & evaluate/)
ctx.resultScreen()
assert.match(get('change').innerHTML,/After/)
assert.match(content(),/55\/100 · 55%/)
ctx.resetDrawing()
get('cMin').value=95
get('vMin').value=90
go('votes')
ctx.resetGate()
assert.match(get('gateRows').innerHTML,/512/)
get('vMin').value=100
ctx.showGate()
assert.doesNotMatch(get('gateRows').innerHTML,/512/)
go('workflow')
for(let i=0;i<10;i++){
 ctx.inspect(i)
 assert.doesNotMatch(get('inspector').innerHTML,/undefined|NaN/)
}
go('play')
assert.equal(content().match(/onclick="sample\(/g).length,50)
for(let i=0;i<50;i++){
 ctx.sample(i)
 assert.equal(get('prediction').innerHTML.match(/class=prob>/g).length,30)
}
go('challenge')
assert.match(content(),/200 CIFAR-10 selector validation images/)
assert.doesNotMatch(content(),/Keep or confirm|voteGame/)
assert.match(content(),/Play M0/)
assert.match(content(),/Play M20/)
for(const model of [0,20]){
 let q=ctx.pictureQuiz(model)
 const seen=new Set()
 for(let i=0;i<10;i++){
  assert.ok(q.item>=200&&q.item<400)
  seen.add(q.item)
  q=ctx.pictureQuiz(model,q,2)
  assert.ok(q.confidence>0&&q.confidence<=1)
 }
 assert.equal(q.done,10)
 assert.equal(seen.size,10)
 assert.match(ctx.reveal(q,model),/M0/)
 assert.match(ctx.reveal(q,model),/M20/)
}
get('range').value=20
ctx.location.hash='#research'
ctx.research().then(()=>{
 for(const seed of ['','42','123','456','789','2026']){
  get('seed').value=seed
  for(let i=1;i<=20;i++){
   get('range').value=i
   ctx.plot()
   assert.doesNotMatch(get('compare').innerHTML+get('curve').innerHTML,/NaN|undefined/)
  }
 }
 console.log('Public pages, annotation, update, vote controls, quizzes and 120 research views passed.')
})
