from io import BytesIO

import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from preprocess import (
    prepare_training_data,
    preprocess_dataframe,
)
from trainer import (
    train_classification_models,
    validate_classification_target,
)
from profiler import profile_dataframe


app = FastAPI(
    title="MLForge ML Worker",
    version="0.1.0",
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "ml-worker",
    }


@app.post("/profile")
async def profile(
    file: UploadFile = File(...),
    targetColumn: str | None = Form(None),
):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required",
        )

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Only CSV files are supported",
        )

    try:
        contents = await file.read()

        df = pd.read_csv(BytesIO(contents))

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="CSV contains no rows",
            )

        return profile_dataframe(
            df,
            targetColumn,
        )

    except pd.errors.EmptyDataError:
        raise HTTPException(
            status_code=400,
            detail="CSV file is empty",
        )

    except pd.errors.ParserError:
        raise HTTPException(
            status_code=400,
            detail="Could not parse CSV file",
        )

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to process CSV: {str(exc)}",
        )
@app.post("/preprocess")
async def preprocess(
    file: UploadFile = File(...),
    targetColumn: str = Form(...),
):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required",
        )

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Only CSV files are supported",
        )

    try:
        contents = await file.read()

        df = pd.read_csv(
            BytesIO(contents)
        )

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="CSV contains no rows",
            )

        return preprocess_dataframe(
            df,
            targetColumn,
        )

    except pd.errors.EmptyDataError:
        raise HTTPException(
            status_code=400,
            detail="CSV file is empty",
        )

    except pd.errors.ParserError:
        raise HTTPException(
            status_code=400,
            detail="Could not parse CSV file",
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Preprocessing failed: {str(exc)}",
        )

@app.post("/train")
async def train(
    file: UploadFile = File(...),
    targetColumn: str = Form(...),
):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required",
        )

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Only CSV files are supported",
        )

    try:
        contents = await file.read()

        df = pd.read_csv(
            BytesIO(contents)
        )

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="CSV contains no rows",
            )
        validate_classification_target(
            df,
            targetColumn,
        )
        X, y = prepare_training_data(
            df,
            targetColumn,
        )

        return train_classification_models(
            X,
            y,
        )

    except pd.errors.EmptyDataError:
        raise HTTPException(
            status_code=400,
            detail="CSV file is empty",
        )

    except pd.errors.ParserError:
        raise HTTPException(
            status_code=400,
            detail="Could not parse CSV file",
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Training failed: {str(exc)}",
        )