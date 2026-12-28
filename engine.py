# Port of Learn_to_learn.ipynb cells 177,179,180,201,203,204
from pathlib import Path
import os, hashlib, json
import numpy as np
import pandas as pd
import torch
from torch import nn
from torch.nn import functional as F
from scipy.special import xlogy
from sklearn.svm import SVC, LinearSVC
from sklearn.multiclass import OneVsRestClassifier
from sklearn.linear_model import LogisticRegression, Perceptron
from sklearn.ensemble import RandomForestClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import NearestNeighbors
from threadpoolctl import threadpool_limits

torch.set_num_threads(2)
D = Path("assets")


def ap_load(path):
    return torch.load(path, weights_only=True, map_location="cpu")


def ap_store(path, obj):
    tmp = path.with_suffix(".partial")
    torch.save(obj, tmp)
    os.replace(tmp, path)


al_ck = ap_load(D / "main_cnn_best.pt")
al_q = ap_load(D / "final_vqnn.pt")
al_obj = ap_load(D / "final_vplnn.pt")
al_cols = list(al_q["names"])
al_dev = torch.device("cpu")
al_mu, al_sd = al_ck["mean"], al_ck["std"]
al_cfg = dict(
    seed=42,
    noise_std=0.01,
    batch_size=256,
    committee=5,
    smoothing=0.05,
    perturbations=5,
)
ap_cfg = dict(lr=0.0003, weight_decay=0.01)
al_net = nn.Sequential(
    nn.Linear(16, 32),
    nn.ReLU(),
    nn.Dropout(al_obj["config"]["mlp_dropout"]),
    nn.Linear(32, 16),
    nn.ReLU(),
    nn.Linear(16, 1),
)
al_net.load_state_dict(al_obj["model"])
al_net.eval().requires_grad_(False)


def al_hash(*objects):
    h = hashlib.sha256()
    for x in objects:
        if isinstance(x, np.ndarray):
            h.update(str((x.dtype, x.shape)).encode())
            h.update(np.ascontiguousarray(x).tobytes())
        else:
            h.update(json.dumps(x, sort_keys=True).encode())
    return h.hexdigest()


def _initial_net():
    ck = al_ck

    def block(a, b, pool=True):
        return nn.Sequential(
            nn.Conv2d(a, b, 3, padding=1, bias=False),
            nn.BatchNorm2d(b),
            nn.ReLU(),
            *([nn.MaxPool2d(2)] if pool else []),
        )

    with torch.random.fork_rng(devices=[]):
        net = nn.Sequential(
            block(3, 24),
            block(24, 48),
            block(48, 96),
            block(96, 96, False),
            nn.AdaptiveAvgPool2d(1),
            nn.Flatten(),
            nn.Dropout(0.3),
            nn.Linear(96, 10),
        )
    net.load_state_dict(ck["model"], strict=True)
    assert all(
        t.data_ptr() != ck["model"][k].data_ptr() for k, t in net.state_dict().items()
    )
    return net.eval().requires_grad_(False)


def al_q_network(weights):
    with torch.random.fork_rng(devices=[]):
        net = nn.Sequential(
            nn.Linear(14, 64),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, 16),
            nn.ReLU(),
            nn.Linear(16, 1),
            nn.Sigmoid(),
        )
    net.load_state_dict(weights, strict=True)
    return net.eval().requires_grad_(False)


al_qnet = al_q_network(al_q["model"])


@torch.inference_mode()
def al_predict(net, obj, x, logits=False):
    if not len(x):
        return np.empty(0, dtype=np.float32)
    z = ((torch.as_tensor(x, dtype=torch.float64) - obj["mean"]) / obj["scale"]).float()
    y = net(z).flatten()
    return (y.sigmoid() if logits else y).numpy().copy()


@torch.inference_mode()
def al_cnn_outputs(model, images, ids, mu, sigma, cfg, perturb=False):
    dev = next(model.parameters()).device
    trunk = model[:-2]
    rng = torch.Generator(device=dev).manual_seed(cfg["seed"] + 600)
    out_z, out_p, out_kl = [], [], []
    for start in range(0, len(ids), cfg["batch_size"]):
        batch_ids = ids[start : start + cfg["batch_size"]]
        x = torch.as_tensor(images[batch_ids], device=dev).float() / 255
        z = trunk((x - mu) / sigma)
        logp = model[-1](z).log_softmax(1)
        p = logp.exp()
        out_z.append(z.cpu().numpy())
        out_p.append(p.cpu().numpy())
        if perturb:
            total = torch.zeros(len(x), device=dev)
            for _ in range(cfg["perturbations"]):
                noise = (
                    torch.randn(x.shape, device=dev, generator=rng) * cfg["noise_std"]
                )
                noisy = (x + noise).clamp(0, 1)
                logq = model((noisy - mu) / sigma).log_softmax(1)
                total += (p * (logp - logq)).sum(1).clamp_min(0)
            out_kl.append((total / cfg["perturbations"]).cpu().numpy())
    return (
        np.vstack(out_z),
        np.vstack(out_p),
        np.concatenate(out_kl) if perturb else None,
    )


# Larger F2 means greater uncertainty. F15 uses the final linear layer including its bias, with the training label smoothing and dropout disabled.


def al_probability_and_egl(p, z, smoothing):
    p = np.asarray(p, dtype=np.float64)
    assert (
        np.isfinite(p).all() and (p >= 0).all() and np.allclose(p.sum(1), 1, atol=1e-5)
    )
    p = p / p.sum(1, keepdims=True)
    n = p.shape[1]
    a, b = np.sort(p, axis=1)[:, -1:-3:-1].T
    uncertainty = np.column_stack(
        [-xlogy(p, p).sum(1) / np.log(n), 1 - (a - b), b / a, 1 - a]
    )
    # For label c the logit gradient is p - smoothing/n - (1-smoothing)*one_hot(c).
    r = p - smoothing / n
    t = 1 - smoothing
    squared = (r * r).sum(1, keepdims=True) + t * t - 2 * t * r
    egl = np.sqrt(1 + (z * z).sum(1)) * (p * np.sqrt(np.maximum(0, squared))).sum(1)
    return uncertainty, egl


# Fit each model once per state. Divide absolute scores by their pool mean separately for each class, then take the minimum. For a linear model this cancels the weight norm. Nonlinear scores are proximity proxies. Smaller means closer.
def al_svm_ratios(zl, y, zu, seed, kernel_name):
    result = []
    for kernel in [kernel_name]:
        print("Fitting SVM", kernel, flush=True)
        base = (
            LinearSVC(C=1, dual=False, max_iter=10000, random_state=seed)
            if kernel == "linear"
            else SVC(C=1, kernel=kernel, gamma="scale", degree=3)
        )
        clf = OneVsRestClassifier(base).fit(zl, y)
        scores = np.abs(clf.decision_function(zu))
        scale = scores.mean(0)
        if np.any(scale < 1e-12):
            raise ValueError(f"Degenerate {kernel} SVM. Inspect the class scores.")
        result.append((scores / scale).min(1))
    return np.column_stack(result)


# Use raw CNN embeddings. Cosine density is exact and excludes self. Euclidean density averages 1/(1+distance) over the nearest 50 other candidates. Exact nearest-neighbor search can take time.
def al_js_score(distributions):
    probs = np.asarray(distributions, dtype=np.float64)
    probs /= probs.sum(axis=2, keepdims=True)

    def entropy(p):
        return -xlogy(p, p).sum(axis=-1)

    score = entropy(probs.mean(0)) - entropy(probs).mean(0)
    return np.clip(score / np.log(min(len(probs), probs.shape[-1])), 0, 1)


def al_consensus(zl, y, zu, cfg):
    seed = cfg["seed"]

    def proba(model, x):
        assert np.array_equal(model.classes_, np.arange(10))
        return model.predict_proba(x)

    committee = []
    for i in range(cfg["committee"]):
        mlp = MLPClassifier(
            hidden_layer_sizes=(64,),
            activation="tanh",
            max_iter=1500,
            tol=5e-4,
            random_state=seed + 100 + i,
        ).fit(zl, y)
        committee.append(proba(mlp, zu))
    qbc = al_js_score(committee)
    logistic = LogisticRegression(max_iter=2000).fit(zl, y)
    forest = RandomForestClassifier(
        n_estimators=100, min_samples_leaf=2, random_state=seed + 201, n_jobs=2
    ).fit(zl, y)
    perceptron = Perceptron(max_iter=1000, random_state=seed + 200).fit(zl, y)
    votes = np.stack([m.predict(zu) for m in (perceptron, forest, logistic)])
    fractions = np.column_stack([(votes == c).mean(0) for c in range(10)])
    colearn = -xlogy(fractions, fractions).sum(1) / np.log(3)
    return np.column_stack([qbc, colearn])


def ap_votes(previous, history, pred, passes):
    h = np.roll(history, 1, axis=1)
    h[pred != previous] = False
    h[:, 0] = passes
    return h


def features(al_m, al_s, al_label, al_u, al_raw, al_plan, progress):
    if len(al_u) < 51:
        raise ValueError("At least 51 candidates required")

    def al_stage(name, fn, *deps):
        progress(name)
        return fn()

    def al_clean():
        ids = np.r_[al_s, al_u]
        z, p, _ = al_cnn_outputs(
            al_m, al_raw(ids, True), np.arange(len(ids)), al_mu, al_sd, al_cfg
        )
        return dict(
            zl=z[: len(al_s)],
            zu=z[len(al_s) :],
            p=p[len(al_s) :],
            ids=al_u,
            labeled_ids=al_s,
        )

    al_clean_data = al_stage("clean", al_clean)
    al_zl, al_zu, al_p = [al_clean_data[k] for k in ("zl", "zu", "p")]
    assert (
        al_zl.shape == (len(al_s), 96)
        and al_zu.shape == (len(al_u), 96)
        and al_p.shape == (len(al_u), 10)
    )
    assert np.array_equal(al_clean_data["ids"], al_u) and np.allclose(
        al_p.sum(1), 1, atol=1e-5
    )
    al_pred, al_conf = al_p.argmax(1), al_p.max(1)

    @torch.inference_mode()
    def al_noise():
        raw = al_raw(al_u, True)

        def repeat(r):
            gen = torch.Generator(device=al_dev).manual_seed(al_cfg["seed"] + 600 + r)
            result = []
            for start in range(0, len(raw), al_cfg["batch_size"]):
                sl = slice(start, start + al_cfg["batch_size"])
                x = torch.from_numpy(raw[sl]).to(al_dev).float() / 255
                x = (
                    x
                    + torch.randn(x.shape, generator=gen, device=al_dev)
                    * al_cfg["noise_std"]
                ).clamp(0, 1)
                logq = al_m((x - al_mu) / al_sd).log_softmax(1)
                p = torch.from_numpy(al_p[sl]).to(al_dev)
                result.append(
                    F.kl_div(logq, p, reduction="none")
                    .sum(1)
                    .clamp_min(0)
                    .cpu()
                    .numpy()
                )
            return dict(kl=np.concatenate(result))

        return dict(
            kl=np.mean(
                [
                    al_stage(f"noise_repeat_{r}", lambda: repeat(r), al_p)["kl"]
                    for r in range(5)
                ],
                0,
            ),
            reused=False,
        )

    al_noise_data = al_stage("F16", al_noise, al_p)

    def al_base_values():
        prob, egl = al_probability_and_egl(al_p, al_zu, al_cfg["smoothing"])
        counts = np.bincount(al_label, minlength=10)
        return dict(
            prob=prob[:, [0, 1, 3]], egl=egl, deficit=al_p @ (1 - counts / counts.max())
        )

    al_base_values_out = al_stage("F01_F02_F04_F15_F18", al_base_values, al_p, al_zu)
    al_scale = StandardScaler().fit(al_zl)
    al_a, al_b = al_scale.transform(al_zl), al_scale.transform(al_zu)
    with threadpool_limits(limits=2):
        al_svm = np.column_stack(
            [
                al_stage(
                    "svm_" + k,
                    lambda: dict(
                        x=al_svm_ratios(al_a, al_label, al_b, al_cfg["seed"], k)
                    ),
                    al_a,
                    al_b,
                )["x"]
                for k in ("linear", "rbf", "poly")
            ]
        )
        al_votes = al_stage(
            "F12_F14",
            lambda: dict(x=al_consensus(al_a, al_label, al_b, al_cfg)),
            al_a,
            al_b,
        )["x"]

    # 4/6 · Exact geometry in blocks. Recompute pool-dependent values on U_AL only.
    def al_angles():
        a, b = [
            z / np.maximum(np.linalg.norm(z, axis=1, keepdims=True), 1e-12)
            for z in (al_zl, al_zu)
        ]
        nearest = np.concatenate([(q @ a.T).max(1) for q in np.array_split(b, 40)])
        return dict(
            angle=np.arccos(nearest.clip(-1, 1)),
            density=(b @ b.sum(0, dtype=np.float64) - (b * b).sum(1))
            / max(1, len(b) - 1),
        )

    @torch.inference_mode()
    def al_local():
        if len(al_zu) < 51:
            return dict(
                local=np.zeros(len(al_zu))
                if len(al_zu) == 1
                else (
                    1
                    / (
                        1
                        + NearestNeighbors(n_neighbors=len(al_zu) - 1)
                        .fit(al_zu)
                        .kneighbors()[0]
                    )
                ).mean(1)
            )
        z = torch.from_numpy(al_zu).to(al_dev)
        pieces = []
        for i in range(0, len(z), 256):
            dist = torch.cdist(
                z[i : i + 256], z, compute_mode="donot_use_mm_for_euclid_dist"
            )
            dist[:, i : i + len(dist)].fill_diagonal_(float("inf"))
            pieces.append(
                (1 / (1 + dist.topk(50, largest=False).values)).mean(1).cpu().numpy()
            )
        values = np.concatenate(pieces)
        # Independent exact check against the original sklearn definition.
        probe = np.linspace(0, len(z) - 1, 16, dtype=int)
        ds, ix = (
            NearestNeighbors(n_neighbors=51, algorithm="brute")
            .fit(al_zu)
            .kneighbors(al_zu[probe])
        )
        ds[ix == probe[:, None]] = np.inf
        np.testing.assert_allclose(
            values[probe], (1 / (1 + np.sort(ds)[:, :50])).mean(1), atol=2e-5, rtol=2e-4
        )
        return dict(local=values)

    with threadpool_limits(limits=4):
        al_geo = al_stage("F09_F10", al_angles, al_zl, al_zu)
        al_local_out = al_stage("F11", al_local, al_zu)
    al_order = "F01_entropy F02_margin_uncertainty F04_least_confidence F05_linear_ratio F07_rbf_ratio F08_poly_ratio F09_angle_rad F10_global_cosine F11_local_euclidean F12_committee_js F14_vote_entropy F15_last_layer_egl F16_noise_kl F18_class_deficit".split()
    assert al_order == al_cols and al_order + [
        "F19_neighbor_agreement",
        "F20_augmentation_consistency",
    ] == list(al_obj["names"])
    al_values = al_base_values_out
    al_x14 = pd.DataFrame(
        np.column_stack(
            [
                al_values["prob"],
                al_svm,
                al_geo["angle"],
                al_geo["density"],
                al_local_out["local"],
                al_votes,
                al_values["egl"],
                al_noise_data["kl"],
                al_values["deficit"],
            ]
        ),
        columns=al_order,
        index=al_u,
    )[al_cols].to_numpy(copy=True)
    assert al_x14.shape == (len(al_u), 14) and np.isfinite(al_x14).all()

    def al_rank():
        score = al_predict(al_qnet, al_q, al_x14)
        top = np.lexsort((al_u, -score))[: al_plan["budget"]]
        return dict(
            ids=al_u, X=al_x14, names=al_cols, utility=score, query_preview=al_u[top]
        )

    al_ranked = al_stage("vqnn", al_rank, al_x14)
    al_query = al_ranked["query_preview"]
    al_remaining = ~np.isin(al_u, al_query)
    al_ix = np.flatnonzero(al_remaining & (al_conf >= al_plan["cnn_min"]))
    al_eligible = al_u[al_ix]
    assert (
        len(al_remaining.nonzero()[0]) == len(al_u) - len(al_query)
        and not np.intersect1d(al_query, al_eligible).size
    )
    print("Acquisition | CNN confidence passes:", len(al_ix))

    # 5/6 · F19 and ten reproducible F20 views only for candidates passing the CNN threshold.
    # Reference labels come from the starting snapshot, before the 100 preview queries.
    def al_neighbors():
        if not len(al_ix):
            return dict(agreement=np.empty(0))
        ix = (
            NearestNeighbors(n_neighbors=20, algorithm="brute")
            .fit(al_zl)
            .kneighbors(al_zu[al_ix], return_distance=False)
        )
        return dict(agreement=(al_label[ix] == al_pred[al_ix, None]).mean(1))

    al_19 = al_stage("F19", al_neighbors, al_eligible, al_zl, al_zu, al_pred)[
        "agreement"
    ]

    @torch.inference_mode()
    def al_view(view, raw):
        # Seed independently by image ID and view, preserving transformations after filtering.
        params = []
        for img in al_eligible:
            rng = np.random.default_rng([al_plan["seed"], int(img), view])
            params.append(
                (*rng.integers(0, 5, 2), rng.random() < 0.5, rng.uniform(0.9, 1.1))
            )
        out = []
        for start in range(0, len(raw), 256):
            sl = slice(start, start + 256)
            pad = F.pad(
                torch.from_numpy(raw[sl]).float() / 255, (2,) * 4, mode="reflect"
            )
            crops = []
            for im, (i, j, flip, factor) in zip(pad, params[sl]):
                crop = im[:, i : i + 32, j : j + 32]
                crops.append((crop.flip(2) if flip else crop) * float(factor))
            x = torch.stack(crops).clamp(0, 1).to(al_dev)
            out.append(al_m((x - al_mu) / al_sd).argmax(1).cpu().numpy())
        return dict(pred=np.concatenate(out))

    def al_consistency():
        if not len(al_ix):
            return dict(agreement=np.empty(0))
        raw = al_raw(al_eligible, True)
        predictions = [
            al_stage(f"view_{r:02}", lambda: al_view(r, raw), al_eligible)["pred"]
            for r in range(10)
        ]
        return dict(agreement=(np.stack(predictions) == al_pred[al_ix]).mean(0))

    al_20 = al_stage("F20", al_consistency, al_eligible, al_pred[al_ix])["agreement"]
    al_x16 = np.column_stack([al_x14[al_ix], al_19, al_20])
    assert al_x16.shape == (len(al_ix), 16) and np.isfinite(al_x16).all()

    def al_reliability():
        score = al_predict(al_net, al_obj, al_x16, logits=True)
        return dict(
            ids=al_eligible,
            X=al_x16,
            names=al_obj["names"],
            reliability=score,
            passes=score >= al_plan["b1_min"],
            predicted=al_pred[al_ix],
        )

    al_scored = al_stage("vplnn", al_reliability, al_eligible, al_x16, al_pred[al_ix])

    b = np.full(len(al_u), -1.0)
    b[al_ix] = al_scored["reliability"]
    return dict(
        ids=al_u,
        p=al_p,
        q=al_query,
        x=al_x14,
        extra=al_x16[:, 14:],
        utility=al_ranked["utility"],
        b=b,
    )


def fa_fit(net, st, t, epochs, folder, key, seed, ap_pixels, progress):
    path = folder / "resume.pt"
    l, p = len(st["L"]), len(st["P"])
    weight = min(0.5, l / (2 * p)) if p else 0.0
    x = ap_pixels(np.r_[st["L"], st["P"]])
    y = torch.tensor(np.r_[st["Y"], st["PY"]], dtype=torch.long)
    w = torch.ones(len(y))
    w[l:] = weight
    assert float(w[l:].double().sum()) <= l / 2 + 1e-3
    net.requires_grad_(True)
    opt = torch.optim.AdamW(
        net.parameters(), lr=ap_cfg["lr"], weight_decay=ap_cfg["weight_decay"]
    )
    losses = []
    if path.exists():
        resume = ap_load(path)
        assert resume["key"] == key
        net.load_state_dict(resume["model"])
        opt.load_state_dict(resume["opt"])
        losses = resume["losses"]
    for epoch in range(len(losses) + 1, epochs + 1):
        progress(f"Training epoch {epoch}/{epochs}")
        torch.manual_seed(seed * 10000 + t * 100 + epoch)
        net.train()
        total = 0.0
        for ix in torch.randperm(len(x)).split(64):
            pad = F.pad(x[ix], (4,) * 4, mode="reflect")
            offsets = torch.randint(9, (len(ix), 2)).tolist()
            crop = torch.stack(
                [im[:, i : i + 32, j : j + 32] for im, (i, j) in zip(pad, offsets)]
            )
            crop = torch.where(torch.rand(len(ix), 1, 1, 1) < 0.5, crop.flip(3), crop)
            opt.zero_grad(set_to_none=True)
            ce = F.cross_entropy(
                net(crop.to(al_dev)),
                y[ix].to(al_dev),
                reduction="none",
                label_smoothing=0.05,
            )
            weights = w[ix].to(al_dev)
            loss = (ce * weights).sum() / weights.sum()
            if not torch.isfinite(loss):
                raise FloatingPointError((t, epoch))
            loss.backward()
            opt.step()
            total += float((ce.detach() * weights).sum())
        losses.append(total / float(w.sum()))
        ap_store(
            path,
            dict(key=key, model=net.state_dict(), opt=opt.state_dict(), losses=losses),
        )
    net.eval().requires_grad_(False)
    return dict(
        pseudo_weight=weight,
        train_loss=losses[-1],
        steps=epochs * ((len(x) + 63) // 64),
        nominal_pseudo_pct=100 * p * weight / (l + p * weight),
    ), losses


# Copying an immutable template avoids touching the training thread's global RNG.
import copy

_template = _initial_net()


def al_network():
    return copy.deepcopy(_template)
