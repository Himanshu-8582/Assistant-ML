from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import re

app = FastAPI()

# Load trained model
model = joblib.load("intent_model.pkl")

class UserInput(BaseModel):
    text: str

def clean_text(text):
    text = text.lower()
    text = re.sub(r"[^a-zA-Z0-9 ]", "", text)
    return text

@app.post("/predict-intent")
def predict_intent(data: UserInput):
    cleaned = clean_text(data.text)
    intent = model.predict([cleaned])[0]
    confidence = max(model.predict_proba([cleaned])[0])

    return {
        "intent": intent,
        "confidence": confidence
    }

# run command :- python -m uvicorn predict:app --reload