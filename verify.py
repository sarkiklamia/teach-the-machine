from pathlib import Path
import json, hashlib


def verify():
    data = json.loads(Path("ARTIFACT_INVENTORY.json").read_text())
    for name, item in data.items():
        if name.endswith((".ipynb", ".pdf", ".gz")) or name == "resume-rank.npz":
            continue
        path = Path("static" if name.endswith(".csv") else "assets") / name
        if (
            not path.exists()
            or hashlib.sha256(path.read_bytes()).hexdigest() != item["sha256"]
        ):
            raise ValueError("Missing or incompatible file " + name)


if __name__ == "__main__":
    verify()
    from resume import historical
    from core import e, weights, evaluate, np

    for n in [4, 20]:
        net, st = historical(n)
        print(n, weights(net), len(st["U"]))
    print(
        "M0 validation",
        evaluate(e.al_network(), np.load(e.D / "split_indices.npz")["val_idx"])[
            "accuracy"
        ],
    )
    print("B1 seed", e.al_obj["seed"], "VQNN seed", e.al_q["seed"])
    print(
        "parameters",
        [
            sum(x.numel() for x in m.parameters())
            for m in [e.al_network(), e.al_qnet, e.al_net]
        ],
    )
