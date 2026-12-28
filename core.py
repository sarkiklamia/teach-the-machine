import engine as e
from engine import np, torch, D, F, Path
from sklearn.metrics import confusion_matrix, f1_score
import json, time, os

X = np.load(D / "x.npy", mmap_mode="r")
Y = np.load(D / "y.npy", mmap_mode="r")
S = np.load(D / "partitions.npz")["S"]
U = np.load(D / "eligible.npy")
internal = np.load(D / "split_indices.npz")["internal_idx"]
V = np.concatenate([internal[Y[internal] == i][:50] for i in range(10)])
assert len(V) == 500 and not np.intersect1d(V, np.r_[S, U]).size
assert np.array_equal(S, e.al_ck["ids"].numpy())
np.testing.assert_allclose(
    e.al_predict(e.al_qnet, e.al_q, e.al_q["validation_x"]),
    e.al_q["validation_pred"].numpy().flatten(),
    atol=1e-6,
    rtol=1e-5,
)
names = "airplane automobile bird cat deer dog frog horse ship truck".split()
default = dict(budget=10, epochs=1, cycles=5, seed=42, cnn_min=0.95, b1_min=0.90)


def weights(net):
    return e.al_hash(*[p.detach().numpy() for p in net.state_dict().values()])


def start(ids):
    return dict(
        L=S.copy(),
        Y=Y[S].copy(),
        U=ids.copy(),
        P=np.array([], int),
        PY=np.array([], int),
        previous=np.full(len(ids), -1),
        history=np.zeros((len(ids), 7), bool),
    )


def pixels(x):
    return (torch.from_numpy(x.copy()).float() / 255 - e.al_mu) / e.al_sd


@torch.inference_mode()
def evaluate(net, ids=V):
    logits = torch.cat(
        [net(pixels(X[i])) for i in np.array_split(ids, (len(ids) + 127) // 128)]
    )
    pred = logits.argmax(1).numpy()
    y = Y[ids]
    return dict(
        accuracy=100 * float((pred == y).mean()),
        f1=100 * float(f1_score(y, pred, average="macro")),
        ce=float(F.cross_entropy(logits, torch.tensor(y))),
        matrix=confusion_matrix(y, pred, labels=range(10)).tolist(),
        model=weights(net),
    )


def advance(st, r, labels, cfg):
    u = st["U"]
    q = r["q"]
    pred = r["p"].argmax(1)
    assert np.array_equal(u, r["ids"]) and len(q) == len(labels) == cfg["budget"]
    assert np.array_equal(q, u[np.lexsort((u, -r["utility"]))[: len(q)]])
    assert all(type(v) == int and 0 <= v <= 9 for v in labels)
    manual = np.isin(u, q)
    ok = (r["b"] >= cfg["b1_min"]) & (r["p"].max(1) >= cfg["cnn_min"]) & ~manual
    h = e.ap_votes(st["previous"], st["history"], pred, ok)
    promote = (h.sum(1) >= 5) & ~manual
    keep = ~(manual | promote)
    nxt = dict(
        L=np.r_[st["L"], q],
        Y=np.r_[st["Y"], labels],
        U=u[keep],
        P=np.r_[st["P"], u[promote]],
        PY=np.r_[st["PY"], pred[promote]],
        previous=pred[keep],
        history=h[keep],
    )
    assert len(np.unique(np.r_[nxt["L"], nxt["U"], nxt["P"]])) == len(st["L"]) + len(
        u
    ) + len(st["P"])
    return nxt, h, promote


def save(folder, net, st, metrics):
    data = dict(
        model=net.state_dict(),
        state={k: torch.from_numpy(v.copy()) for k, v in st.items()},
        metrics=metrics,
    )
    e.ap_store(folder / "committed.pt", data)


def load(folder):
    obj = e.ap_load(folder / "committed.pt")
    net = e.al_network()
    net.load_state_dict(obj["model"])
    assert weights(net) == obj["metrics"]["model"]
    return net, {k: v.numpy() for k, v in obj["state"].items()}, obj["metrics"]


def raw_reader(root):
    ext = np.load(root / "upload.npy") if (root / "upload.npy").exists() else None

    def raw(ids, images=True):
        assert images
        if ext is None:
            return X[ids]
        m = ids >= 50000
        a = np.empty((len(ids), 3, 32, 32), np.uint8)
        a[~m] = X[ids[~m]]
        a[m] = ext[ids[m] - 50000]
        return a

    return raw


def rank(net, st, cfg, raw, progress):
    return e.features(
        net, st["L"], st["Y"], st["U"], raw, {**cfg, "seed": 42}, progress
    )


def train(net, nxt, cfg, cycle, folder, raw, progress):
    key = e.al_hash(weights(net), cfg, cycle, *nxt.values())
    t = time.monotonic()
    stats, losses = e.fa_fit(
        net,
        nxt,
        cycle,
        cfg["epochs"],
        folder,
        key,
        cfg["seed"],
        lambda ids: pixels(raw(ids)),
        progress,
    )
    progress("Evaluating 500 held-out images")
    result = dict(**evaluate(net), **stats, losses=losses, seconds=time.monotonic() - t)
    assert np.isfinite(result["ce"])
    save(folder, net, nxt, result)
    return result
