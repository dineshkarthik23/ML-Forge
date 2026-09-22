import pandas as pd
import math

from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from xgboost import XGBClassifier

def validate_classification_target(
    df: pd.DataFrame,
    target_column: str,
) -> None:
    """Validate the target column before classification training."""

    if not target_column:
        raise ValueError(
            "Target column must be provided"
        )

    if target_column not in df.columns:
        raise ValueError(
            f"Target column '{target_column}' does not exist in the dataset"
        )

    target = df[target_column]

    if target.isna().all():
        raise ValueError(
            f"Target column '{target_column}' contains only missing values"
        )

    missing_count = int(target.isna().sum())

    if missing_count > 0:
        raise ValueError(
            f"Target column '{target_column}' contains "
            f"{missing_count} missing values"
        )

    unique_count = int(target.nunique(dropna=True))

    if unique_count < 2:
        raise ValueError(
            "Target must contain at least two classes"
        )

    if unique_count > 20:
        raise ValueError(
            "Classification target cannot contain more than 20 classes"
        )

def make_json_safe(value):
    if isinstance(value, float):
        if not math.isfinite(value):
            return None
        return value

    if isinstance(value, dict):
        return {
            key: make_json_safe(item)
            for key, item in value.items()
        }

    if isinstance(value, (list, tuple)):
        return [
            make_json_safe(item)
            for item in value
        ]

    return value

def train_classification_models(
    X: pd.DataFrame,
    y: pd.Series,
) -> dict:

    if len(X) < 10:
        raise ValueError(
            "Dataset must contain at least 10 rows "
            "for the default 80/20 stratified split"
        )

    if not pd.api.types.is_numeric_dtype(y):
        y = pd.Series(
            pd.factorize(y)[0],
            index=y.index,
        )

    if y.nunique() < 2:
        raise ValueError(
            "Target must contain at least two classes"
        )
    class_counts = y.value_counts()

    if class_counts.min() < 2:
        raise ValueError(
            "Each target class must contain at least 2 samples"
        )

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    models = {
        "logistic_regression": LogisticRegression(
            max_iter=1000,
            random_state=42,
        ),
        "random_forest": RandomForestClassifier(
            n_estimators=100,
            random_state=42,
        ),
        "xgboost": XGBClassifier(
            n_estimators=100,
            max_depth=4,
            learning_rate=0.1,
            subsample=0.8,
            colsample_bytree=0.8,
            eval_metric="logloss",
            random_state=42,
        ),
    }

    results = {}

    for model_name, model in models.items():

        model.fit(X_train, y_train)

        predictions = model.predict(X_test)

        metrics = {
            "accuracy": float(
                accuracy_score(y_test, predictions)
            ),
            "precision": float(
                precision_score(
                    y_test,
                    predictions,
                    average="weighted",
                    zero_division=0,
                )
            ),
            "recall": float(
                recall_score(
                    y_test,
                    predictions,
                    average="weighted",
                    zero_division=0,
                )
            ),
            "f1": float(
                f1_score(
                    y_test,
                    predictions,
                    average="weighted",
                    zero_division=0,
                )
            ),
        }

        try:
            probabilities = model.predict_proba(
                X_test
            )

            if len(model.classes_) == 2:
                metrics["roc_auc"] = float(
                    roc_auc_score(
                        y_test,
                        probabilities[:, 1],
                    )
                )
            else:
                metrics["roc_auc"] = float(
                    roc_auc_score(
                        y_test,
                        probabilities,
                        multi_class="ovr",
                    )
                )

        except Exception:
            metrics["roc_auc"] = None

        results[model_name] = {
            "metrics": make_json_safe(metrics),
            "testSamples": int(len(y_test)),
            "hyperparameters": make_json_safe(model.get_params()),
        }

    return {
        "problemType": "classification",
        "trainSamples": int(len(X_train)),
        "testSamples": int(len(X_test)),
        "featureCount": int(X.shape[1]),
        "models": results,
    }