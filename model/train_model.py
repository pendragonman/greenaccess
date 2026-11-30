"""KarinKapo - Finance Track: financial access model.

Trains and compares models that predict whether a person has a formal
bank account (Financial Inclusion in Africa dataset, 23,524 respondents,
Kenya/Rwanda/Tanzania/Uganda, 2016-2018). Exports the logistic regression
model to JSON so the demo web app can run it in the browser.

Usage: python train_model.py <path/to/Train.csv> <output_dir>
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, f1_score, precision_score,
                             recall_score, roc_auc_score)
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

CAT = ["country", "location_type", "cellphone_access", "gender_of_respondent",
       "relationship_with_head", "marital_status", "education_level", "job_type"]
NUM = ["age_of_respondent", "household_size"]


def load(path):
    df = pd.read_csv(path)
    X = df[CAT + NUM].copy()
    y = (df["bank_account"] == "Yes").astype(int).to_numpy()
    return df, X, y


def make_lr():
    pre = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore"), CAT),
        ("num", StandardScaler(), NUM),
    ])
    return Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=2000, C=1.0))])


def make_gb():
    pre = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT),
        ("num", "passthrough", NUM),
    ])
    return Pipeline([("pre", pre), ("clf", HistGradientBoostingClassifier(
        max_iter=300, learning_rate=0.05, max_leaf_nodes=31, random_state=42))])


def metrics(y, p, thr=0.5):
    pred = (p >= thr).astype(int)
    return {"roc_auc": roc_auc_score(y, p), "accuracy": accuracy_score(y, pred),
            "precision": precision_score(y, pred, zero_division=0),
            "recall": recall_score(y, pred), "f1": f1_score(y, pred)}


def main(csv_path, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    df, X, y = load(csv_path)
    print(f"Rows: {len(df)}  | have account: {y.mean():.1%}")
    print(f"Baseline (always 'No') accuracy: {1 - y.mean():.3f}\n")

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    results = {}
    for name, factory in [("Logistic Regression", make_lr), ("Gradient Boosting", make_gb)]:
        p = cross_val_predict(factory(), X, y, cv=cv, method="predict_proba")[:, 1]
        results[name] = metrics(y, p)
        print(name, {k: round(v, 3) for k, v in results[name].items()})

    # Held-out test split for a single clean number to report
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    holdout = {}
    for name, factory in [("Logistic Regression", make_lr), ("Gradient Boosting", make_gb)]:
        m = factory().fit(Xtr, ytr)
        holdout[name] = metrics(yte, m.predict_proba(Xte)[:, 1])
    print("\nHold-out 20% test:")
    for k, v in holdout.items():
        print(" ", k, {a: round(b, 3) for a, b in v.items()})

    # Final LR on all data -> export for the browser app
    lr = make_lr().fit(X, y)
    pre, clf = lr.named_steps["pre"], lr.named_steps["clf"]
    ohe, sc = pre.named_transformers_["cat"], pre.named_transformers_["num"]
    coefs = clf.coef_[0]
    model = {"intercept": float(clf.intercept_[0]), "categorical": {}, "numeric": {}}
    i = 0
    for col, cats in zip(CAT, ohe.categories_):
        model["categorical"][col] = {str(c): float(coefs[i + j]) for j, c in enumerate(cats)}
        i += len(cats)
    for j, col in enumerate(NUM):
        model["numeric"][col] = {"mean": float(sc.mean_[j]), "scale": float(sc.scale_[j]),
                                 "coef": float(coefs[i + j])}

    # Sanity check: JSON model reproduces sklearn probabilities
    def js_like(row):
        z = model["intercept"]
        for c in CAT:
            z += model["categorical"][c].get(str(row[c]), 0.0)
        for c in NUM:
            n = model["numeric"][c]
            z += n["coef"] * (row[c] - n["mean"]) / n["scale"]
        return 1 / (1 + np.exp(-z))
    sample = X.sample(500, random_state=1)
    diff = np.abs(sample.apply(js_like, axis=1).to_numpy() - lr.predict_proba(sample)[:, 1]).max()
    print(f"\nExported model max difference vs sklearn: {diff:.2e}")

    # Insights: account ownership by group
    insights = {}
    for col in ["country", "location_type", "cellphone_access", "gender_of_respondent",
                "education_level", "job_type"]:
        insights[col] = (df.assign(y=y).groupby(col)["y"].mean().sort_values(ascending=False)
                         .round(4).to_dict())
    df["age_band"] = pd.cut(df["age_of_respondent"], [15, 24, 34, 44, 54, 64, 100],
                            labels=["16-24", "25-34", "35-44", "45-54", "55-64", "65+"])
    insights["age_band"] = df.assign(y=y).groupby("age_band", observed=True)["y"].mean().round(4).to_dict()

    # Strongest drivers (LR coefficients, odds ratios)
    drivers = []
    for col, d in model["categorical"].items():
        for cat, w in d.items():
            drivers.append({"feature": col, "value": cat, "coef": w})
    for col, d in model["numeric"].items():
        drivers.append({"feature": col, "value": "(per 1 SD)", "coef": d["coef"]})
    drivers.sort(key=lambda r: r["coef"], reverse=True)

    with open(out / "model.json", "w") as f:
        json.dump(model, f, indent=1)
    with open(out / "results.json", "w") as f:
        json.dump({"cv_5fold": results, "holdout": holdout, "rows": len(df),
                   "positive_rate": float(y.mean()), "insights": insights,
                   "top_positive": drivers[:10], "top_negative": drivers[-10:]}, f, indent=1)
    print("\nTop positive drivers:")
    for r in drivers[:8]:
        print(f"  {r['feature']}={r['value']}: {r['coef']:+.2f}")
    print("Top negative drivers:")
    for r in drivers[-8:]:
        print(f"  {r['feature']}={r['value']}: {r['coef']:+.2f}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
