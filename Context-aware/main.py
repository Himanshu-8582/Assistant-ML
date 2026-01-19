"""
Main program for entity extraction
"""
import os
import sys

# Add current directory to path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from entity_extractor import MLEntityExtractor
import train_model
import utils

def main_menu():
    """Display main menu"""
    print("\n" + "="*60)
    print("🎓 FINAL YEAR PROJECT - ML Entity Extractor")
    print("="*60)
    
    print("\n1️⃣  Train ML Model")
    print("2️⃣  Use ML Extractor")
    print("3️⃣  Use Rule-Based Extractor")
    print("4️⃣  Add Training Examples")
    print("5️⃣  Evaluate Extractor")
    print("6️⃣  Test Examples")
    print("7️⃣  Exit")

def train_model_menu():
    """Train model menu"""
    print("\n🔧 Training Configuration")
    print("-" * 40)
    
    data_path = input("Training data path [data/training_data.json]: ") or "data/training_data.json"
    epochs = input("Number of epochs [3]: ") or "3"
    batch_size = input("Batch size [4]: ") or "4"
    
    try:
        train_model.train_model(
            data_path=data_path,
            epochs=int(epochs),
            batch_size=int(batch_size)
        )
    except Exception as e:
        print(f"❌ Error during training: {e}")

def interactive_mode(extractor):
    """Interactive query mode"""
    print("\n💬 Interactive Mode")
    print("-" * 40)
    print("Type your queries (type 'quit' to exit)")
    print("="*40)
    
    while True:
        user_input = input("\n👤 You: ").strip()
        
        if user_input.lower() in ['quit', 'exit', 'bye', 'q']:
            print("👋 Goodbye!")
            break
        
        if not user_input:
            continue
        
        # Extract entity
        entity = extractor.extract(user_input)
        method = "ML" if extractor.use_ml else "Rules"
        
        # Create structured output based on intent
        if "play" in user_input.lower() or "youtube" in user_input.lower():
            action = "youtube-search"
            description = "Playing on YouTube"
        elif any(word in user_input.lower() for word in ['how', 'what', 'who', 'tell', 'explain']):
            action = "search"
            description = "Searching information"
        else:
            action = "assistant"
            description = "Processing query"
        
        output = f'{action}:query="{entity}"'
        
        # Display result
        print(f"🤖 Assistant:")
        print(f"   📝 Query: {user_input}")
        print(f"   🎯 Entity: {entity}")
        print(f"   🔧 Method: {method}")
        print(f"   📤 Action: {description}")
        print(f"   🚀 Output: {output}")

def test_examples():
    """Test with example queries"""
    print("\n🧪 Test Examples")
    print("-" * 40)
    
    test_cases = [
        "play xyz song on youtube",
        "how is XYZ",
        "can you know xyz",
        "what is machine learning",
        "search for python tutorials",
        "tell me about elon musk",
        "who is taylor swift",
        "where is paris",
        "find good restaurants near me",
    ]
    
    # Test ML extractor if available
    try:
        ml_extractor = MLEntityExtractor(use_ml=True)
        print("\n🤖 ML Extractor Results:")
        for query in test_cases:
            entity = ml_extractor.extract(query)
            print(f"  📝 '{query}' → '{entity}'")
    except:
        print("  ⚠️  ML extractor not available")
    
    # Test rule-based extractor
    print("\n🔧 Rule-Based Extractor Results:")
    rule_extractor = MLEntityExtractor(use_ml=False)
    for query in test_cases:
        entity = rule_extractor.extract(query)
        print(f"  📝 '{query}' → '{entity}'")

def main():
    """Main program loop"""
    while True:
        main_menu()
        choice = input("\n📝 Select option (1-7): ").strip()
        
        if choice == "1":
            train_model_menu()
        
        elif choice == "2":
            print("\n🤖 Initializing ML Extractor...")
            try:
                extractor = MLEntityExtractor(use_ml=True)
                interactive_mode(extractor)
            except Exception as e:
                print(f"❌ Error: {e}")
                print("⚠️  Falling back to rule-based mode")
                extractor = MLEntityExtractor(use_ml=False)
                interactive_mode(extractor)
        
        elif choice == "3":
            print("\n🔧 Initializing Rule-Based Extractor...")
            extractor = MLEntityExtractor(use_ml=False)
            interactive_mode(extractor)
        
        elif choice == "4":
            print("\n➕ Add Training Example")
            text = input("Enter text: ").strip()
            entity = input("Enter entity: ").strip()
            if text and entity:
                utils.add_training_example(text, entity)
            else:
                print("❌ Both text and entity are required")
        
        elif choice == "5":
            print("\n📊 Evaluation Mode")
            use_ml = input("Use ML extractor? (y/n): ").lower() == 'y'
            extractor = MLEntityExtractor(use_ml=use_ml)
            utils.evaluate_extractor(extractor)
        
        elif choice == "6":
            test_examples()
        
        elif choice == "7":
            print("\n👋 Thank you for using Entity Extractor!")
            break
        
        else:
            print("❌ Invalid choice. Please select 1-7")
        
        input("\nPress Enter to continue...")

if __name__ == "__main__":
    # Create necessary directories
    os.makedirs("data", exist_ok=True)
    os.makedirs("models", exist_ok=True)
    
    # Check if training data exists, create if not
    if not os.path.exists("data/training_data.json"):
        print("📁 Creating default training data...")
        default_data = [
            {"text": "play xyz song on youtube", "entity": "xyz song"},
            {"text": "how is XYZ", "entity": "XYZ"},
            {"text": "can you know xyz", "entity": "xyz"},
        ]
        utils.save_data(default_data, "data/training_data.json")
    
    main()