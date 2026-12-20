#!/usr/bin/env python3
"""
FastAPI service for expense category prediction.
Loads trained scikit-learn Pipeline and exposes /health, /predict, /predict/batch, /categories, /model/info.
"""

import json
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List, Optional

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

model = None
metadata = None

CATEGORIES = [
    "food", "groceries", "transport", "shopping", "entertainment",
    "health", "education", "rent", "bills", "utilities", "travel", "other",
]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global model, metadata

    app_dir = Path(__file__).resolve().parent
    model_path = app_dir / "model.joblib"
    metadata_path = app_dir / "metadata.json"

    if model_path.exists():
        try:
            model = joblib.load(model_path)
            print(f"Model loaded from {model_path}")
        except Exception as exc:
            print(f"Failed to load model from {model_path}: {exc}")
            model = None
    else:
        print(f"Warning: Model not found at {model_path}")

    if metadata_path.exists():
        try:
            with open(metadata_path, "r", encoding="utf-8") as f:
                metadata = json.load(f)
            print(f"Metadata loaded from {metadata_path}")
        except Exception as exc:
            print(f"Failed to load metadata from {metadata_path}: {exc}")
            metadata = None

    yield

    model = None
    metadata = None


app = FastAPI(
    title="Finova AI - Expense Category Classifier",
    description="ML service for predicting expense categories from natural language descriptions",
    version="1.1.0",
    lifespan=lifespan,
)

# Restrict CORS origins via environment variable (never combine "*" with credentials=True)
raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5000,http://localhost:5173")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip() and o.strip() != "*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=bool(allowed_origins),
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


class PredictionRequest(BaseModel):
    description: str = Field(..., min_length=1, max_length=500, description="Expense description text")

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not cleaned:
            raise ValueError("Description cannot be empty")
        return cleaned


class BatchPredictionRequest(BaseModel):
    descriptions: List[str] = Field(..., min_length=1, max_length=100, description="List of descriptions")

    @field_validator("descriptions")
    @classmethod
    def validate_descriptions(cls, v: List[str]) -> List[str]:
        cleaned = []
        for item in v:
            text = (item or "").strip().lower()
            if not text:
                raise ValueError("Descriptions cannot contain empty entries")
            if len(text) > 500:
                raise ValueError("Each description must be 500 characters or fewer")
            cleaned.append(text)
        return cleaned


class PredictionResponse(BaseModel):
    category: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    all_probabilities: dict


class BatchPredictionResponse(BaseModel):
    predictions: List[PredictionResponse]


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    categories: List[str]
    metadata: Optional[dict] = None


def _build_prob_dict(proba: np.ndarray, classes: np.ndarray) -> dict:
    prob_dict = {cat: 0.0 for cat in CATEGORIES}
    for cat, p in zip(classes, proba):
        if cat in prob_dict:
            prob_dict[cat] = float(p)
    return prob_dict


@app.get("/health", response_model=HealthResponse)
def health_check():
    return HealthResponse(
        status="healthy" if model is not None else "degraded",
        model_loaded=model is not None,
        categories=CATEGORIES,
        metadata=metadata,
    )


@app.post("/predict", response_model=PredictionResponse)
def predict(request: PredictionRequest):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    try:
        pred = model.predict([request.description])[0]
        proba = model.predict_proba([request.description])[0]
        return PredictionResponse(
            category=str(pred),
            confidence=float(np.max(proba)),
            all_probabilities=_build_prob_dict(proba, model.classes_),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Prediction failed") from exc


@app.post("/predict/batch", response_model=BatchPredictionResponse)
def predict_batch(request: BatchPredictionRequest):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    try:
        preds = model.predict(request.descriptions)
        probas = model.predict_proba(request.descriptions)
        results = [
            PredictionResponse(
                category=str(pred),
                confidence=float(np.max(proba)),
                all_probabilities=_build_prob_dict(proba, model.classes_),
            )
            for pred, proba in zip(preds, probas)
        ]
        return BatchPredictionResponse(predictions=results)
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Batch prediction failed") from exc


@app.get("/categories")
def get_categories():
    return {"categories": CATEGORIES}


@app.get("/model/info")
def model_info():
    if metadata is None:
        raise HTTPException(status_code=503, detail="Model metadata not loaded")
    return metadata


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
