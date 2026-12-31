# How MOSS ranks clothing

Two Gap listings cost the same and are equally close. One is tagged minimalist and the other streetwear. What changes when a member changes their style preference?

| Selected style | Minimalist listing | Streetwear listing |
|---|---:|---:|
| Minimalist | **95** | 82 |
| Streetwear | 82 | **95** |

These are match scores out of 100 from the offline demo. The change comes from a **style rule** applied after the classifier. A 95 does not mean a 95% chance of a swap.

## From listing to feed

1. [Training](train_model.py) uses brand tiers, their difference, a simulated premium flag, distance and price to predict the binary interaction label.
2. [Scoring](run_feed.py) combines XGBoost predictions with style overlap. The scorer also computes trade eligibility separately.
3. [Flask](app.py) exposes `POST /api/score-items`. The [React hook](../frontend/src/hooks/useMossScores.js) sends preferences and listings. [MemberApp](../frontend/src/MemberApp.jsx) passes match scores to the [feed](../frontend/src/guest.mjs). With a city selected, the curated member view prioritizes distance bands before match score within each band.

## Does the model beat a simple rule?

One fixed split of [1,000 simulated interactions](user_interactions.csv) used 800 rows for training and 200 for testing (seed 42). These metrics evaluate the base classifier before style adjustments.

| Method | ROC AUC ↑ | Brier loss ↓ |
|---|---:|---:|
| Constant training interaction rate | 0.500 | 0.249 |
| Three tier groups | **0.771** | **0.160** |
| XGBoost | 0.767 | 0.184 |

ROC AUC measures how well scores separate positive and negative examples. Brier loss measures the mean squared error of predicted probabilities.

The simple rule had a slight ranking advantage and lower probability error on this split. The [simulator](generate_data.py) assigns interaction probabilities using just three groups — same or lower tier, higher tier with unlock, and higher tier without unlock. The rule estimates each group's rate from training data. Price and distance add no independent signal by design.

This test shows how the pipeline behaves on synthetic data. To evaluate real recommendations, compare the first five results against a proximity-only baseline using later, consented impression and request data. Track completed swaps separately from clicks.

## Reproduce locally

From the repository root, in a clean Python 3.12 environment on Linux:

```bash
cd machine-learning
python -m pip install xgboost-cpu==3.5.0 scikit-learn==1.8.0 pandas==2.2.3 numpy==2.3.5
python evaluate.py
```

[The evaluation script](evaluate.py) retrains in a temporary directory using the training script's feature preparation and classifier settings. It checks that switching the preference reverses the ranking. No account, API keys or database required. Keep the committed CSV unchanged for this comparison. Regenerating it changes the sample.
