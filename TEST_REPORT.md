# Local validation

The initial checkpoint reproduced 57.2111% validation accuracy on 9,000 images. Stored Wider predictions matched on 2,000 validation vectors. The final CNN state hash began affb115d66963f44 and its state had 1,357 promotions. B1 loaded strictly with its 16 feature names. Direct numerical parity to all original B1 feature rows is unverified.

proof.py used reference labels as explicit automated fixtures. M0, M1 and M2 on the 500-image internal panel measured 58.6%, 60.2% and 56.8%. CNN hashes changed and both selector hashes remained unchanged. resume.py reloaded M4 with 1,400 verified, 19,600 unqueried and four prior votes on some candidates. 512 confirmed after scoring. The oracle fixture reached 62.2% after five epochs against a starting 60.4%. These are fresh fixture results, not historical metrics or human annotation results.

The API suite covers a pixel-exact CSV round trip, ZIP conflict exclusions, invalid inputs, temporal vote expiry and class resets, separate sessions, duplicate job rejection, real inference, label validation, training, evaluation, export and session model comparison. Browser checks cover navigation, recorded means, live baseline, ranking, hidden predictions during labeling and session recovery. Browser annotations were left for a real participant.

Still unverified: full historical feature parity, sustained concurrent load, deployed training, proxy limits, cross-platform Docker build and full manual multi-cycle acceptance on a public host.

Final local run: 5 passed in 51.14 seconds, one Starlette test-client deprecation warning. Also verified rejection of ZIP traversal, external pixel routing, a genuine M4 promotion batch and a forced evaluation failure. The retry restored the completed optimizer epoch and evaluated without another training epoch. Public GitHub Pages replay was checked in a browser. Seed 42 returned E6, 3,000 verified, 1,357 confirmed, 61.72% validation at cycle 20. This is separate from 61.30% official accuracy.
