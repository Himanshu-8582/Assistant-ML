import requests

url = "http://127.0.0.1:8000/predict-intent"
data = {"text": "search is elon musk on youtube"}

response = requests.post(url, json=data)
print(response.json())
