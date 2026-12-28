from core import *
import tempfile, psutil

frozen = lambda: [weights(v) for v in (e.al_qnet, e.al_net)]
original = frozen()
print(e.al_ck["epoch"], e.al_q["seed"], e.al_obj["seed"], original)
e.ap_test_votes() if hasattr(e, "ap_test_votes") else None
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    net = e.al_network()
    print("M0", evaluate(net)["accuracy"])
    st = start(U[:100])
    for cycle in range(1, 3):
        a = time.monotonic()
        r = rank(net, st, default, raw_reader(root), lambda x: None)
        print(
            "feature seconds",
            time.monotonic() - a,
            "queries",
            r["q"],
            "B1",
            (r["b"] >= 0).sum(),
        )
        st, h, promote = advance(st, r, Y[r["q"]].tolist(), default)
        folder = root / str(cycle)
        folder.mkdir()
        old = weights(net)
        m = train(net, st, default, cycle, folder, raw_reader(root), print)
        print(
            "result",
            cycle,
            m["accuracy"],
            m["f1"],
            m["ce"],
            m["seconds"],
            m["model"],
            psutil.Process().memory_info().peak_wset / 2**20,
        )
        assert m["model"] != old and original == frozen()
        net, st, _ = load(folder)
    print("PASS two cycles with oracle test fixtures")
