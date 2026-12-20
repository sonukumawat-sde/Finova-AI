#!/usr/bin/env python3
"""
Forensic evaluation script for the Finova AI expense category classifier.

Checks:
1. Template-level overlap between train and test under standard random stratified split.
2. Leakage-free GroupShuffleSplit grouped by base description core (strips prefix/suffix/amount).
3. Out-of-distribution evaluation of saved app/model.joblib on independent_eval.csv
   (hand-written English, Hinglish, and Hindi Devanagari samples with zero shared templates).

Writes honest results to ml-service/app/eval_report.json.
"""

import json
import re
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import GroupShuffleSplit, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

SCRIPT_DIR = Path(__file__).resolve().parent
DATA_PATH = SCRIPT_DIR.parent / "datasets" / "training_data.csv"
INDEPENDENT_EVAL_PATH = SCRIPT_DIR.parent / "datasets" / "independent_eval.csv"
APP_DIR = SCRIPT_DIR.parent / "app"
MODEL_PATH = APP_DIR / "model.joblib"
REPORT_PATH = APP_DIR / "eval_report.json"

CATEGORIES = [
    "food", "groceries", "transport", "shopping", "entertainment",
    "health", "education", "rent", "bills", "utilities", "travel", "other",
]


def strip_template_affixes(text: str) -> str:
    """Strip generator prefixes/suffixes/currency amounts to expose base template phrase."""
    t = str(text).lower().strip()
    t = re.sub(r"\s+(rs|inr|₹)\s*\d+$", "", t)
    t = re.sub(r"^(paid for|spent on)\s+", "", t)
    t = re.sub(r"\s+(today|yesterday|aaj|kal|last week)$", "", t)
    return t.strip()


def build_pipeline() -> Pipeline:
    return Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                max_features=5000,
                ngram_range=(1, 2),
                stop_words="english",
                min_df=2,
                max_df=0.95,
            ),
        ),
        ("clf", MultinomialNB(alpha=0.5)),
    ])


def main():
    df = pd.read_csv(DATA_PATH).dropna(subset=["description", "category"])
    df["description"] = df["description"].astype(str).str.lower().str.strip()
    df["category"] = df["category"].astype(str).str.lower().str.strip()
    df = df.drop_duplicates(subset=["description"]).reset_index(drop=True)
    df["base_core"] = df["description"].apply(strip_template_affixes)

    # 1. Measure template-level leakage in standard random stratified split
    X_train_r, X_test_r, y_train_r, y_test_r = train_test_split(
        df["description"], df["category"], test_size=0.2, random_state=42, stratify=df["category"]
    )
    train_cores = set(X_train_r.apply(strip_template_affixes))
    test_cores = X_test_r.apply(strip_template_affixes)
    leaked_rows = int(test_cores.isin(train_cores).sum())
    leakage_pct = round((leaked_rows / len(X_test_r)) * 100, 2)

    rand_pipe = build_pipeline()
    rand_pipe.fit(X_train_r, y_train_r)
    rand_pred = rand_pipe.predict(X_test_r)
    rand_acc = float(accuracy_score(y_test_r, rand_pred))
    rand_f1 = float(f1_score(y_test_r, rand_pred, average="macro", zero_division=0))

    # 2. GroupShuffleSplit by base_core (zero shared base templates between train & test)
    gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    train_idx, test_idx = next(gss.split(df["description"], df["category"], groups=df["base_core"]))
    grp_pipe = build_pipeline()
    grp_pipe.fit(df.iloc[train_idx]["description"], df.iloc[train_idx]["category"])
    grp_pred = grp_pipe.predict(df.iloc[test_idx]["description"])
    grp_acc = float(accuracy_score(df.iloc[test_idx]["category"], grp_pred))
    grp_f1 = float(f1_score(df.iloc[test_idx]["category"], grp_pred, average="macro", zero_division=0))

    # 3. Evaluate persisted app/model.joblib on independent OOD English/Hinglish/Hindi set
    ood_df = pd.read_csv(INDEPENDENT_EVAL_PATH).dropna(subset=["description", "category", "language"])
    ood_df["description"] = ood_df["description"].astype(str).str.lower().str.strip()
    ood_df["category"] = ood_df["category"].astype(str).str.lower().str.strip()
    ood_df["language"] = ood_df["language"].astype(str).str.lower().str.strip()

    model = joblib.load(MODEL_PATH)
    ood_pred = model.predict(ood_df["description"])
    ood_acc = float(accuracy_score(ood_df["category"], ood_pred))
    ood_macro_f1 = float(f1_score(ood_df["category"], ood_pred, average="macro", zero_division=0))
    ood_weighted_f1 = float(f1_score(ood_df["category"], ood_pred, average="weighted", zero_division=0))

    by_language = {}
    for lang, sub in ood_df.assign(pred=ood_pred).groupby("language"):
        by_language[str(lang)] = {
            "samples": int(len(sub)),
            "accuracy": round(float(accuracy_score(sub["category"], sub["pred"])), 4),
            "macro_f1": round(float(f1_score(sub["category"], sub["pred"], average="macro", zero_division=0)), 4),
        }

    misclassified = [
        {"description": row.description, "actual": row.category, "predicted": str(pred), "language": row.language}
        for row, pred in zip(ood_df.itertuples(), ood_pred)
        if str(pred) != row.category
    ]

    report = {
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
        "synthetic_dataset": {
            "total_unique_rows": int(len(df)),
            "unique_base_cores": int(df["base_core"].nunique()),
            "random_split_test_rows": int(len(X_test_r)),
            "random_split_leaked_base_core_rows": leaked_rows,
            "random_split_base_core_leakage_pct": leakage_pct,
            "random_split_accuracy": round(rand_acc, 4),
            "random_split_macro_f1": round(rand_f1, 4),
        },
        "grouped_no_template_leak_split": {
            "train_rows": int(len(train_idx)),
            "test_rows": int(len(test_idx)),
            "accuracy": round(grp_acc, 4),
            "macro_f1": round(grp_f1, 4),
        },
        "independent_ood_eval": {
            "total_samples": int(len(ood_df)),
            "accuracy": round(ood_acc, 4),
            "macro_f1": round(ood_macro_f1, 4),
            "weighted_f1": round(ood_weighted_f1, 4),
            "by_language": by_language,
            "misclassified_count": int(len(misclassified)),
            "misclassified_examples": misclassified[:20],
        },
    }

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    print("=== Template-Leakage Audit ===")
    print(f"Unique rows: {len(df)} | Unique base cores: {df['base_core'].nunique()}")
    print(f"Random split base-core overlap: {leaked_rows}/{len(X_test_r)} ({leakage_pct}%)")
    print(f"Random split  -> accuracy={rand_acc:.4f}, macro_f1={rand_f1:.4f}")
    print(f"Grouped split -> accuracy={grp_acc:.4f}, macro_f1={grp_f1:.4f}")
    print("\n=== Independent OOD Eval (English / Hinglish / Hindi) ===")
    print(f"Overall OOD   -> accuracy={ood_acc:.4f}, macro_f1={ood_macro_f1:.4f}, weighted_f1={ood_weighted_f1:.4f}")
    for lang, stats in by_language.items():
        print(f"  {lang:10s} -> n={stats['samples']}, accuracy={stats['accuracy']:.4f}, macro_f1={stats['macro_f1']:.4f}")
    print(f"Misclassified: {len(misclassified)}/{len(ood_df)}")
    print("\nPer-class OOD report:")
    print(classification_report(ood_df["category"], ood_pred, labels=CATEGORIES, zero_division=0))
    print(f"Saved report -> {REPORT_PATH}")


if __name__ == "__main__":
    main()
