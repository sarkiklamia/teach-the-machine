# Teach the Machine

A CIFAR-10 active learning laboratory. Annotate a VQNN query batch, inspect B1 reliability and temporal votes, fine-tune a real CNN, and compare the updated model against a fixed evaluation panel.

**[Open the interactive lab](https://sarkiklamia.github.io/teach-the-machine/?v=33#lab)** · [User guide](docs/user_guide.md) · [Validation](TEST_REPORT.md)

The public link works without an account. **Quick Start** runs one final-layer SGD update in the browser with ten human labels and cached responses from the CNN on CIFAR-10 photos. **Resume Research** replays the cycle-five decision using grouped counts computed from the recorded E6 scores. The controls hold the first four cycles fixed. The research curves and official result are recorded separately.

The full multi-cycle CIFAR-10 lab needs the Python service and authorized project artifacts. Model weights and session files stay private. To rebuild the classroom assets locally, run `python export_demo.py`, `python build_lesson.py`, `python check_lesson.py` and `python publish_replay.py` with the matching research assets. The check compares the browser calculation with a PyTorch gradient step and checks every threshold pair.

## Classroom photos

The public activities use four disjoint, class-balanced samples from the selector validation split, selected with seed 42 before inference. The 100 candidates and 100 evaluation images are separate from the 200 challenge and 50 playground photos. The official test set stays separate. No private checkpoints are included.

Image source — [CIFAR-10](https://www.cs.toronto.edu/~kriz/cifar.html), Alex Krizhevsky, Vinod Nair and Geoffrey Hinton. Alex Krizhevsky, [Learning Multiple Layers of Features from Tiny Images](https://www.cs.toronto.edu/~kriz/learning-features-2009-TR.pdf), 2009, chapter 3.

## Start locally

Use Python 3.10 and a fresh virtual environment. Run from this directory.

~~~sh
python -m pip install -r requirements.txt
python prepare.py /path/to/cifar-10-python.tar.gz
python verify.py
python -m uvicorn server:app --port 8765 --workers 1 --no-access-log
~~~

Open http://127.0.0.1:8765 and choose Live laboratory. If your private handoff already includes prepared assets, skip prepare.py. Windows users with dependencies installed can open Launch.cmd.

## Authorized artifacts

Request the private E6 teaching bundle from the project maintainers. Place the following files directly in assets/ before setup. No personal Drive connection is required.

- main_cnn_best.pt from the K6 run, final_vqnn.pt from Final_VQNN/25643d52bf3e7eb1bd64 and final_vplnn.pt from Final_VPLNN/29a68ba1a1bcab4fcbacfb. Both scaler pairs are embedded.
- partitions.npz from single_H_15a316843ab589d5e47c and matching split_indices.npz.
- E6 seed_42 cycle_04 and cycle_20 complete.pt files renamed m4.pt and m20.pt. Optional report.pdf is the English report Learning to Learn, chapters 7–13. Optional resume-rank.npz can be built by resume.py, which also runs an oracle fixture.
- Use the original [CIFAR-10 Python archive](https://www.cs.toronto.edu/~kriz/cifar.html). Without an argument prepare.py looks in Downloads then attempts the original Toronto URL. Only use trusted official archives. Training rows are decoded locally, test image hashes are used for exclusion only. Follow the dataset provider's terms.

See ARTIFACT_INVENTORY.json for file sizes and SHA-256 hashes. Checkpoints, images, reference labels, uploads and sessions are excluded from Git. No missing model is replaced with synthetic data.

## Experiments

Run python -m pytest -q, python proof.py, python resume.py and python poolcheck.py. These tests actually train models. See [model contracts](MODEL_CONTRACTS.md), [architecture](docs/architecture.md), [API](docs/api.md), [deployment](docs/deployment.md), [benchmarks](BENCHMARK_REPORT.md) and [limitations](docs/scientific_limitations.md).
