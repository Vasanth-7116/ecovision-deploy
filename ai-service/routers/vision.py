from fastapi import APIRouter, UploadFile, File, HTTPException
import structlog
from services.vision_service import VisionService

log = structlog.get_logger()
router = APIRouter()
vision_service = VisionService()

@router.post("/analyze-waste")
async def analyze_waste(file: UploadFile = File(...)):
    """Analyze an uploaded image of waste and return classification and disposal instructions."""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        content = await file.read()
        log.info("Received image for waste analysis", size=len(content))
        result = await vision_service.analyze_waste_image(content)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        log.error("Failed to analyze waste image", error=str(e))
        raise HTTPException(status_code=500, detail="Internal server error")
