"""
Utility functions for entity extraction
"""
import json

def save_data(data, filepath):
    """Save data to JSON file"""
    with open(filepath, 'w') as f:
        json.dump(data, f, indent=2)
    print(f"✅ Data saved to {filepath}")

def load_data(filepath):
    """Load data from JSON file"""
    with open(filepath, 'r') as f:
        data = json.load(f)
    print(f"✅ Data loaded from {filepath}")
    return data

def add_training_example(text, entity, data_file="data/training_data.json"):
    """Add a new training example"""
    try:
        data = load_data(data_file)
    except FileNotFoundError:
        data = []
    
    new_example = {"text": text, "entity": entity}
    if new_example not in data:
        data.append(new_example)
        save_data(data, data_file)
        print(f"✅ Added example: '{text}' -> '{entity}'")
    else:
        print("⚠️  Example already exists")

def evaluate_extractor(extractor, test_file="data/test_data.json"):
    """Evaluate extractor on test data"""
    try:
        test_data = load_data(test_file)
    except FileNotFoundError:
        print(f"⚠️  Test file {test_file} not found")
        return
    
    correct = 0
    total = len(test_data)
    
    print("\n🧪 Evaluating Extractor...")
    print("-" * 50)
    
    for item in test_data:
        predicted = extractor.extract(item["text"])
        actual = item["entity"]
        
        is_correct = predicted.lower() == actual.lower()
        if is_correct:
            correct += 1
        
        status = "✅" if is_correct else "❌"
        print(f"{status} Text: {item['text']}")
        print(f"   Expected: {actual}")
        print(f"   Got: {predicted}")
        print()
    
    accuracy = correct / total * 100
    print(f"📊 Accuracy: {accuracy:.1f}% ({correct}/{total} correct)")
    return accuracy