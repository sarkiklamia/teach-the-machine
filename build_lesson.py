"""Build public teaching data from CIFAR-10 meta-validation photos and grouped cycle-five counts."""

from core import (
    D, X, Y,
    e,
    np,
    torch,
    pixels,
    default,
    start,
    weights,
    rank,
    raw_reader,
    Path,
    json,
)
from resume import historical
from PIL import Image
import hashlib


def votes_table():
    net, st = historical(4)
    cfg = dict(default, budget=100, epochs=5, cycles=20)
    with np.load(D / "resume-rank.npz") as r:
        assert str(r["identity"]) == e.al_hash(weights(net), cfg, *st.values())
        assert np.array_equal(r["ids"], st["U"])
        keep = ~np.isin(r["ids"], r["q"])
        conf = r["p"].max(1)
        eligible = keep & (conf >= 0.95)
        assert np.array_equal(eligible, r["b"] >= 0)
        four = (st["history"].sum(1) == 4) & (st["previous"] == r["p"].argmax(1))

        def counts(a, b):
            high = keep & (conf >= a / 100)
            voted = high & (r["b"] >= b / 100)
            return [int(x.sum()) for x in (high, voted, voted & four)]

        table = {
            f"{a}-{b}": counts(a, b) for a in range(95, 101) for b in range(80, 101)
        }
        assert table["95-90"] == [1110, 1072, 512]
        return table


def classroom_ids():
    """All draws use only split membership, class and seed, before model scoring."""
    with np.load(D / "partitions.npz") as p, np.load(D / "split_indices.npz") as sp:
        ids = p["meta_valid"]
        assert len(ids) == len(np.unique(ids)) == 2000
        assert len(X) == 50000 and np.isin(ids, sp["train_idx"]).all()
        for other in [p["S"], p["U_AL"], p["H"], p["meta_train"], sp["val_idx"], sp["internal_idx"]]:
            assert not np.intersect1d(ids, other).size
    rng = np.random.default_rng(42)
    groups = [rng.permutation(np.sort(ids[Y[ids] == c]))[:45] for c in range(10)]
    blocks = []
    # Sheet order: 100 candidates, 100 evaluation, 200 challenge, 50 playground.
    for start_ix, end_ix in [(0, 10), (10, 20), (20, 40), (40, 45)]:
        block = rng.permutation(np.concatenate([g[start_ix:end_ix] for g in groups]))
        assert (np.bincount(Y[block], minlength=10) == end_ix - start_ix).all()
        blocks.append(block)
    chosen = np.concatenate(blocks)
    assert len(chosen) == len(np.unique(chosen)) == 450
    assert len({x.tobytes() for x in X[chosen]}) == 450
    return chosen


def build():
    ids = classroom_ids()
    images = X[ids]
    labels = Y[ids].tolist()
    print("Verified meta_valid, unique photos", len(ids), flush=True)
    sheet = images.reshape(18, 25, 3, 32, 32).transpose(0, 3, 1, 4, 2).reshape(576, 800, 3)
    model = e.al_network().eval()
    r = rank(model, start(ids[:100]), default, raw_reader(D), print)
    positions = {int(im): i for i, im in enumerate(ids[:100])}
    query = [positions[int(im)] for im in r["q"]]
    assert np.array_equal(ids[:100], r["ids"]) and len(query) == 10
    table = votes_table()
    with torch.no_grad():
        x = pixels(images)
        z = model[:-2](x[:200])
        logits = model[-1](z)
        assert torch.allclose(logits.softmax(1)[:100], torch.from_numpy(r["p"]).float(), atol=1e-5)
        kernel = (z @ z[query].T + 1).numpy()
        def scores(net, batch):
            return net.eval()(batch).softmax(1).numpy().astype(float).round(7)
        m0 = scores(model, x[200:])
        m4 = scores(historical(4)[0], x[400:])
        m20 = scores(historical(20)[0], x[200:])
    def guesses(rows):
        return [[int(p.argmax()), float(p.max())] for p in rows[:200]]
    data = dict(
        gates=table,
        reliability=r["b"].astype(float).round(7).tolist(),
        utility=r["utility"].astype(float).round(8).tolist(),
        query=query,
        kernel=kernel.astype(float).round(6).tolist(),
        logits=logits.numpy().astype(float).round(7).tolist(),
        test=labels[100:200],
        quiz=dict(truth=labels[200:400], initial=guesses(m0), final=guesses(m20)),
        gallery=[dict(label=labels[400+i], predictions={
            "Initial M0": m0[200+i].tolist(),
            "Research M4": m4[i].tolist(),
            "Research M20": m20[200+i].tolist(),
        }) for i in range(50)],
        digest=hashlib.sha256((D / "teaching-models.bin").read_bytes()).hexdigest(),
    )
    assert np.array_equal(np.lexsort((ids[:100], -np.array(data["utility"])))[:10], query)
    Image.fromarray(sheet).save("static/cifar42.png")
    Path("static/lesson.js").write_text(
        "const lesson=" + json.dumps(data, allow_nan=False, separators=(",", ":")) + ";\n"
    )
    print("Quick Start", query, "gate passes", (r["b"] >= .9).sum())
    print("M0 evaluation correct", int((logits[100:].argmax(1).numpy() == labels[100:200]).sum()))
    print("Challenge correct of 200", [(probs[:200].argmax(1) == labels[200:400]).sum() for probs in [m0,m20]])


if __name__ == "__main__":
    build()
