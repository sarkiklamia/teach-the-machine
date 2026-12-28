# Teach the Machine

**[Open the hosted website → Start with the workflow](https://sarkiklamia.github.io/teach-the-machine/#workflow)**

No installation or sign-in required.

Which images need a human label, and when can a classifier trust its own predictions? Explore how the CNN classifies CIFAR-10 photos, how VQNN chooses images for review, and how VPLNN checks the reliability of predicted labels.

[Live Lab](https://sarkiklamia.github.io/teach-the-machine/#lab) · [Human vs CNN](https://sarkiklamia.github.io/teach-the-machine/#challenge) · [Model Playground](https://sarkiklamia.github.io/teach-the-machine/#play) · [Research](https://sarkiklamia.github.io/teach-the-machine/#research)

In **Quick Start**, label ten photos and see how one update to the CNN’s final layer changes predictions on 100 separate photos. Your browser computes the update using saved CNN features. **Resume Research** lets you change the cycle-five thresholds while keeping the first four cycles fixed. It uses recorded results and leaves the trained models unchanged.

[User guide](docs/user_guide.md) · [Validation](TEST_REPORT.md)

## Classroom photos

The public activities use four disjoint, class-balanced samples from the selector validation split, selected with seed 42 before inference. The 100 candidates and 100 evaluation images are separate from the 200 challenge and 50 playground photos. The official test set stays separate. No private checkpoints are included.

Image source — [CIFAR-10](https://www.cs.toronto.edu/~kriz/cifar.html), Alex Krizhevsky, Vinod Nair and Geoffrey Hinton. Alex Krizhevsky, [Learning Multiple Layers of Features from Tiny Images](https://www.cs.toronto.edu/~kriz/learning-features-2009-TR.pdf), 2009, chapter 3.

## Optional developer setup for the full local experiment

The full multi-cycle CIFAR-10 lab needs the Python service and authorized project artifacts. Model weights and session files stay private. To rebuild the classroom assets locally, run `python export_demo.py`, `python build_lesson.py`, `python check_lesson.py` and `python publish_replay.py` with the matching research assets. The check compares the browser calculation with a PyTorch gradient step and checks every threshold pair.

Use Python 3.10 and a fresh virtual environment. Run from this directory.

~~~sh
python -m pip install -r requirements.txt
python prepare.py /path/to/cifar-10-python.tar.gz
python verify.py
python -m uvicorn server:app --port 8765 --workers 1 --no-access-log
~~~

After the local server starts, open `http://127.0.0.1:8765` on that computer and choose Live Lab. If your private handoff already includes prepared assets, skip prepare.py. Windows users with dependencies installed can open Launch.cmd.

## Authorized artifacts

Request the private E6 teaching bundle from the project maintainers. Place the following files directly in assets/ before setup. No personal Drive connection is required.

- main_cnn_best.pt from the K6 run, final_vqnn.pt from Final_VQNN/25643d52bf3e7eb1bd64 and final_vplnn.pt from Final_VPLNN/29a68ba1a1bcab4fcbacfb. Both scaler pairs are embedded.
- partitions.npz from single_H_15a316843ab589d5e47c and matching split_indices.npz.
- E6 seed_42 cycle_04 and cycle_20 complete.pt files renamed m4.pt and m20.pt. Optional report.pdf is the English report Learning to Learn, chapters 7–13. Optional resume-rank.npz can be built by resume.py, which also runs an oracle fixture.
- Use the original [CIFAR-10 Python archive](https://www.cs.toronto.edu/~kriz/cifar.html). Without an argument prepare.py looks in Downloads then attempts the original Toronto URL. Only use trusted official archives. Training rows are decoded locally, test image hashes are used for exclusion only. Follow the dataset provider's terms.

See ARTIFACT_INVENTORY.json for file sizes and SHA-256 hashes. The public site includes the 450 classroom photos and saved predictions described above. Full datasets, model checkpoints, uploads and session files stay private.

## Experiments

Run python -m pytest -q, python proof.py, python resume.py and python poolcheck.py. These tests actually train models. See [model contracts](MODEL_CONTRACTS.md), [architecture](docs/architecture.md), [API](docs/api.md), [deployment](docs/deployment.md), [benchmarks](BENCHMARK_REPORT.md) and [limitations](docs/scientific_limitations.md).
