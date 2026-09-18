import pandas as pd


def profile_dataframe(df: pd.DataFrame) -> dict:
    numeric_columns = df.select_dtypes(include="number").columns.tolist()
    categorical_columns = df.select_dtypes(
        include=["object", "category", "bool"]
    ).columns.tolist()

    columns = []

    for column in df.columns:
        series = df[column]

        column_info = {
            "name": column,
            "dtype": str(series.dtype),
            "missing": int(series.isna().sum()),
            "missingPercentage": round(
                float(series.isna().mean() * 100), 2
            ),
            "unique": int(series.nunique(dropna=True)),
        }

        if column in numeric_columns:
            column_info["statistics"] = {
                "mean": float(series.mean()) if not series.empty else None,
                "std": float(series.std()) if not series.empty else None,
                "min": float(series.min()) if not series.empty else None,
                "max": float(series.max()) if not series.empty else None,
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

    return {
        "rows": int(df.shape[0]),
        "columns": int(df.shape[1]),
        "columnNames": df.columns.tolist(),
        "numericColumns": numeric_columns,
        "categoricalColumns": categorical_columns,
        "duplicateRows": int(df.duplicated().sum()),
        "columnsInfo": columns,
    }