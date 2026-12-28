"""Run from the project root with Node and the authorized local M0 bundle."""
import json
import subprocess

from PIL import Image
from core import e, np, pixels, torch

js = """
const vm = require('vm'), fs = require('fs'), assert = require('assert')
const ctx = vm.createContext({})
for(const name of ['lesson','lesson-ui'])
 vm.runInContext(fs.readFileSync('static/'+name+'.js','utf8'),ctx)
const {query,gates}=vm.runInContext('lesson',ctx)
assert.throws(()=>ctx.updateHead([0]))
assert.deepEqual(gates['95-90'],[1110,1072,512])
for(let a=95;a<=100;a++)for(let b=80;b<=100;b++){
 const [high,pass,promoted]=gates[a+'-'+b]
 assert(high<=19500 && high>=pass && pass>=promoted && promoted>=0)
 if(b>80)assert(gates[a+'-'+(b-1)][2]>=promoted)
 if(a>95)assert(gates[(a-1)+'-'+b][2]>=promoted)
}
const labels=Array.from({length:10},(_,i)=>i)
console.log(JSON.stringify({query,labels,results:ctx.updateHead(labels)}))
"""
fixture = json.loads(subprocess.check_output(["node", "-e", js]))
sheet = np.asarray(Image.open("static/lesson.png"))
images = sheet.reshape(10, 32, 15, 32, 3).transpose(0, 2, 4, 1, 3).reshape(150, 3, 32, 32)
net = e.al_network().eval()
with torch.no_grad():
    embeddings = net[:-2](pixels(images.copy()))
head = torch.nn.Linear(embeddings.size(1), 10)
head.load_state_dict(net[-1].state_dict())
optimizer = torch.optim.SGD(head.parameters(), lr=0.01)
before = head(embeddings)
loss = torch.nn.functional.cross_entropy(before[fixture["query"]], torch.tensor(fixture["labels"]))
loss.backward()
optimizer.step()
predictions = torch.stack([before, head(embeddings)]).softmax(-1).detach().numpy()
difference = np.abs(predictions - np.array(fixture["results"])).max()
assert difference < 1e-5, difference
print("126 threshold pairs checked. Largest probability difference vs PyTorch", difference)
