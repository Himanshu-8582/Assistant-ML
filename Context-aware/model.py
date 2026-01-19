"""
ML Model for Entity Extraction
"""
import torch.nn as nn
from transformers import BertModel

class SimpleEntityModel(nn.Module):
    def __init__(self, num_labels=2):
        """
        Args:
            num_labels: Number of output labels (2 for binary)
        """
        super().__init__()
        self.bert = BertModel.from_pretrained("bert-base-uncased")
        self.classifier = nn.Sequential(
            nn.Linear(768, 256),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(256, num_labels)
        )
    
    def forward(self, input_ids, attention_mask):
        """
        Forward pass
        Args:
            input_ids: Token IDs
            attention_mask: Attention mask
        Returns:
            logits: Classification logits
        """
        outputs = self.bert(input_ids=input_ids, attention_mask=attention_mask)
        sequence_output = outputs.last_hidden_state
        logits = self.classifier(sequence_output)
        return logits