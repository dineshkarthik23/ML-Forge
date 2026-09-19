import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import (
    OneHotEncoder,
    StandardScaler,
)


def preprocess_dataframe(
    df: pd.DataFrame,
    target_column: str,
) -> dict:
    if target_column not in df.columns:
        raise ValueError(
            f"Target column '{target_column}' not found"
        )

    if df.empty:
        raise ValueError("Dataset contains no rows")

    # Separate target from features
    X = df.drop(columns=[target_column])
    y = df[target_column]

    numeric_columns = X.select_dtypes(
        include="number"
    ).columns.tolist()

    categorical_columns = X.select_dtypes(
        include=[
            "object",
            "string",
            "category",
            "bool",
        ]
    ).columns.tolist()

    numeric_pipeline = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(strategy="median"),
            ),
            (
                "scaler",
                StandardScaler(),
            ),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(strategy="most_frequent"),
            ),
            (
                "encoder",
                OneHotEncoder(
                    handle_unknown="ignore",
                    sparse_output=False,
                ),
            ),
        ]
    )

    transformers = []

    if numeric_columns:
        transformers.append(
            (
                "numeric",
                numeric_pipeline,
                numeric_columns,
            )
        )

    if categorical_columns:
        transformers.append(
            (
                "categorical",
                categorical_pipeline,
                categorical_columns,
            )
        )

    if not transformers:
        raise ValueError(
            "Dataset contains no usable feature columns"
        )

    preprocessor = ColumnTransformer(
        transformers=transformers,
        remainder="drop",
    )

    X_processed = preprocessor.fit_transform(X)

    # Convert output to DataFrame
    feature_names = (
        preprocessor.get_feature_names_out()
        .tolist()
    )

    X_processed_df = pd.DataFrame(
        X_processed,
        columns=feature_names,
        index=df.index,
    )

    return {
        "rows": int(X_processed_df.shape[0]),
        "columns": int(X_processed_df.shape[1]),
        "featureNames": feature_names,
        "targetColumn": target_column,
        "targetValues": y.tolist(),
        "numericInputColumns": numeric_columns,
        "categoricalInputColumns": categorical_columns,
        "data": X_processed_df.to_dict(
            orient="records"
        ),
    }
    
def prepare_training_data(
    df: pd.DataFrame,
    target_column: str,
):
    if target_column not in df.columns:
        raise ValueError(
            f"Target column '{target_column}' not found"
        )

    X = df.drop(columns=[target_column])
    y = df[target_column]

    numeric_columns = X.select_dtypes(
        include="number"
    ).columns.tolist()

    categorical_columns = X.select_dtypes(
        include=[
            "object",
            "string",
            "category",
            "bool",
        ]
    ).columns.tolist()

    numeric_pipeline = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(strategy="median"),
            ),
            (
                "scaler",
                StandardScaler(),
            ),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            (
                "imputer",
                SimpleImputer(strategy="most_frequent"),
            ),
            (
                "encoder",
                OneHotEncoder(
                    handle_unknown="ignore",
                    sparse_output=False,
                ),
            ),
        ]
    )

    transformers = []

    if numeric_columns:
        transformers.append(
            (
                "numeric",
                numeric_pipeline,
                numeric_columns,
            )
        )

    if categorical_columns:
        transformers.append(
            (
                "categorical",
                categorical_pipeline,
                categorical_columns,
            )
        )

    preprocessor = ColumnTransformer(
        transformers=transformers,
        remainder="drop",
    )

    X_processed = preprocessor.fit_transform(X)

    feature_names = (
        preprocessor
        .get_feature_names_out()
        .tolist()
    )

    X_processed = pd.DataFrame(
        X_processed,
        columns=feature_names,
        index=df.index,
    )

    return X_processed, y