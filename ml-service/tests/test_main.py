import math
from fastapi.testclient import TestClient
from app.main import app


def test_health_endpoint():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "healthy"
        assert body["model_loaded"] is True
        assert len(body["categories"]) == 12


def test_categories_endpoint():
    with TestClient(app) as client:
        res = client.get("/categories")
        assert res.status_code == 200
        assert "food" in res.json()["categories"]


def test_model_info_endpoint():
    with TestClient(app) as client:
        res = client.get("/model/info")
        assert res.status_code == 200
        body = res.json()
        assert "model_type" in body
        assert "training_samples" in body
        assert "test_samples" in body


def test_predict_success_returns_valid_probabilities():
    with TestClient(app) as client:
        res = client.post("/predict", json={"description": "lunch at swiggy rs 250"})
        assert res.status_code == 200
        body = res.json()
        assert body["category"] == "food"
        assert 0.0 <= body["confidence"] <= 1.0
        probs = body["all_probabilities"]
        assert len(probs) == 12
        assert math.isclose(sum(probs.values()), 1.0, rel_tol=1e-4, abs_tol=1e-4)


def test_predict_batch_success():
    with TestClient(app) as client:
        samples = [
            "uber ride to office",
            "netflix monthly subscription",
            "electricity bill bescom",
        ]
        res = client.post("/predict/batch", json={"descriptions": samples})
        assert res.status_code == 200
        preds = res.json()["predictions"]
        assert len(preds) == 3
        assert preds[0]["category"] == "transport"
        assert preds[1]["category"] == "entertainment"
        assert preds[2]["category"] == "utilities"
        for p in preds:
            assert 0.0 <= p["confidence"] <= 1.0
            assert math.isclose(sum(p["all_probabilities"].values()), 1.0, rel_tol=1e-4, abs_tol=1e-4)


def test_predict_rejects_empty_description():
    with TestClient(app) as client:
        res = client.post("/predict", json={"description": "   "})
        assert res.status_code == 422


def test_predict_batch_rejects_oversized_item():
    with TestClient(app) as client:
        res = client.post("/predict/batch", json={"descriptions": ["x" * 501]})
        assert res.status_code == 422
