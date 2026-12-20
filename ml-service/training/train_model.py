#!/usr/bin/env python3
"""
Train TF-IDF + MultinomialNB expense category classifier.
Uses paths relative to this file, removes conflicting duplicate descriptions,
keeps CV strictly on the training split (no test-set leakage), and saves full metrics.
"""

import json
from datetime import datetime, timezone
from pathlib import Path
import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

SCRIPT_DIR = Path(__file__).resolve().parent
DATA_PATH = SCRIPT_DIR.parent / "datasets" / "training_data.csv"
APP_DIR = SCRIPT_DIR.parent / "app"
MODEL_PATH = APP_DIR / "model.joblib"
METADATA_PATH = APP_DIR / "metadata.json"

CATEGORIES = [
    "food", "groceries", "transport", "shopping", "entertainment",
    "health", "education", "rent", "bills", "utilities", "travel", "other",
]


def load_data() -> pd.DataFrame:
    df = pd.read_csv(DATA_PATH).dropna(subset=["description", "category"])
    raw_count = len(df)
    df["description"] = df["description"].astype(str).str.lower().str.strip()
    df["category"] = df["category"].astype(str).str.lower().str.strip()
    df = df[df["description"].str.len() > 0]
    df = df[df["category"].isin(CATEGORIES)]

    # Drop descriptions that carry conflicting labels across categories
    label_counts = df.groupby("description")["category"].nunique()
    conflicting = set(label_counts[label_counts > 1].index)
    if conflicting:
        df = df[~df["description"].isin(conflicting)]

    df = df.drop_duplicates(subset=["description"]).reset_index(drop=True)
    print(f"Loaded {raw_count} rows -> {len(df)} clean unique rows (dropped {len(conflicting)} conflicting)")
    return df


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
    df = load_data()
    X = df["description"]
    y = df["category"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Run CV strictly on the training split (zero X_test leakage)
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(build_pipeline(), X_train, y_train, cv=cv, scoring="f1_weighted")
    print(f"Train 5-fold CV F1 (weighted): {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")

    pipeline = build_pipeline()
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    report_dict = classification_report(
        y_test, y_pred, labels=CATEGORIES, output_dict=True, zero_division=0
    )
    print("\nHeld-out Test Report:")
    print(classification_report(y_test, y_pred, labels=CATEGORIES, zero_division=0))

    cm = confusion_matrix(y_test, y_pred, labels=CATEGORIES)
    test_accuracy = float((y_pred == y_test).mean())
    macro_f1 = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    weighted_f1 = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))

    APP_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)

    metadata = {
        "model_type": "TF-IDF + MultinomialNB",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "categories": CATEGORIES,
        "dataset_total_unique": int(len(df)),
        "training_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "vocab_size": int(len(pipeline.named_steps["tfidf"].vocabulary_)),
        "vectorizer_params": {
            "max_features": 5000,
            "ngram_range": [1, 2],
            "stop_words": "english",
            "min_df": 2,
            "max_df": 0.95,
        },
        "classifier_params": {"alpha": 0.5},
        "test_accuracy": test_accuracy,
        "macro_f1": macro_f1,
        "weighted_f1": weighted_f1,
        "cv_f1_weighted_mean": float(cv_scores.mean()),
        "cv_f1_weighted_std": float(cv_scores.std()),
        "per_class_f1": {
            cat: float(report_dict.get(cat, {}).get("f1-score", 0.0)) for cat in CATEGORIES
        },
        "confusion_matrix": cm.tolist(),
    }

    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"\nSaved model -> {MODEL_PATH}")
    print(f"Saved metadata -> {METADATA_PATH}")
    print(f"Held-out accuracy={test_accuracy:.4f} macro_f1={macro_f1:.4f} weighted_f1={weighted_f1:.4f}")


if __name__ == "__main__":
    main()
