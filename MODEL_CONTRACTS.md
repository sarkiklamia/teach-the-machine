# Model and cycle contracts
CHW RGB uint8 divided by 255, M0 mean/std tensors, 24/48/96/96 conv BN ReLU with pooling on first three, GAP to 96, dropout .3 and ten logits. Softmax supplies confidence. The selectors standardize float64 inputs with stored means and scales before float32 prediction. Wider 14/64/32/16/1 ReLU and sigmoid predicts normalized proxy ranks learned by MSE. B1 16/32/16/1 ReLU and logistic output estimates correctness trained by BCE.

Ordered features on current CNN, recalculated before new labels enter L
- F01 normalized entropy, F02 one minus margin and F04 one minus confidence use one probability vector.
- F05 linear, F07 RBF and F08 polynomial OvR absolute decision scores fit on standardized verified embeddings with all classes. Minimum over classes after dividing by each current pool mean. Degenerate means fail.
- F09 nearest verified angle. F10 average cosine to other candidates. F11 average inverse one-plus-distance to 50 nearest other candidates. Pool densities and SVM ratios depend on current U, so shrinking U changes scores even for the same image.
- F12 disagreement among five fitted MLPs, F14 vote entropy of perceptron, random forest and logistic regression. Both fit on verified labels only.
- F15 smoothed expected gradient length includes bias. F16 mean KL for five noise views. F18 predicted mass weighted by verified class deficits.
- B1 adds F19 fraction of 20 verified neighbors agreeing with prediction and F20 agreement across ten seeded transforms. External data uses identical math, with unknown domain shift. No cross-pool padding.

Rank descending then numeric ID ascending. Lock human queries. Both gates use pre-update context. Shift history once per cycle, reset on class change, prepend gate pass. Promote with five of seven votes. P is permanent. Train all layers from previous weights with new AdamW .0003 decay .01, shuffled batches of 64, reflected crops and flips, .05 smoothed CE normalized by batch weight sum. P weight min(.5,L/(2P)). Epoch seed = training seed times 10000 + cycle times 100 + epoch. Re-evaluate before commit.
