import tarfile, pickle, hashlib, json, sys
from pathlib import Path
import numpy as np

D = Path("assets")
D.mkdir(exist_ok=True)
archive = (
    Path(sys.argv[1])
    if len(sys.argv) > 1
    else Path.home() / "Downloads/cifar-10-python.tar.gz"
)
if not archive.exists():
    import urllib.request

    archive = D / "cifar-10-python.tar.gz"
    urllib.request.urlretrieve(
        "https://www.cs.toronto.edu/~kriz/cifar-10-python.tar.gz", archive
    )
if hashlib.md5(archive.read_bytes()).hexdigest() != "c58f30108f718f92721af3b95e74349a":
    raise ValueError("Unknown CIFAR archive")
with tarfile.open(archive) as t:

    def read(name):
        return pickle.load(
            t.extractfile("cifar-10-batches-py/" + name), encoding="bytes"
        )

    a = [read("data_batch_" + str(i + 1)) for i in range(5)]
    x = np.vstack([v[b"data"] for v in a]).reshape(-1, 3, 32, 32)
    y = np.concatenate([v[b"labels"] for v in a])

    def digest(im):
        return hashlib.sha256(im.tobytes()).hexdigest()

    s = np.load(D / "split_indices.npz")
    p = np.load(D / "partitions.npz")
    pool = np.concatenate(
        [p[k] for k in ["S", "meta_train", "meta_valid", "H", "U_AL"]]
    )
    assert np.array_equal(np.sort(pool), np.sort(s["train_idx"]))
    assert len(np.unique(np.r_[pool, s["internal_idx"], s["val_idx"]])) == 50000
    hashes = [digest(im) for im in x]
    deny = set(digest(im) for im in read("test_batch")[b"data"])
    u = set(p["U_AL"])
    deny.update(h for i, h in enumerate(hashes) if i not in u)
    ids = {}
    for i in p["U_AL"]:
        if hashes[i] not in deny:
            ids.setdefault(hashes[i], i)
    print("Eligible", len(ids))
    np.save(D / "x.npy", x)
    np.save(D / "y.npy", y)
    np.save(D / "eligible.npy", list(ids.values()))
    (D / "deny.json").write_text(json.dumps(sorted(deny)))
print("Prepared CIFAR arrays. Run python verify.py to validate artifacts.")
