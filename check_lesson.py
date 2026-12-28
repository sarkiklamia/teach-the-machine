"""Run from the project root with Node and the authorized local M0 bundle."""
import json
import subprocess

from PIL import Image
from pathlib import Path
from core import e, np, pixels, torch, X, Y
from build_lesson import classroom_ids
from resume import historical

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
sheet = np.asarray(Image.open("static/cifar42.png"))
images = sheet.reshape(18, 32, 25, 32, 3).transpose(0, 2, 4, 1, 3).reshape(450, 3, 32, 32)
ids = classroom_ids()
assert np.array_equal(X[ids], images)
data = json.loads(Path("static/lesson.js").read_text().split("=", 1)[1].rstrip(";\n"))
assert np.array_equal(data["test"], Y[ids[100:200]])
assert np.array_equal(data["quiz"]["truth"], Y[ids[200:400]])
assert np.array_equal([row["label"] for row in data["gallery"]], Y[ids[400:]])
assert np.array_equal(fixture["query"], np.argsort(-np.asarray(data["utility"]), kind="stable")[:10])
net = e.al_network().eval()
with torch.no_grad():
    for name,model,group in [("Initial M0",net,"initial"), ("Research M4",historical(4)[0],None), ("Research M20",historical(20)[0],"final")]:
        scores = model.eval()(pixels(images[200:])).softmax(1).numpy()
        if group:
            quiz = np.asarray(data["quiz"][group])
            assert np.array_equal(quiz[:,0], scores[:200].argmax(1))
            np.testing.assert_allclose(quiz[:,1],scores[:200].max(1),atol=1e-5)
        np.testing.assert_allclose([row["predictions"][name] for row in data["gallery"]],scores[200:],atol=1e-5)
    embeddings = net[:-2](pixels(images[:200]))
print("450 photos, all labels, challenge answers and playground probabilities checked")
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
