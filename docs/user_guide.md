# Teach the Machine | User guide

## [Open the hosted website](https://sarkiklamia.github.io/teach-the-machine/#workflow)

Start with **Workflow** to explore the three networks, then open [Live Lab](https://sarkiklamia.github.io/teach-the-machine/#lab) to try the two activities. No installation or sign-in is required.

1. **Quick Start** highlights the ten photos selected by the trained VQNN. Label each one, review the class mix, then train the CNN’s final layer. Compare the same 100 separate photos before and after your update. Select a thumbnail to see the change in probability. Try correcting a label and training again from the original model. This exercise uses cached model responses on real CIFAR-10 photos. It measures a small teaching update, separate from the CIFAR-10 result.
2. **Resume Research** opens a replay of the fifth cycle. At the original cutoffs, 1,072 images passed both filters and 512 had the required votes. Raise the VPLNN cutoff and watch the number confirmed. The first four cycles stay fixed. Changing a slider leaves the recorded accuracy unchanged.
3. **Research** lets you move through all 20 cycles, compare strategies, choose a seed and inspect the official evaluation. The **Workflow** diagram explains each model. **Human vs CNN** draws ten photos without replacement from a separate bank of 200. Both M0 and M20 reveal their recorded guesses after you answer. Only the selected opponent counts toward the score. Use **Playground** to compare the CNN’s recorded answers to the same photo at three stages. All 50 photos show the dataset class and whether each prediction is correct.

The public activities use 450 unique images from the 2,000-image meta-validation split. Seed 42 fixes the samples before scoring. Each class contributes 10 candidates, 10 Quick Start evaluation examples, 20 challenge examples and 5 playground examples. These development images cannot establish independent test performance.

Image source — [CIFAR-10](https://www.cs.toronto.edu/~kriz/cifar.html), Alex Krizhevsky, Vinod Nair and Geoffrey Hinton. See Alex Krizhevsky, [Learning Multiple Layers of Features from Tiny Images](https://www.cs.toronto.edu/~kriz/learning-features-2009-TR.pdf), 2009, chapter 3.

## Full local experiment with the private Python service

1. In the local Live lab, choose Quick Start or Resume Research. Quick Start uses the first 100 eligible images from the CIFAR-10 active learning pool, 10 queries per round and one training epoch. Its 100-image pool supports five cycles because ranking requires at least 51 remaining images. The full research protocol used 20,000, 100 and five. The metrics on this page always use the same separate 500 internal images.
2. Review the validation summary and click Rank. You can leave the tab open or return to a saved session on this browser. Do not share the browser profile or session key.
3. Assign one of ten classes to every query. Skip defers a decision. Select the labeled thumbnail to revise it. Click Confirm only when all have labels.
4. Inspect the proposed training counts and votes. Each image must keep the same predicted class for its votes to accumulate. The newest vote is on the right. Zero can be a miss or an unused slot. Edit the annotations if necessary.
5. Click Fine-tune. Wait for the measured result. Retrying retains saved epochs. A new CNN can perform worse. Select another cycle or finish. Use the image journey to inspect the raw features and predictions for an ID from the completed rounds.
6. Download the ZIP for metrics, annotations and scores. Keep it private. Use Playground to compare your current model, M0 and M20. Higher confidence alone does not imply correctness.

In the local **Human vs CNN** game, the server samples five photos from the 2,000 CIFAR-10 selector validation images and computes predictions as you play. Neither game uses the official test set.

The original 20,000 candidates come from the CIFAR-10 training set. We hide their original labels when selecting images and teaching the CNN.

Resume Research restores the real E6 cycle-four state with 19,600 candidates and the saved votes. It asks for 100 labels. A cached ranking may be used for the identical initial state. Your model follows its own path from that point. The application also offers aggregate replay under Research.

Classes are airplane, automobile, bird, cat, deer, dog, frog, horse, ship and truck. Prefer the dominant object. If unsure, defer and revisit. There is no automatic correction of your choice.
