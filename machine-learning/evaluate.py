"""Offline comparison and style demo. Run from machine-learning/."""
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from sklearn.metrics import roc_auc_score, brier_score_loss
from xgboost import XGBClassifier

import train_model
import run_feed


def evaluate():
    train, test, labels, truth = train_model.load_and_prepare_data(train_model.DATA_PATH)
    print(f"Simulated rows: {len(train)} train, {len(test)} test")
    model = XGBClassifier(n_estimators=100, max_depth=5, learning_rate=0.1,
                          random_state=42, n_jobs=1)
    model.fit(train, labels)
    # A simple comparator learns three interaction rates from training rows.
    def groups(frame):
        return np.where(frame.tier_diff <= 0, 0, 1 + frame.has_premium_unlock)

    rates = labels.groupby(groups(train)).mean()
    for name, scores in [
        ("Constant", np.full(len(test), labels.mean())),
        ("Tier rule", rates.loc[groups(test)].to_numpy()),
        ("XGBoost", model.predict_proba(test)[:, 1]),
    ]:
        print(f"{name}: ROC AUC {roc_auc_score(truth, scores):.3f}, "
              f"Brier {brier_score_loss(truth, scores):.3f}")

    # Keep the checked-in model intact. Only the style tag varies.
    items = [dict(item_id=i, item_brand="gap", item_price=20.0, distance_km=2.0,
                  is_mock=False, item_style=tag)
             for i, tag in enumerate(["minimalist", "streetwear"])]
    original = run_feed.MODEL_PATH
    with TemporaryDirectory() as folder:
        try:
            run_feed.MODEL_PATH = str(Path(folder) / "demo.json")
            model.save_model(run_feed.MODEL_PATH)
            for pref in ["minimalist", "streetwear"]:
                result = run_feed.score_items(user_brands=["gap"], has_premium=False,
                                              items=items, uploaded_brands=[], user_styles=[pref])
                ranking = [(items[row["item_id"]]["item_style"], row["match_pct"])
                           for row in result]
                print(pref, ranking)
                if ranking[0][0] != pref or ranking[0][1] <= ranking[1][1]:
                    raise AssertionError("Expected matching style to rank first")
        finally:
            run_feed.MODEL_PATH = original


if __name__ == "__main__":
    evaluate()
