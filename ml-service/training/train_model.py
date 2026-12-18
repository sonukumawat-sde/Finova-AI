#!/usr/bin/env python3
"""
Train Naive Bayes classifier for expense category prediction.
Uses TF-IDF vectorization + MultinomialNB for text classification.
"""

import pandas as pd
import numpy as np
import joblib
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report, confusion_matrix
import json

# Paths
DATA_PATH = Path("../datasets/training_data.csv")
MODEL_PATH = Path("../app/model.joblib")
VECTORIZER_PATH = Path("../app/vectorizer.joblib")
METADATA_PATH = Path("../app/metadata.json")

CATEGORIES = [
    "food", "groceries", "transport", "shopping", "entertainment",
    "health", "education", "rent", "bills", "utilities", "travel", "other"
]

def load_data():
    """Load and preprocess training data."""
    df = pd.read_csv(DATA_PATH)
    print(f"Loaded {len(df)} samples")
    print(f"Categories: {df['category'].nunique()}")

    # Clean text
    df['description'] = df['description'].str.lower().str.strip()

    # Remove duplicates
    df = df.drop_duplicates(subset=['description'])

    # Ensure all categories present
    for cat in CATEGORIES:
        if cat not in df['category'].values:
            print(f"Warning: Category '{cat}' not in training data")

    return df

def train_model(df):
    """Train the TF-IDF + Naive Bayes pipeline."""
    X = df['description']
    y = df['category']

    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Create pipeline
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            max_features=5000,
            ngram_range=(1, 2),
            stop_words='english',
            min_df=2,
            max_df=0.95
        )),
        ('clf', MultinomialNB(alpha=1.0))
    ])

    print("Training model...")
    pipeline.fit(X_train, y_train)

    # Evaluate
    print("\nEvaluating on test set...")
    y_pred = pipeline.predict(X_test)
    print(classification_report(y_test, y_pred, labels=CATEGORIES, zero_division=0))

    # Cross-validation
    print("\nCross-validation scores:")
    cv_scores = cross_val_score(pipeline, X, y, cv=5, scoring='f1_weighted')
    print(f"CV F1 (weighted): {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")

    # Per-class CV
    for cat in CATEGORIES:
        cv_cat = cross_val_score(pipeline, X, y == cat, cv=5, scoring='f1')
        print(f"  {cat}: {cv_cat.mean():.4f}")

    return pipeline, X_test, y_test

def save_model(pipeline, X_test, y_test):
    """Save model, vectorizer, and metadata."""
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)

    # Save full pipeline
    joblib.dump(pipeline, MODEL_PATH)
    print(f"\nModel saved to {MODEL_PATH}")

    # Save metadata
    metadata = {
        "model_type": "TF-IDF + MultinomialNB",
        "categories": CATEGORIES,
        "vectorizer_params": {
            "max_features": 5000,
            "ngram_range": [1, 2],
            "stop_words": "english",
            "min_df": 2,
            "max_df": 0.95
        },
        "classifier_params": {"alpha": 1.0},
        "training_samples": len(pipeline.named_steps['tfidf'].vocabulary_),
        "test_accuracy": float((pipeline.predict(X_test) == y_test).mean())
    }

    with open(METADATA_PATH, 'w') as f:
        json.dump(metadata, f, indent=2)
    print(f"Metadata saved to {METADATA_PATH}")

def main():
    print("=" * 50)
    print("Expense Category Classifier Training")
    print("=" * 50)

    # Load data
    df = load_data()

    # Train
    pipeline, X_test, y_test = train_model(df)

    # Save
    save_model(pipeline, X_test, y_test)

    # Quick test predictions
    print("\n" + "=" * 50)
    print("Sample Predictions:")
    print("=" * 50)
    test_samples = [
        "lunch at mcdonalds",
        "uber ride to airport",
        "netflix subscription",
        "rent payment",
        "groceries at whole foods",
        "doctor visit",
        "amazon order",
        "electricity bill",
        "flight to new york",
        "movie tickets"
    ]

    for sample in test_samples:
        pred = pipeline.predict([sample])[0]
        proba = pipeline.predict_proba([sample])[0]
        confidence = proba.max()
        print(f"  '{sample}' -> {pred} (confidence: {confidence:.2f})")

    print("\nTraining complete!")

if __name__ == "__main__":
    main()