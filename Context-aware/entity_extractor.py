"""
Main Entity Extractor Class
"""
import torch
import json
from transformers import BertTokenizer

from model import SimpleEntityModel

class MLEntityExtractor:
    """Main class for extracting entities using ML or rules"""
    
    def __init__(self, model_path="models/entity_model.pth", use_ml=True):
        """
        Args:
            model_path: Path to saved model
            use_ml: Whether to use ML or rule-based extraction
        """
        self.use_ml = use_ml
        self.tokenizer = BertTokenizer.from_pretrained("bert-base-uncased")
        
        if use_ml:
            self.model = SimpleEntityModel()
            try:
                self.model.load_state_dict(
                    torch.load(model_path, map_location="cpu")
                )
                self.model.eval()
                print("🤖 ML Model loaded successfully!")
            except FileNotFoundError:
                print("⚠️  ML model not found, using rule-based mode")
                self.use_ml = False
            except Exception as e:
                print(f"⚠️  Error loading model: {e}")
                self.use_ml = False
    
    def extract(self, text: str) -> str:
        """Extract entity from text"""
        if self.use_ml:
            return self._ml_extract(text)
        else:
            return self._rule_extract(text)
    
    def _ml_extract(self, text: str) -> str:
        """Extract using ML model"""
        # Tokenize
        encoding = self.tokenizer(
            text,
            truncation=True,
            padding="max_length",
            max_length=32,
            return_tensors="pt"
        )
        
        # Predict
        with torch.no_grad():
            logits = self.model(encoding["input_ids"], encoding["attention_mask"])
            predictions = torch.argmax(logits, dim=2)[0].tolist()
        
        # Convert to entity
        entity = self._predictions_to_entity(text, predictions)
        
        # Fallback if ML fails
        if not entity or len(entity) < 2:
            entity = self._rule_extract(text)
        
        return entity
    
    def _predictions_to_entity(self, text, predictions):
        """Convert ML predictions to text"""
        tokens = self.tokenizer.tokenize(text)
        predictions = predictions[:len(tokens)]
        
        entity_tokens = []
        for token, pred in zip(tokens, predictions):
            if pred == 1:  # Entity token
                entity_tokens.append(token)
        
        # Convert to string
        entity = self.tokenizer.convert_tokens_to_string(entity_tokens)
        return entity.strip()
    
    def _rule_extract(self, text: str) -> str:
        """Rule-based extraction (fallback)"""
        text_lower = text.lower()
        
        # Common prefixes to remove
        prefixes = [
            "play ", "play the ", "play song ",
            "how is ", "how about ",
            "can you know ", "can you tell ",
            "what is ", "who is ", "where is ",
            "search for ", "find ", "look for ",
            "tell me about ", "show me ",
            "watch ", "listen to ",
        ]
        
        entity = text
        for prefix in prefixes:
            if text_lower.startswith(prefix):
                entity = text[len(prefix):]
                break
        
        # Remove common suffixes
        suffixes = [" on youtube", " please", " thanks", " now"]
        for suffix in suffixes:
            if entity.lower().endswith(suffix):
                entity = entity[:-len(suffix)]
        
        # Clean and format
        entity = entity.strip("?!., ")
        if entity:
            # Capitalize first letter of each word
            entity = ' '.join(word.capitalize() for word in entity.split())
        
        return entity if entity else text
    
    def batch_extract(self, texts):
        """Extract entities from multiple texts"""
        return [self.extract(text) for text in texts]