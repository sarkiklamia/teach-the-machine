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
    assert "pred" not in s["cards"][0]
    assert post("review", []).status_code == 400
    assert post("review", [int(Y[x["id"]]) for x in s["cards"]]).is_success
    wait("review")
    assert post("train").is_success
    s = wait("ready")
    assert s["cycle"] == 1 and s["history"][1]["model"] != s["history"][0]["model"]
    assert c.get("/state", headers=B).json()["cycle"] == 0
    assert len(c.post("/predict", headers=A).json()["predictions"]) == 3
    assert (
        zipfile.ZipFile(io.BytesIO(c.get("/export", headers=A).content)).testzip()
        is None
    )
    assert post("train").status_code == 409
    assert c.get("/journey/" + str(s["annotations"][0]["ids"][0]), headers=A).is_success
