from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
import numpy as np
from sklearn.linear_model import LinearRegression
import structlog

log = structlog.get_logger()
router = APIRouter()

class HistoricalPoint(BaseModel):
    month_index: int
    energy_kwh: float
    water_liters: float
    waste_kg: float
    carbon_kg: float

class ForecastRequest(BaseModel):
    historical_data: List[HistoricalPoint]
    months_to_predict: int
    solar_pct: float
    fleet_pct: float

class ForecastPoint(BaseModel):
    month_index: int
    energy_kwh: float
    water_liters: float
    waste_kg: float
    carbon_kg: float
    score: float

@router.post("/forecast", response_model=List[ForecastPoint])
async def generate_forecast(req: ForecastRequest):
    if not req.historical_data:
        raise HTTPException(status_code=400, detail="Historical data required for ML forecast")

    log.info("Training LinearRegression model on historical data", points=len(req.historical_data))
    
    # Prepare training data
    X = np.array([p.month_index for p in req.historical_data]).reshape(-1, 1)
    
    y_energy = np.array([p.energy_kwh for p in req.historical_data])
    y_water = np.array([p.water_liters for p in req.historical_data])
    y_waste = np.array([p.waste_kg for p in req.historical_data])
    y_carbon = np.array([p.carbon_kg for p in req.historical_data])

    # Train simple linear models
    model_energy = LinearRegression().fit(X, y_energy)
    model_water = LinearRegression().fit(X, y_water)
    model_waste = LinearRegression().fit(X, y_waste)
    model_carbon = LinearRegression().fit(X, y_carbon)

    last_month_idx = req.historical_data[-1].month_index
    future_X = np.array([last_month_idx + i for i in range(1, req.months_to_predict + 1)]).reshape(-1, 1)

    # Predict baseline
    pred_energy = model_energy.predict(future_X)
    pred_water = model_water.predict(future_X)
    pred_waste = model_waste.predict(future_X)
    pred_carbon = model_carbon.predict(future_X)

    # Apply what-if scenario modifiers
    # Solar heavily reduces energy grid usage and carbon
    solar_factor = 1.0 - (req.solar_pct / 100.0) * 0.4
    # Fleet heavily reduces carbon
    fleet_factor = 1.0 - (req.fleet_pct / 100.0) * 0.2

    forecasts = []
    for i in range(req.months_to_predict):
        # Calculate modified predictions (avoid negative values)
        fin_energy = max(0.0, pred_energy[i] * solar_factor)
        fin_water = max(0.0, pred_water[i])
        fin_waste = max(0.0, pred_waste[i])
        fin_carbon = max(0.0, pred_carbon[i] * solar_factor * fleet_factor)

        # Basic sustainability score prediction
        score = min(100.0, 70.0 + (req.solar_pct * 0.15) + (req.fleet_pct * 0.1) + (i * 0.5))

        forecasts.append(ForecastPoint(
            month_index=future_X[i][0],
            energy_kwh=float(fin_energy),
            water_liters=float(fin_water),
            waste_kg=float(fin_waste),
            carbon_kg=float(fin_carbon),
            score=float(score)
        ))

    log.info("Forecast generation complete")
    return forecasts
