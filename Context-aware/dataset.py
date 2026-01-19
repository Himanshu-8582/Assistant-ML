"""
Dataset class for entity extraction
"""
import torch
from torch.utils.data import Dataset
from transformers import BertTokenizer

class EntityDataset(Dataset):
    def __init__(self, data, tokenizer, max_length=32):
        """
        Args:
            data: List of dictionaries with 'text' and 'entity' keys
            tokenizer: BertTokenizer instance
            max_length: Maximum sequence length
        """
        self.data = data
        self.tokenizer = tokenizer
        self.max_length = max_length
    
    def __len__(self):
        return len(self.data)
    
    def __getitem__(self, idx):
        item = self.data[idx]
        
        # Tokenize
        encoding = self.tokenizer(
            item["text"],
            truncation=True,
            padding="max_length",
            max_length=self.max_length,
            return_tensors="pt"
        )
        
        # Create labels
        labels = self._create_labels(item["text"], item["entity"])
        
        return {
            "input_ids": encoding["input_ids"].flatten(),
            "attention_mask": encoding["attention_mask"].flatten(),
            "labels": torch.tensor(labels, dtype=torch.long),
            "text": item["text"],
            "entity": item["entity"]
        }
    
    def _create_labels(self, text, entity):
        """Create binary labels: 1=entity, 0=non-entity"""
        tokens = self.tokenizer.tokenize(text)
        labels = [0] * len(tokens)
        
        # Find entity in tokens
        entity_tokens = self.tokenizer.tokenize(entity)
        
        for i in range(len(tokens) - len(entity_tokens) + 1):
            if tokens[i:i+len(entity_tokens)] == entity_tokens:
                # Mark all entity tokens as 1
                for j in range(len(entity_tokens)):
                    labels[i + j] = 1
                break
        
        # Pad to max_length
        labels += [0] * (self.max_length - len(labels))
        return labels[:self.max_length]