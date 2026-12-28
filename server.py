import threading, queue, secrets, io, csv, logging, zipfile, base64, shutil, traceback
from fastapi import FastAPI, File, UploadFile, HTTPException, Header, Form, Depends
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from verify import verify

verify()
from core import *
from resume import historical
import datasets as ds

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def protect(request, call_next):
    if request.method == "POST":
        if request.headers.get("sec-fetch-site", "same-origin") == "cross-site":
            return Response(status_code=403)
        n = request.headers.get("content-length", "")
        if (
            not n.isdigit()
            or len(n) > 8
            or int(n) > 16100000
            or "transfer-encoding" in request.headers
        ):
            return Response(status_code=413)
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    if not request.url.path.startswith("/tile/"):
        response.headers["Cache-Control"] = "no-store"
    return response


home = Path(os.getenv("SESSIONS", "sessions"))
home.mkdir(exist_ok=True)
jobs = queue.Queue(6)
lock = threading.RLock()
live = {}
abort = set()


def dump(path, obj):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, allow_nan=False))
    os.replace(tmp, path)


def read(p):
    return json.loads(p.read_text())


def token(x_session: str = Header("")):
    if (
        not ds.re.fullmatch("[0-9a-f]{48}", x_session)
        or not (home / x_session / "state.json").exists()
    ):
        raise HTTPException(404, "Session unavailable")
    return home / x_session


def update(root, **values):
    with lock:
        f = root / "state.json"
        s = read(f)
        s.update(values)
        dump(f, s)


def submit(root, op, s):
    if jobs.full():
        raise HTTPException(429, "Worker queue full. Retry shortly.")
    job = secrets.token_hex(8)
    live[root] = job
    s.update(stage="working", job=job, action=op, message="Queued")
    dump(root / "state.json", s)
    jobs.put((root, op, job))


def worker():
    while True:
        root, op, job = jobs.get()

        def progress(m):
            if root in abort:
                raise InterruptedError()
            update(root, message=m)

        try:
            print(json.dumps(dict(job=job, action=op, event="start")), flush=True)
            progress("Checking checkpoint")
            run(root, op, read(root / "state.json"), progress)
        except Exception as err:
            logging.error("job %s failed %s", job, type(err).__name__)
            update(
                root,
                stage="retry",
                message="Interrupted. Retry from the last saved stage."
                if isinstance(err, InterruptedError)
                else "Could not complete "
                + op
                + " ("
                + type(err).__name__
                + "). Saved state retained.",
            )
        finally:
            with lock:
                live.pop(root, None)
                abort.discard(root)
            jobs.task_done()


threading.Thread(target=worker, daemon=True).start()


def counts(st):
    return dict(verified=len(st["L"]), pseudo=len(st["P"]), remaining=len(st["U"]))


def audit(st, external):
    p = st["P"]
    hist = lambda y: np.bincount(y, minlength=10).tolist()
    return dict(
        human=hist(st["Y"][1000:]),
        classes=hist(st["PY"]),
        correct=None if external else int((Y[p] == st["PY"]).sum()),
    )


def snapshot(root, s):
    return load(root / str(s["cycle"]))


def run(root, op, s, progress):
    cfg = s["config"]
    t = s["cycle"]
    before = root / str(t)
    folder = root / str(t + 1)
    raw = raw_reader(root)
    if op == "baseline":
        before.mkdir(exist_ok=True)
        net, st = (
            historical(4)
            if t == 4
            else (e.al_network(), start(np.load(root / "ids.npy")))
        )
        progress("Evaluating the starting CNN on 500 held-out images")
        m = dict(**evaluate(net), cycle=t, **counts(st), **audit(st, s["external"]))
        save(before, net, st, m)
        update(root, stage="ready", history=[m], message="Baseline measured")
        return
    net, st, prev = snapshot(root, s)
    folder.mkdir(exist_ok=True)
    path = folder / "scores.npz"
    identity = e.al_hash(weights(net), cfg, *st.values())
    if op == "rank":
        cache = D / "resume-rank.npz"
        if s["source"] == "research" and t == 4 and cache.exists():
            with np.load(cache) as f:
                assert str(f["identity"]) == identity
            shutil.copyfile(cache, path)
        else:
            r = rank(net, st, cfg, raw, progress)
            np.savez_compressed(path, **r, identity=identity)
        with np.load(path) as f:
            q = f["q"]
            cards = [
                dict(
                    id=int(i),
                    name=s["mapping"][int(i) - 50000] if s["external"] else str(i),
                    image=ds.thumb(im),
                )
                for i, im in zip(q, raw(q))
            ]
        progress("Ready for human annotation")
        update(root, stage="annotate", cards=cards, message="Label the selected images")
        return
    with np.load(path) as f:
        assert str(f["identity"]) == identity
        r = dict(f)
    nxt, h, promote = advance(st, r, s["labels"], cfg)
    if op == "review":
        b = r["b"]
        pred = r["p"].argmax(1)
        conf = r["p"].max(1)
        ix = np.flatnonzero(b >= 0)
        order = sorted(ix, key=lambda i: (-int(h[i].sum()), -b[i]))
        summary = dict(
            eligible=len(ix),
            passed=int((b >= cfg["b1_min"]).sum()),
            promoted=int(promote.sum()),
            pending=int(nxt["history"].any(1).sum()),
            **counts(nxt),
        )
        info = [
            dict(
                id=int(r["ids"][i]),
                label=names[pred[i]],
                confidence=float(conf[i]),
                score=float(b[i]),
                votes=h[i, ::-1].astype(int).tolist(),
                promoted=bool(promote[i]),
            )
            for i in order
        ]
        dump(folder / "decisions.json", info)
        update(
            root,
            stage="review",
            summary=summary,
            decisions=info[:100],
            message="Review temporal decisions",
        )
        return
    assert op == "train"
    m = train(net, nxt, cfg, t + 1, folder, raw, progress)
    m.update(
        cycle=t + 1, **counts(nxt), **audit(nxt, s["external"]), gates=s["summary"]
    )
    assert load(folder)[2]["model"] == m["model"]
    progress("Committing the updated CNN")
    done = t + 1 >= cfg["cycles"] or len(nxt["U"]) < max(51, cfg["budget"])
    update(
        root,
        stage="done" if done else "ready",
        history=s["history"] + [m],
        cycle=t + 1,
        annotations=s["annotations"]
        + [dict(cycle=t + 1, ids=r["q"].tolist(), labels=s["labels"])],
        cards=[],
        labels=[],
        decisions=[],
        summary={},
        message="Evaluation complete",
    )


class Settings(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    budget: int = Field(default["budget"], ge=1, le=100)
    epochs: int = Field(1, ge=1, le=5)
    cycles: int = Field(default["cycles"], ge=1, le=20)
    seed: int = Field(42, ge=0, le=999999)
    cnn_min: float = Field(0.95, ge=0.5, le=1)
    b1_min: float = Field(0.90, ge=0.5, le=1)


class Action(BaseModel):
    cycle: int
    action: str
    labels: list[int] = []


@app.get("/health")
def health():
    return dict(queued=jobs.qsize(), active=len(live), status="ready")


@app.get("/sample")
def sample(n: int = 100):
    if n not in (0, 100, 500, 1000):
        raise HTTPException(400)
    return Response(
        ds.example(n),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=images.csv"},
    )


@app.post("/start")
def begin(
    source: str = Form(), config: str = Form("{}"), file: UploadFile | None = File(None)
):
    try:
        cfg = Settings.model_validate_json(config).model_dump()
    except Exception:
        raise HTTPException(422, "Check budget, epochs, cycles, seed and thresholds.")
    ext = source == "upload"
    mapping = []
    t = 0
    if ext:
        if not file or file.size > 16000000:
            raise HTTPException(400, "Select a CSV or ZIP under 16 MB.")
        try:
            images, mapping, report = ds.validate(file.file.read(16000001))
        except Exception as err:
            raise HTTPException(
                400,
                str(err)
                if type(err) == ValueError
                else "Invalid image or corrupt archive",
            )
        ids = np.arange(len(images)) + 50000
        if len(ids) < 51:
            raise HTTPException(400, f"At least 51 valid images required. {report}")
    elif source == "research":
        cfg = dict(default, epochs=5, budget=100, cycles=20)
        t = 4
        ids = historical(4)[1]["U"]
    elif source in ("100", "500", "1000"):
        ids = U[: int(source)]
    else:
        raise HTTPException(400)
    if not ext:
        report = dict(total=len(ids), eligible=len(ids), duplicates=0, conflicts=0)
        images = X[ids[:12]]
    if cfg["budget"] > len(ids):
        raise HTTPException(400, "Budget exceeds pool")
    with lock:
        if jobs.full() or len(list(home.glob("*/state.json"))) >= 150:
            raise HTTPException(429, "Capacity reached")
        root = home / secrets.token_hex(24)
        root.mkdir()
        np.save(root / "ids.npy", ids)
        if ext:
            np.save(root / "upload.npy", images)
        s = dict(
            cycle=t,
            config=cfg,
            external=ext,
            source=source,
            report=report,
            mapping=mapping,
            preview=[ds.thumb(x) for x in images[:12]],
            history=[],
            annotations=[],
            created=time.time(),
            version="E6-1",
            pool_hash=e.al_hash(ids, images if ext else X[ids]),
            eval_hash=e.al_hash(V),
            selectors=[weights(e.al_qnet), weights(e.al_net)],
        )
        submit(root, "baseline", s)
    return dict(key=root.name)


@app.get("/state")
def status(root: Path = Depends(token)):
    with lock:
        s = read(root / "state.json")
        if s["stage"] == "working" and root not in live:
            s.update(stage="retry", message="Worker interrupted. Retry to recover.")
        return s


@app.post("/action")
def action(body: Action, root: Path = Depends(token)):
    with lock:
        s = status(root)
        op = body.action
        if body.cycle != s["cycle"]:
            raise HTTPException(409, "Refresh this cycle")
        if root in live:
            if op == "cancel":
                abort.add(root)
                return {}
            raise HTTPException(409, "Operation already in progress")
        if op == "retry" and s["stage"] == "retry":
            op = s["action"]
        elif op == "finish" and s["stage"] == "ready":
            update(root, stage="done")
            return {}
        elif op == "edit" and s["stage"] == "review":
            update(root, stage="annotate")
            return {}
        elif op != {"ready": "rank", "annotate": "review", "review": "train"}.get(
            s["stage"]
        ):
            raise HTTPException(409, "Invalid transition")
        elif op == "review":
            if len(body.labels) != len(s["cards"]) or any(
                i not in range(10) for i in body.labels
            ):
                raise HTTPException(400, "Complete all labels")
            s["labels"] = body.labels
        submit(root, op, s)
    return {}


def csvtext(rows):
    f = io.StringIO()
    if rows:
        w = csv.DictWriter(
            f, fieldnames=sorted(set().union(*(row.keys() for row in rows)))
        )
        w.writeheader()
        w.writerows(rows)
    return f.getvalue()


@app.get("/export")
def export(root: Path = Depends(token)):
    s = status(root)
    if not s["history"]:
        raise HTTPException(409)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr(
            "experiment.json",
            json.dumps(
                {k: v for k, v in s.items() if k not in ("cards", "preview")}, indent=2
            ),
        )
        z.writestr(
            "metrics.csv",
            csvtext(
                [
                    {k: v for k, v in m.items() if not isinstance(v, (list, dict))}
                    for m in s["history"]
                ]
            ),
        )
        z.writestr(
            "annotations.csv",
            csvtext(
                [
                    dict(cycle=b["cycle"], id=i, label=names[y])
                    for b in s["annotations"]
                    for i, y in zip(b["ids"], b["labels"])
                ]
            ),
        )
        for m in s["history"][1:]:
            folder = root / str(m["cycle"])
            z.write(folder / "decisions.json", folder.name + "/decisions.json")
            z.write(folder / "scores.npz", folder.name + "/scores.npz")
        _, st, _ = snapshot(root, s)
        f = io.BytesIO()
        np.savez_compressed(f, **st)
        z.writestr("final-state.npz", f.getvalue())
        z.writestr("features.json", json.dumps(e.al_obj["names"]))
    return Response(buf.getvalue(), media_type="application/zip")


@app.get("/journey/{i}")
def journey(i: int, root: Path = Depends(token)):
    s = status(root)
    out = []
    for m in s["history"][1:]:
        with np.load(root / str(m["cycle"]) / "scores.npz") as f:
            hit = np.flatnonzero(f["ids"] == i)
            if not len(hit):
                continue
            j = int(hit[0])
            b = float(f["b"][j])
            p = f["p"][j]
            d = dict(
                cycle=m["cycle"],
                utility=float(f["utility"][j]),
                confidence=float(p.max()),
                pred=names[p.argmax()],
                B1=b if b >= 0 else None,
                queried=i in f["q"],
                features=f["x"][j].tolist(),
            )
            if b >= 0:
                d["features"] += f["extra"][np.sum(f["b"][:j] >= 0)].tolist()
                d.update(
                    next(
                        x
                        for x in read(root / str(m["cycle"]) / "decisions.json")
                        if x["id"] == i
                    )
                )
            out.append(d)
    if not out:
        raise HTTPException(404, "No committed observations for this ID")
    return dict(
        image=ds.thumb(raw_reader(root)(np.array([i]))[0]),
        events=out,
        features=e.al_obj["names"],
    )


@app.post("/predict")
def predict(
    index: int = Form(0),
    file: UploadFile | None = File(None),
    x_session: str = Header(""),
):
    if index not in range(100):
        raise HTTPException(400)
    try:
        im = ds.image(file.file.read(65536)) if file else X[U[index]]
    except Exception:
        raise HTTPException(400, "Use an RGB 32 × 32 PNG or JPEG")
    models = {"Initial M0": e.al_network(), "Research M20": historical(20)[0]}
    if (
        x_session
        and ds.re.fullmatch("[0-9a-f]{48}", x_session)
        and (home / x_session / "state.json").exists()
    ):
        root = token(x_session)
        s = status(root)
        if s["history"]:
            models["Session M" + str(s["cycle"])] = snapshot(root, s)[0]
    with torch.inference_mode():
        return dict(
            image=ds.thumb(im),
            predictions={
                k: m(pixels(im[None])).softmax(1)[0].tolist() for k, m in models.items()
            },
        )


@app.get("/report")
def report():
    path = D / "report.pdf"
    if not path.exists():
        raise HTTPException(404, "Report unavailable on this server")
    return FileResponse(path)


@app.get("/guide")
def guide():
    return FileResponse("docs/user_guide.md", media_type="text/plain")


@app.get("/tile/{index}")
def tile(index: int):
    if not 0 <= index < 35:
        raise HTTPException(404)
    return Response(
        base64.b64decode(ds.thumb(X[U[index + 1000]]).split(",")[1]),
        media_type="image/png",
        headers={"Cache-Control": "public,max-age=86400"},
    )


# The quiz uses selector development examples, isolated from all live pools.
quiz_pool = np.load(D / "partitions.npz")["meta_valid"]
assert not np.intersect1d(quiz_pool, np.r_[U, V, S]).size
games = {}
game_lock = threading.Lock()


@app.post("/quiz")
def quiz(game: str = Form(""), answer: int = Form(-1), model: int = Form(20)):
    with game_lock:
        now = time.monotonic()
        for k in list(games):
            if now - games[k][0] > 1800:
                del games[k]
        if not game:
            if model not in (0, 20) or answer != -1:
                raise HTTPException(400, "Choose M0 or M20")
            ids = secrets.SystemRandom().sample(quiz_pool.tolist(), 5)
            human = machine = 0
            result = {}
        else:
            if answer not in range(10):
                raise HTTPException(400, "Choose a class")
            if game not in games:
                raise HTTPException(409, "Round expired. Start a new game.")
            _, ids, human, machine, model = games.pop(game)
            i = ids.pop(0)
            net = historical(20)[0] if model else e.al_network()
            with torch.inference_mode():
                probs = net(pixels(X[[i]])).softmax(1)[0]
            pred = int(probs.argmax())
            true = int(Y[i])
            human += int(answer == true)
            machine += int(pred == true)
            result = dict(true=true, guess=pred, confidence=float(probs[pred]))
        if ids:
            if len(games) >= 256:
                del games[next(iter(games))]
            ticket = secrets.token_hex(20)
            games[ticket] = (now, ids, human, machine, model)
            result.update(game=ticket, image=ds.thumb(X[ids[0]]))
        return dict(
            **result, human=human, machine=machine, model=model, done=5 - len(ids)
        )


@app.get("/example/{index}")
def example(index: int):
    if not 0 <= index < 100:
        raise HTTPException(404)
    return Response(
        base64.b64decode(ds.thumb(X[U[index]]).split(",")[1]), media_type="image/png"
    )


app.mount("/", StaticFiles(directory="static", html=True))
