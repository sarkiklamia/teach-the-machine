# Research audit
Source of truth is Learn_to_learn.ipynb, 232 cells, especially 177–206 and 225. Original M0, final VQNN and B1 exports and partitions were downloaded from the project account. The local split must match all 36,000 development IDs before preparation. The 9,000 validation examples were used during development. The app uses a disjoint subset of the 5,000 internal examples for repeatable monitoring. This is not an untouched test. The official 10,000 are excluded by content.

Blocking for exact historical continuation until imported: complete.pt from E6 seed 42 with L/Y, U, P/PY, previous and history. Important for playground comparison: final complete.pt. Optional: historical per-image features and original hardware. Available cycles.csv contains recorded validation trajectories. No simulator fallback.

The export policy includes earlier threshold experiments. Integrated cell 201 overrides these with two gates and no additional vote threshold on neighbors. The notebook short-circuits at 100 remaining because its budget is 100. Demonstrations use smaller budgets and stop before fewer than 51 candidates can be scored. Candidate-relative features shift as described in MODEL_CONTRACTS.md. E4 has no pseudo-labels, E5 uses CNN confidence plus temporal consistency, E6 adds B1. Only E6 runs interactively.

## Resolved items
Both M4 and M20 were retrieved from the recorded E6 seed_42 folder. M4 includes all 19,600 remaining image histories and restored successfully. The M20 CNN hash matches the official report. The active learner uses a seed-789 Wider checkpoint and a seed-42 B1, independent of the training seed. VQNN parity passed. See TEST_REPORT.md for remaining limits.
