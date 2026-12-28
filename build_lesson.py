"""Build public teaching data from original drawings and grouped cycle-five counts."""

from core import (
    D,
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
import tempfile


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


def drawings():
    rng = np.random.default_rng(6681)
    labels = []
    images = []
    for i, k in enumerate(["jet", "auto", "2", "cat", "4", "5", "6", "7", "boat", "9"]):
        for j in range(1, 16):
            a = np.array(Image.open(f"artwork/{k}-{j}.png")).astype(float)
            if rng.random() > 0.5:
                a = a[:, ::-1]
            a = np.roll(a, int(rng.integers(-2, 3)), axis=1)
            a = a * rng.uniform(0.77, 1.16, (1, 1, 3)) + rng.uniform(-10, 10, (1, 1, 3))
            images.append(np.clip(a, 0, 255).astype(np.uint8))
            labels.append(i)
    ix = np.r_[
        rng.permutation(np.where(np.arange(150) % 15 < 10)[0]),
        rng.permutation(np.where(np.arange(150) % 15 >= 10)[0]),
    ]
    images = np.array(images)[ix]
    assert len(set(x.tobytes() for x in images)) == 150
    sheet = (
        images.reshape(10, 15, 32, 32, 3).transpose(0, 2, 1, 3, 4).reshape(320, 480, 3)
    )
    Image.fromarray(sheet).save("static/lesson.png")
    return images.transpose(0, 3, 1, 2).copy(), np.array(labels)[ix].tolist()


def build():
    table = votes_table()
    art, labels = drawings()
    model = e.al_network().eval()
    with tempfile.TemporaryDirectory() as td:
        np.save(Path(td) / "upload.npy", art[:100])
        r = rank(
            model, start(np.arange(50000, 50100)), default, raw_reader(Path(td)), print
        )
    query = (r["q"] - 50000).tolist()
    assert len(query) == 10
    with torch.no_grad():
        x = pixels(art)
        z = model[:-2](x)
        logits = model[-1](z)
        assert torch.allclose(
            logits.softmax(1)[:100], torch.from_numpy(r["p"]).float(), atol=1e-5
        )
        # SGD on a linear output layer with bias can use these dot products.
        kernel = (z @ z[query].T + 1).numpy()
        final = historical(20)[0](x).softmax(1)
    data = dict(
        gates=table,
        reliability=r["b"].astype(float).round(7).tolist(),
        utility=r["utility"].astype(float).round(8).tolist(),
        query=query,
        kernel=kernel.astype(float).round(6).tolist(),
        logits=logits.numpy().astype(float).round(7).tolist(),
        test=labels[100:],
        final=final.numpy()[100:].astype(float).round(7).tolist(),
    )
    assert np.array_equal(
        np.lexsort((np.arange(100), -np.array(data["utility"])))[:10], query
    )
    Path("static/lesson.js").write_text(
        "const lesson="
        + json.dumps(data, allow_nan=False, separators=(",", ":"))
        + ";\n"
    )
    print(
        "Art rank",
        query,
        "classes",
        [labels[i] for i in query],
        "dot product range",
        kernel.min(),
        kernel.max(),
    )
    print(
        "illustration baseline",
        int((logits[100:].argmax(1).numpy() == labels[100:]).sum()),
    )


if __name__ == "__main__":
    build()
