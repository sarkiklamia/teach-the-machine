from core import *
import tempfile

# Compare identical first 100 examples inside nested pools with the same M0 and L.
with tempfile.TemporaryDirectory() as folder:
    for n in (100, 500, 1000):
        t = time.monotonic()
        r = rank(
            e.al_network(),
            start(U[:n]),
            default,
            raw_reader(Path(folder)),
            lambda s: None,
        )
        if n == 100:
            base = r
        print(
            "N",
            n,
            "seconds",
            round(time.monotonic() - t, 1),
            "delta",
            np.abs(r["x"][:100] - base["x"]).mean(0).round(5).tolist(),
            "VQNN MAE",
            np.abs(r["utility"][:100] - base["utility"]).mean(),
            "B1 scored",
            (r["b"] >= 0).sum(),
            flush=True,
        )
