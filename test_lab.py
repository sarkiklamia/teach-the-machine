import tempfile, time, io, zipfile
import server as a, datasets as d
from core import *
from fastapi.testclient import TestClient


def test_files():
    data = d.example(100).encode()
    im, ids, stats = d.validate(data)
    assert np.array_equal(im, X[U[:100]]) and stats["eligible"] == 100
    assert d.validate(data + data.splitlines(True)[1])[2]["duplicates"] == 1
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for i in [S[0], V[0], U[0]]:
            z.writestr(str(i) + ".png", d.base64.b64decode(d.thumb(X[i]).split(",")[1]))
    assert d.validate(buf.getvalue())[2]["conflicts"] == 2
    for bad in [b"bad,data", data.replace(b"pixel_1,", b"label,"), data + b"abc,999"]:
        try:
            d.validate(bad)
        except ValueError:
            continue
        raise AssertionError()


def test_votes():
    h = np.zeros((1, 7), bool)
    for i, v in enumerate([1, 0, 1, 1, 0, 1, 0, 1, 1]):
        h = e.ap_votes(np.array([2]), h, np.array([2]), [v])
        assert h.sum() == [1, 1, 2, 3, 3, 4, 4, 4, 5][i]
    assert not e.ap_votes(np.array([2]), h, np.array([3]), [False]).any()
    assert e.ap_votes(np.array([2]), h, np.array([3]), [True]).sum() == 1


def test_flow(tmp_path, monkeypatch):
    monkeypatch.setattr(a, "home", tmp_path)
    c = TestClient(a.app)
    assert c.get("/state").status_code == 404
    assert (
        c.post("/start", data=dict(source="100", config='{"budget":0}')).status_code
        == 422
    )

    def begin():
        return {"x-session": c.post("/start", data={"source": "100"}).json()["key"]}

    A = begin()
    B = begin()

    def wait(stage):
        for i in range(2400):
            s = c.get("/state", headers=A).json()
            if s["stage"] != "working":
                break
            time.sleep(0.2)
        assert s["stage"] == stage, s["message"]
        return s

    def post(op, labels=[]):
        return c.post(
            "/action", json=dict(cycle=0, action=op, labels=labels), headers=A
        )

    wait("ready")
    assert post("rank").is_success
    assert post("rank").status_code == 409
    s = wait("annotate")
    assert s["config"]["budget"] == 10 and s["config"]["cycles"] == 5
    assert len(s["cards"]) == len({card["id"] for card in s["cards"]}) == 10
    assert post("review", [0] * 3).status_code == 400
    assert "pred" not in s["cards"][0]
    assert post("review", []).status_code == 400
    assert post("review", [int(Y[x["id"]]) for x in s["cards"]]).is_success
    wait("review")
    assert post("train").is_success
    s = wait("ready")
    assert s["history"][1]["verified"] == 1010
    assert s["history"][1]["remaining"] == 90
    assert s["cycle"] == 1 and s["history"][1]["model"] != s["history"][0]["model"]
    assert c.get("/state", headers=B).json()["cycle"] == 0
    assert len(c.post("/predict", headers=A).json()["predictions"]) == 3
    assert (
        zipfile.ZipFile(io.BytesIO(c.get("/export", headers=A).content)).testzip()
        is None
    )
    assert post("train").status_code == 409
    assert c.get("/journey/" + str(s["annotations"][0]["ids"][0]), headers=A).is_success


def test_resume_and_failed_evaluation(tmp_path, monkeypatch):
    import core
    from resume import historical

    net, st = historical(4)
    cfg = dict(default, epochs=5, budget=100, cycles=20)
    path = D / "resume-rank.npz"
    if not path.exists():
        import pytest

        pytest.skip("Run resume.py first to check recorded rank cache")
    with np.load(path) as r:
        assert str(r["identity"]) == e.al_hash(weights(net), cfg, *st.values())
        nxt, h, p = advance(st, r, Y[r["q"]].tolist(), cfg)
        assert p.sum() > 0 and not np.intersect1d(nxt["P"], nxt["L"]).size
        assert (h[p].sum(1) >= 5).all()
    # Deliberately fail evaluation on a short independent training fixture.
    old = weights(net)
    evaluate_real = core.evaluate

    def broken(*args):
        raise RuntimeError("fixture")

    monkeypatch.setattr(core, "evaluate", broken)
    import pytest

    with pytest.raises(RuntimeError):
        train(net, st, default, 5, tmp_path, raw_reader(tmp_path), lambda m: None)
    assert (tmp_path / "resume.pt").exists() and not (
        tmp_path / "committed.pt"
    ).exists()
    net, _ = historical(4)
    assert weights(net) == old
    monkeypatch.setattr(core, "evaluate", evaluate_real)
    messages = []
    train(net, st, default, 5, tmp_path, raw_reader(tmp_path), messages.append)
    assert not any("Training epoch" in m for m in messages)
    assert load(tmp_path)[2]["model"] != old


def test_zip_and_external(tmp_path):
    import pytest

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("../outside.png", b"x")
    with pytest.raises(ValueError):
        d.validate(buf.getvalue())
    np.save(tmp_path / "upload.npy", X[U[:100]])
    assert np.array_equal(
        raw_reader(tmp_path)(np.array([50002, S[0]])), X[[U[2], S[0]]]
    )
    assert a.audit(start(U[:100]), True)["correct"] is None


def test_quiz():
    c = TestClient(a.app)
    for m in (0, 20):
        current = c.post("/quiz", data={"model": m}).json()
        assert current["done"] == 0 and "true" not in current and "guess" not in current
        for t in range(5):
            data = {"game": current["game"], "answer": 4}
            current = c.post("/quiz", data=data).json()
            assert current["done"] == t + 1 and current["model"] == m
            assert current["guess"] in range(10) and current["true"] in range(10)
            assert 0 <= current["confidence"] <= 1
            assert c.post("/quiz", data=data).status_code == 409
        assert "game" not in current and "image" not in current
    image = c.get("/example/0").content
    assert np.array_equal(d.image(image), X[U[0]])
    assert c.get("/example/100").status_code == 404
