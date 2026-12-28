"""Prepare a private browser inference file and public predictions for original art."""

from core import D, e, np, torch, pixels, json, Path
from resume import historical
from datasets import image
import hashlib


@torch.inference_mode()
def export():
    models = {
        "Initial M0": e.al_network(),
        "Research M4": historical(4)[0],
        "Research M20": historical(20)[0],
    }
    parts = [e.al_mu, e.al_sd]
    for net in models.values():
        net.eval()
        for block in list(net)[:4]:
            conv, bn = block[:2]
            scale = bn.weight / torch.sqrt(bn.running_var + bn.eps)
            parts.extend(
                [
                    conv.weight * scale[:, None, None, None],
                    bn.bias - scale * bn.running_mean,
                ]
            )
        parts.extend([net[-1].weight, net[-1].bias])
    data = b"".join(t.cpu().numpy().astype("<f4").tobytes() for t in parts)
    (D / "teaching-models.bin").write_bytes(data)
    art = {}
    for name in ["jet", "boat", "auto", "cat"]:
        x = image(Path(f"static/{name}.png").read_bytes())
        art[name] = {
            k: m(pixels(x[None])).softmax(1)[0].tolist() for k, m in models.items()
        }
        print(name, [round(max(p), 3) for p in art[name].values()])
    Path("static/art.js").write_text(
        "const demoDigest="
        + json.dumps(hashlib.sha256(data).hexdigest())
        + ",examples="
        + json.dumps(art)
        + ";\n"
    )


if __name__ == "__main__":
    export()
