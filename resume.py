from core import *


def historical(t):
    ck = e.ap_load(D / f"m{t}.pt")
    assert ck["row"]["cycle"] == t and ck["row"]["epochs"] == 5
    st = {k: v.numpy() for k, v in ck["state"].items()}
    assert np.array_equal(
        np.sort(np.r_[st["L"], st["P"], st["U"]]), np.sort(np.r_[S, U])
    )
    assert np.array_equal(st["L"][:1000], S) and len(st["L"]) == 1000 + t * 100
    assert st["history"].shape == (len(st["U"]), 7)
    net = e.al_network()
    net.load_state_dict(ck["model"])
    if t == 4:
        assert weights(net).startswith("89d7882110f0bfe8") and len(st["U"]) == 19600
    if t == 20:
        assert weights(net).startswith("affb115d66963f44") and len(st["P"]) == 1357
    return net, st


if __name__ == "__main__":
    for i in [20, 4]:
        net, st = historical(i)
        print(
            i,
            weights(net),
            {k: v.shape for k, v in st.items()},
            st["history"].sum(1).max(),
            evaluate(net)["accuracy"],
        )
    cfg = dict(default, budget=100, epochs=5, cycles=20)
    path = D / "resume-rank.npz"
    print("starting", flush=True)
    t = time.monotonic()
    if not path.exists():
        r = rank(net, st, cfg, raw_reader(D), print)
        np.savez_compressed(
            path, **r, identity=e.al_hash(weights(net), cfg, *st.values())
        )
    with np.load(path) as r:
        nxt, h, p = advance(st, r, Y[r["q"]].tolist(), cfg)
        print("M4 promoted", p.sum(), "ranking seconds", time.monotonic() - t)
        assert p.sum() > 0
        import tempfile

        with tempfile.TemporaryDirectory() as d:
            print(train(net, nxt, cfg, 5, Path(d), raw_reader(D), print))
