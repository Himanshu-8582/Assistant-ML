"""
Training script for entity extraction model
"""
import json
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, random_split
from transformers import BertTokenizer
import os

from dataset import EntityDataset
from model import SimpleEntityModel

def load_data(data_path="data/training_data.json"):
    """Load training data"""
    with open(data_path, "r") as f:
        data = json.load(f)
    return data

def train_model(
    data_path="data/training_data.json",
    model_save_path="models/entity_model.pth",
    epochs=3,
    batch_size=4,
    learning_rate=2e-5
):
    """
    Train the entity extraction model
    
    Args:
        data_path: Path to training data
        model_save_path: Where to save the trained model
        epochs: Number of training epochs
        batch_size: Batch size for training
        learning_rate: Learning rate
    """
    print("🚀 Starting ML Model Training...")
    
    # Create models directory if it doesn't exist
    os.makedirs(os.path.dirname(model_save_path), exist_ok=True)
    
    # Load data
    data = load_data(data_path)
    print(f"📊 Loaded {len(data)} training examples")
    
    # Initialize tokenizer and dataset
    tokenizer = BertTokenizer.from_pretrained("bert-base-uncased")
    dataset = EntityDataset(data, tokenizer)
    
    # Split into train and test
    train_size = int(0.8 * len(dataset))
    test_size = len(dataset) - train_size
    train_dataset, test_dataset = random_split(
        dataset, [train_size, test_size]
    )
    
    print(f"📈 Train samples: {len(train_dataset)}, Test samples: {len(test_dataset)}")
    
    # Create data loaders
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    test_loader = DataLoader(test_dataset, batch_size=batch_size)
    
    # Initialize model
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"⚙️  Using device: {device}")
    
    model = SimpleEntityModel().to(device)
    
    # Training setup
    optimizer = torch.optim.AdamW(model.parameters(), lr=learning_rate)
    criterion = nn.CrossEntropyLoss()
    
    # Training loop
    for epoch in range(epochs):
        # Training phase
        model.train()
        train_loss = 0
        train_correct = 0
        train_total = 0
        
        for batch in train_loader:
            optimizer.zero_grad()
            
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)
            
            logits = model(input_ids, attention_mask)
            loss = criterion(logits.view(-1, 2), labels.view(-1))
            
            loss.backward()
            optimizer.step()
            
            train_loss += loss.item()
            
            # Calculate accuracy
            predictions = torch.argmax(logits, dim=2)
            train_correct += (predictions == labels).sum().item()
            train_total += labels.numel()
        
        train_accuracy = train_correct / train_total * 100
        
        # Evaluation phase
        model.eval()
        test_correct = 0
        test_total = 0
        test_loss = 0
        
        with torch.no_grad():
            for batch in test_loader:
                input_ids = batch["input_ids"].to(device)
                attention_mask = batch["attention_mask"].to(device)
                labels = batch["labels"].to(device)
                
                logits = model(input_ids, attention_mask)
                loss = criterion(logits.view(-1, 2), labels.view(-1))
                test_loss += loss.item()
                
                predictions = torch.argmax(logits, dim=2)
                test_correct += (predictions == labels).sum().item()
                test_total += labels.numel()
        
        test_accuracy = test_correct / test_total * 100
        
        print(f"\n📊 Epoch {epoch+1}/{epochs}")
        print(f"   Train Loss: {train_loss/len(train_loader):.4f}")
        print(f"   Train Accuracy: {train_accuracy:.1f}%")
        print(f"   Test Loss: {test_loss/len(test_loader):.4f}")
        print(f"   Test Accuracy: {test_accuracy:.1f}%")
    
    # Save model
    torch.save(model.state_dict(), model_save_path)
    print(f"\n✅ Model saved to {model_save_path}")
    
    # Save tokenizer
    tokenizer.save_pretrained("models/tokenizer")
    print("✅ Tokenizer saved")
    
    return model, tokenizer

if __name__ == "__main__":
    # Train with default parameters
    train_model()