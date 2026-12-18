#!/usr/bin/env python3
"""
FastAPI service for expense category prediction.
Loads trained model and exposes /predict endpoint.
"""

import os
import json
import joblib
import numpy as np
from pathlib import Path
from contextlib import asynccontextmanager
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

# Global model storage
model = None
vectorizer = None
metadata = None
CATEGORIES = [
    "food", "groceries", "transport", "shopping", "entertainment",
    "health", "education", "rent", "bills", "utilities", "travel", "other"
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model on startup."""
    global model, vectorizer, metadata

    model_path = Path(__file__).parent / "model.joblib"
    vectorizer_path = Path(__file__).parent / "vectorizer.joblib"
    metadata_path = Path(__file__).parent / "metadata.json"

    if model_path.exists():
        model = joblib.load(model_path)
        print(f"Model loaded from {model_path}")
    else:
        print(f"Warning: Model not found at {model_path}")

    if vectorizer_path.exists():
        vectorizer = joblib.load(vectorizer_path)
        print(f"Vectorizer loaded from {vectorizer_path}")
    else:
        print(f"Warning: Vectorizer not found at {vectorizer_path}")

    if metadata_path.exists():
        with open(metadata_path, 'r') as f:
            metadata = json.load(f)
        print(f"Metadata loaded from {metadata_path}")

    yield

    # Cleanup
    model = None
    vectorizer = None
    metadata = None


app = FastAPI(
    title="Finova AI - Expense Category Classifier",
    description="ML service for predicting expense categories from natural language descriptions",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictionRequest(BaseModel):
    """Request model for single prediction."""
    description: str = Field(..., min_length=1, max_length=500, description="Expense description text")

    @field_validator('description')
    @classmethod
    def validate_description(cls, v):
        if not v or not v.strip():
            raise ValueError("Description cannot be empty")
        return v.strip().lower()


class BatchPredictionRequest(BaseModel):
    """Request model for batch predictions."""
    descriptions: List[str] = Field(..., min_length=1, max_length=100, description="List of expense descriptions")

    @field_validator('descriptions')
    @classmethod
    def validate_descriptions(cls, v):
        if not v:
            raise ValueError("At least one description required")
        cleaned = [d.strip().lower() for d in v if d.strip()]
        if not cleaned:
            raise ValueError("All descriptions are empty")
        return cleaned


class PredictionResponse(BaseModel):
    """Response model for single prediction."""
    category: str = Field(..., description="Predicted category")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Prediction confidence (0-1)")
    all_probabilities: dict = Field(..., description="Probabilities for all categories")


class BatchPredictionResponse(BaseModel):
    """Response model for batch predictions."""
    predictions: List[PredictionResponse]


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    model_loaded: bool
    categories: List[str]
    metadata: Optional[dict] = None


def predict_category(description: str) -> PredictionResponse:
    """Predict category for a single description."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    # Predict using pipeline (model is the full pipeline)
    pred = model.predict([description])[0]
    proba = model.predict_proba([description])[0]

    # Get all probabilities
    classes = model.classes_
    prob_dict = {cat: float(proba[np.where(classes == cat)[0][0]]) for cat in CATEGORIES if cat in classes}

    # Fill missing with 0
    for cat in CATEGORIES:
        if cat not in prob_dict:
            prob_dict[cat] = 0.0

    confidence = float(proba.max())

    return PredictionResponse(
        category=pred,
        confidence=confidence,
        all_probabilities=prob_dict
    )


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    return HealthResponse(
        status="healthy" if model is not None else "degraded",
        model_loaded=model is not None,
        categories=CATEGORIES,
        metadata=metadata
    )


@app.post("/predict", response_model=PredictionResponse)
async def predict(request: PredictionRequest):
    """
    Predict expense category from description.

    Returns the predicted category with confidence score and all category probabilities.
    """
    return predict_category(request.description)


@app.post("/predict/batch", response_model=BatchPredictionResponse)
async def predict_batch(request: BatchPredictionRequest):
    """
    Predict categories for multiple descriptions at once.

    More efficient than multiple single predictions.
    """
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")

    # Predict all using pipeline directly on raw descriptions
    preds = model.predict(request.descriptions)
    probas = model.predict_proba(request.descriptions)
    classes = model.classes_

    results = []
    for i, (pred, proba) in enumerate(zip(preds, probas)):
        prob_dict = {cat: float(proba[np.where(classes == cat)[0][0]]) for cat in CATEGORIES if cat in classes}
        for cat in CATEGORIES:
            if cat not in prob_dict:
                prob_dict[cat] = 0.0

        confidence = float(proba.max())
        results.append(PredictionResponse(
            category=pred,
            confidence=confidence,
            all_probabilities=prob_dict
        ))

    return BatchPredictionResponse(predictions=results)


@app.get("/categories")
async def get_categories():
    """Get list of supported categories."""
    return {"categories": CATEGORIES}


@app.get("/model/info")
async def model_info():
    """Get model information."""
    if metadata is None:
        raise HTTPException(status_code=503, detail="Model metadata not loaded")
    return metadata


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)