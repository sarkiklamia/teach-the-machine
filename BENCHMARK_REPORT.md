# CPU measurements

Windows, Python 3.10, two PyTorch CPU threads, one training worker. Quick Start feature processing took 14.75 and 27.42 seconds for rounds one and two. Training plus 500-image evaluation took 14.45 and 3.53 seconds. Process peak working set reached 502 MiB in the small test. No GPU required. Timings vary with machine load.

M4 continuation scored 19,600 candidates in 236.55 seconds. Five training epochs and monitoring took 28.81 seconds. The app can reuse that exact ranking. Later rounds are recomputed. Model parameters number 136,930 CNN, 3,585 VQNN and 1,089 B1. The CIFAR training pixel array alone uses 153,600,000 bytes.

## Nested pool check

M0 and L fixed. Compare the first 100 shared examples. The mean absolute VQNN change relative to 100 was 0.02999 at 500 and 0.04416 at 1,000. B1 scored 10, 36 and 70 candidates respectively. Only the three SVM ratios and two candidate density columns changed materially. The mean absolute F11 shift reached 0.05321 at 1,000. Feature times were 17.5, 18.0 and 22.2 seconds. These are demonstrations with different reference populations.

Full production memory, load capacity, cold starts and persistent storage limits have not been certified. No claim of free hosting suitability.
