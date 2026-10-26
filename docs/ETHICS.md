# Ethics & Limitations

CrimeIntel is a **decision-support system**, not an autonomous
enforcement tool. This document should be cited directly in the project
report's Ethics & Limitations section (required by the assignment spec).

## What predictions are, and are not

- Predictions estimate **area/time risk** from historical incident
  patterns — never an individual's likelihood of committing a crime.
- Every prediction returned by the API includes an explicit disclaimer
  and is intended to inform, not replace, human decision-making.
- The system does not autonomously dispatch officers or take any
  enforcement action; it only surfaces recommendations (e.g. "consider
  increased patrol presence") for humans to act on.

## Known limitations & sources of bias

- **Historical bias**: reported crime data reflects historical policing
  and reporting patterns, which can themselves be biased (e.g. areas
  with heavier historical patrol presence may show inflated incident
  counts unrelated to true crime rates). A model trained on this data
  can reproduce or amplify that bias.
- **Under-reporting**: crimes citizens are reluctant to report (even
  anonymously) will be under-represented, skewing category and
  area distributions.
- **Class imbalance**: at the grid-cell/time-window level, most cells
  most of the time have no incident. The training pipeline addresses
  this with balanced sampling and optional SMOTE (train-split only),
  but residual imbalance effects should be discussed in the report.
- **Generalization across cities**: a model trained on one city's/one
  synthetic distribution's patterns will not necessarily transfer to
  another city without retraining — this should be tested explicitly
  if extending the project to real multi-city data.
- **Synthetic data caveat**: if a real public dataset was not available
  and `generate_synthetic_dataset.py` was used, all reported metrics
  describe model behavior on synthetic data only, and should not be
  characterized as real-world crime-prediction accuracy.

## Recommended report framing

State plainly in the final report and viva that the model is a
statistical decision-support aid whose outputs require human review by
trained law-enforcement personnel, and that resource-allocation
suggestions are advisory only.
