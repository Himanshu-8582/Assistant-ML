"""
API for Entity Extraction
"""
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uvicorn

from entity_extractor import MLEntityExtractor

# Initialize FastAPI app
app = FastAPI(
    title="Entity Extraction API",
    description="API for extracting entities from natural language commands",
    version="1.0.0"
)

# Initialize extractor
extractor = None

class ExtractRequest(BaseModel):
    """Request model for entity extraction"""
    text: str
    use_ml: Optional[bool] = True

class BatchExtractRequest(BaseModel):
    """Request model for batch extraction"""
    texts: List[str]
    use_ml: Optional[bool] = True

class ExtractResponse(BaseModel):
    """Response model"""
    original_text: str
    extracted_entity: str
    method_used: str
    confidence: Optional[float] = None

class BatchExtractResponse(BaseModel):
    """Batch response model"""
    results: List[ExtractResponse]
    total_processed: int

@app.on_event("startup")
async def startup_event():
    """Initialize the extractor on startup"""
    global extractor
    try:
        extractor = MLEntityExtractor(use_ml=True)
        print("✅ Entity Extractor initialized successfully")
    except Exception as e:
        print(f"⚠️  Error initializing extractor: {e}")
        extractor = MLEntityExtractor(use_ml=False)

@app.get("/")
async def root():
    """Root endpoint - API information"""
    return {
        "message": "Entity Extraction API",
        "endpoints": {
            "/health": "Check API health",
            "/extract": "Extract entity from text (POST)",
            "/batch-extract": "Extract entities from multiple texts (POST)",
            "/extract/{text}": "Quick extraction (GET)"
        }
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model_loaded": extractor.use_ml if extractor else False
    }

@app.post("/extract", response_model=ExtractResponse)
async def extract_entity(request: ExtractRequest):
    """
    Extract entity from a single text command
    
    Example commands:
    - "who is Narendra Modi"
    - "search for Indian economy"
    - "play Shape of You by Ed Sheeran"
    - "tell me about quantum computing"
    """
    if not extractor:
        raise HTTPException(status_code=500, detail="Extractor not initialized")
    
    try:
        # Temporarily override use_ml if requested
        current_use_ml = extractor.use_ml
        if request.use_ml is not None:
            extractor.use_ml = request.use_ml
        
        # Extract entity
        entity = extractor.extract(request.text)
        
        # Restore original setting
        extractor.use_ml = current_use_ml
        
        return ExtractResponse(
            original_text=request.text,
            extracted_entity=entity,
            method_used="ml" if extractor.use_ml else "rule-based"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")

@app.get("/extract/{text}")
async def quick_extract(text: str, use_ml: bool = True):
    """
    Quick extraction using GET request
    
    Example: /extract/who%20is%20Narendra%20Modi
    """
    if not extractor:
        raise HTTPException(status_code=500, detail="Extractor not initialized")
    
    try:
        current_use_ml = extractor.use_ml
        extractor.use_ml = use_ml
        
        entity = extractor.extract(text)
        
        extractor.use_ml = current_use_ml
        
        return {
            "original_text": text,
            "extracted_entity": entity,
            "method": "ml" if use_ml else "rule-based"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")

@app.post("/batch-extract", response_model=BatchExtractResponse)
async def batch_extract_entities(request: BatchExtractRequest):
    """
    Extract entities from multiple text commands at once
    """
    if not extractor:
        raise HTTPException(status_code=500, detail="Extractor not initialized")
    
    try:
        # Temporarily override use_ml if requested
        current_use_ml = extractor.use_ml
        if request.use_ml is not None:
            extractor.use_ml = request.use_ml
        
        # Extract entities
        entities = extractor.batch_extract(request.texts)
        
        # Restore original setting
        extractor.use_ml = current_use_ml
        
        # Prepare results
        results = []
        for text, entity in zip(request.texts, entities):
            results.append(ExtractResponse(
                original_text=text,
                extracted_entity=entity,
                method_used="ml" if extractor.use_ml else "rule-based"
            ))
        
        return BatchExtractResponse(
            results=results,
            total_processed=len(results)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch extraction failed: {str(e)}")

@app.get("/examples")
async def get_examples():
    """Get example commands for testing"""
    examples = [
        {
            "command": "who is Narendra Modi",
            "expected_entity": "Narendra Modi",
            "endpoint": "/extract/who%20is%20Narendra%20Modi"
        },
        {
            "command": "play Shape of You on youtube",
            "expected_entity": "Shape Of You",
            "endpoint": "/extract/play%20Shape%20of%20You%20on%20youtube"
        },
        {
            "command": "search for latest AI news",
            "expected_entity": "Latest Ai News",
            "endpoint": "/extract/search%20for%20latest%20AI%20news"
        },
        {
            "command": "tell me about quantum computing",
            "expected_entity": "Quantum Computing",
            "endpoint": "/extract/tell%20me%20about%20quantum%20computing"
        },
        {
            "command": "how is the weather in Delhi",
            "expected_entity": "Weather In Delhi",
            "endpoint": "/extract/how%20is%20the%20weather%20in%20Delhi"
        }
    ]
    
    return {
        "examples": examples,
        "note": "Use POST /extract for more complex queries with special characters"
    }

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        reload=True  # Auto-reload on changes
    )



    # run command :- python -m uvicorn api:app --reload --port 8001