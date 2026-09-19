import pandas as pd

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


def train_classification_models(
    X: pd.DataFrame,
    y: pd.Series,
) -> dict:

    if len(X) < 4:
        raise ValueError(
            "Dataset must contain at least 4 rows"
        )

    # Convert target to numeric labels when possible
    if not pd.api.types.is_numeric_dtype(y):
        y = pd.Series(
            pd.factorize(y)[0],
            index=y.index,
        )

    # Make sure we have at least two classes
    if y.nunique() < 2:
        raise ValueError(
            "Target must contain at least two classes"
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
            "metrics": metrics,
            "testSamples": int(len(y_test)),
        }

    return {
        "problemType": "classification",
        "trainSamples": int(len(X_train)),
        "testSamples": int(len(X_test)),
        "featureCount": int(X.shape[1]),
        "models": results,
    }