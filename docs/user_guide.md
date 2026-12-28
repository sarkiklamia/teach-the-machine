# Teach the Machine | User guide

1. Open Live laboratory and select Quick Start. The first card uses 100 original candidates, three queries per round and one training epoch. The full research protocol used 20,000, 100 and five. The metrics on this page always use the same separate 500 internal images.
2. Review the validation summary and click Rank. You can leave the tab open or return to a saved session on this browser. Do not share the browser profile or session key.
3. Assign one of ten classes to every query. Skip defers a decision. Select the labeled thumbnail to revise it. Click Confirm only when all have labels.
4. Inspect the proposed training counts and votes. Each image must keep the same predicted class for its votes to accumulate. The newest vote is on the right. Zero can be a miss or an unused slot. Edit the annotations if necessary.
5. Click Fine-tune. Wait for the measured result. Retrying retains saved epochs. A new CNN can perform worse. Select another cycle or finish. Use the image journey to inspect the raw features and predictions for an ID from the completed rounds.
6. Download the ZIP for metrics, annotations and scores. Keep it private. Use Playground to compare your current model, M0 and M20. Higher confidence alone does not imply correctness.

Custom CSV uses image_id then pixel_0 through pixel_3071 as integer RGB planes ordered by row. Use img_001 style identifiers. Numeric IDs below 50,000 are reserved for matching CIFAR training rows. The sample CSV can be downloaded from Custom. PNG or JPEG ZIPs must contain 32 × 32 RGB images and short alphanumeric base names. Use only non-sensitive images you have permission to process.

Resume research restores the real E6 cycle-four state. It asks for 100 labels. A cached ranking may be used for the identical initial state. No previous votes transfer to new uploads. Your model follows its own path from that point. The application also offers aggregate replay under Research.

Classes are airplane, automobile, bird, cat, deer, dog, frog, horse, ship and truck. Prefer the dominant object. If unsure, defer and revisit. There is no automatic correction of your choice.
