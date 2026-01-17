import pandas as pd
import re
import joblib

from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, classification_report

# ---------------------------
# Clean text function
# ---------------------------
def clean_text(text):
    if pd.isna(text):  # handle NaN
        return ""
    text = str(text).lower()
    text = re.sub(r"[^a-zA-Z0-9 ]", "", text)
    return text.strip()

# ---------------------------
# Load dataset
# ---------------------------
data = pd.read_csv("intent_dataset.csv")

# Drop rows where intent is NaN
data = data.dropna(subset=["intent"])

# Clean sentence column
data["sentence"] = data["sentence"].apply(clean_text)

# Optional: drop empty sentences
data = data[data["sentence"] != ""]

# ---------------------------
# Prepare X and y
# ---------------------------
X = data["sentence"]
y = data["intent"]

# ---------------------------
# Train-test split
# ---------------------------
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# ---------------------------
# Build ML pipeline
# ---------------------------
model = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2))),
    ("classifier", LogisticRegression(max_iter=1000))
])

# ---------------------------
# Train model
# ---------------------------
model.fit(X_train, y_train)

# ---------------------------
# Evaluate model
# ---------------------------
y_pred = model.predict(X_test)
print("Accuracy:", accuracy_score(y_test, y_pred))
print(classification_report(y_test, y_pred))

# ---------------------------
# Save trained model
# ---------------------------
joblib.dump(model, "intent_model.pkl")
print("Model saved as intent_model.pkl")
