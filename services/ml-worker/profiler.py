import pandas as pd


def detect_target_candidates(df: pd.DataFrame) -> list[dict]:
    candidates = []

    for column in df.columns:
        series = df[column]

        unique_count = series.nunique(dropna=True)
        unique_ratio = unique_count / len(df) if len(df) else 0

        if unique_ratio > 0.95:
            continue

        if unique_count == 2:
            candidates.append(
                {
                    "column": column,
                    "problemType": "classification",
                    "reason": "Column contains exactly two unique values",
                }
            )

        elif (
            series.dtype == "object"
            or str(series.dtype) == "category"
            or series.dtype == "bool"
        ) and 2 <= unique_count <= 20:
            candidates.append(
                {
                    "column": column,
                    "problemType": "classification",
                    "reason": (
                        f"Categorical column contains {unique_count} unique values"
                    ),
                }
            )

        elif pd.api.types.is_numeric_dtype(series) and 2 <= unique_count <= 10:
            candidates.append(
                {
                    "column": column,
                    "problemType": "classification",
                    "reason": (
                        f"Numeric column contains only {unique_count} unique values"
                    ),
                }
            )

    return candidates


def detect_data_quality(df: pd.DataFrame) -> dict:
    constant_columns = [
        column for column in df.columns if df[column].nunique(dropna=False) <= 1
    ]

    high_cardinality_columns = []

    for column in df.columns:
        series = df[column]

        if not (series.dtype == "object" or str(series.dtype) == "category"):
            continue

        unique_ratio = series.nunique(dropna=True) / len(df) if len(df) else 0

        if unique_ratio >= 0.95:
            high_cardinality_columns.append(column)

    return {
        "duplicateRows": int(df.duplicated().sum()),
        "constantColumns": constant_columns,
        "highCardinalityColumns": high_cardinality_columns,
        "totalMissingValues": int(df.isna().sum().sum()),
    }


def generate_preprocessing_recommendations(
    df: pd.DataFrame,
    target_column: str | None = None,
) -> list[dict]:
    recommendations = []

    for column in df.columns:
        if column == target_column:
            continue

        series = df[column]
        missing_count = int(series.isna().sum())
        missing_percentage = float(series.isna().mean() * 100) if len(df) else 0

        # Missing values
        if missing_count > 0:
            if pd.api.types.is_numeric_dtype(series):
                recommendations.append(
                    {
                        "column": column,
                        "action": "impute",
                        "method": "median",
                        "reason": (
                            f"{missing_percentage:.2f}% of values are missing "
                            "in a numeric column"
                        ),
                    }
                )
            else:
                recommendations.append(
                    {
                        "column": column,
                        "action": "impute",
                        "method": "most_frequent",
                        "reason": (
                            f"{missing_percentage:.2f}% of values are missing "
                            "in a categorical column"
                        ),
                    }
                )

        # Categorical encoding
        if (
            pd.api.types.is_object_dtype(series)
            or pd.api.types.is_string_dtype(series)
            or pd.api.types.is_categorical_dtype(series)
            or pd.api.types.is_bool_dtype(series)
        ):
            unique_count = series.nunique(dropna=True)

            if unique_count <= 20:
                recommendations.append(
                    {
                        "column": column,
                        "action": "encode",
                        "method": "one_hot",
                        "reason": (
                            f"Categorical column has {unique_count} " "unique values"
                        ),
                    }
                )
            else:
                recommendations.append(
                    {
                        "column": column,
                        "action": "encode",
                        "method": "review_high_cardinality",
                        "reason": (
                            f"Categorical column has {unique_count} " "unique values"
                        ),
                    }
                )

        # Scaling
        elif pd.api.types.is_numeric_dtype(series):
            recommendations.append(
                {
                    "column": column,
                    "action": "scale",
                    "method": "standard_scaler",
                    "reason": "Numeric feature may benefit from feature scaling",
                }
            )

    return recommendations


def profile_dataframe(
    df: pd.DataFrame,
    target_column: str | None = None,
) -> dict:
    numeric_columns = df.select_dtypes(include="number").columns.tolist()

    categorical_columns = df.select_dtypes(
        include=["object", "string", "category", "bool"]
    ).columns.tolist()
    columns = []

    for column in df.columns:
        series = df[column]

        column_info = {
            "name": column,
            "dtype": str(series.dtype),
            "missing": int(series.isna().sum()),
            "missingPercentage": round(
                float(series.isna().mean() * 100),
                2,
            ),
            "unique": int(series.nunique(dropna=True)),
        }

        if column in numeric_columns:
            column_info["statistics"] = {
                "mean": float(series.mean()),
                "std": float(series.std()),
                "min": float(series.min()),
                "max": float(series.max()),
            }

        else:
            top_values = series.value_counts(dropna=True).head(10)

            column_info["topValues"] = [
                {
                    "value": str(value),
                    "count": int(count),
                }
                for value, count in top_values.items()
            ]

        columns.append(column_info)
    target_candidates = detect_target_candidates(df)
    return {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "columnNames": df.columns.tolist(),
        "numericColumns": numeric_columns,
        "categoricalColumns": categorical_columns,
        "dataQuality": detect_data_quality(df),
        "targetCandidates": target_candidates,
        "preprocessingRecommendations": (
            generate_preprocessing_recommendations(
                df,
                target_column,
            )
            if target_column
            else []
        ),
        "columnsInfo": columns,
    }
