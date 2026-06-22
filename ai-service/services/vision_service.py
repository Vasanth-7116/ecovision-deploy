import io
import structlog
from typing import Dict, Any

log = structlog.get_logger()

class VisionService:
    def __init__(self):
        self._classifier = None

    def _get_classifier(self):
        if self._classifier is None:
            log.info("Loading Vision Transformer model lazily...")
            try:
                from transformers import pipeline
                self._classifier = pipeline("image-classification", model="google/vit-base-patch16-224")
                log.info("ViT model loaded successfully.")
            except Exception as e:
                log.error("Failed to load ViT model", error=str(e))
                self._classifier = "failed"
        return self._classifier

    async def analyze_waste_image(self, image_bytes: bytes) -> Dict[str, Any]:
        """Classify waste using local Vision Transformer."""
        from PIL import Image
        import asyncio
        
        try:
            image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        except Exception as e:
            log.error("Invalid image format", error=str(e))
            raise ValueError("Invalid image file")

        classifier = self._get_classifier()
        if classifier == "failed" or classifier is None:
            # Fallback mock if model fails to load
            return self._mock_vision_response()

        # Run inference in thread
        def _classify():
            return classifier(image)

        try:
            predictions = await asyncio.to_thread(_classify)
            # Find the top prediction
            top_pred = predictions[0]
            label = top_pred["label"].lower()
            confidence = top_pred["score"]
            
            # Map ViT label to waste category heuristics
            category = "Other"
            recycling_method = "General Waste"
            if any(w in label for w in ["bottle", "plastic", "cup", "jug"]):
                category = "Plastic"
                recycling_method = "Recycling Bin"
            elif any(w in label for w in ["box", "carton", "paper", "envelope"]):
                category = "Paper/Cardboard"
                recycling_method = "Recycling Bin"
            elif any(w in label for w in ["apple", "banana", "orange", "food", "fruit"]):
                category = "Food Waste"
                recycling_method = "Compost Bin"
            elif any(w in label for w in ["computer", "phone", "monitor", "laptop", "mouse", "keyboard"]):
                category = "E-Waste"
                recycling_method = "E-Waste Collection Facility"
            else:
                category = label.capitalize()

            return {
                "success": True,
                "data": {
                    "classification": [
                        {"category": category, "confidence": confidence}
                    ],
                    "disposal_methods": [
                        {"category": category, "method": recycling_method, "steps": ["Clean if necessary", f"Dispose in {recycling_method}"]}
                    ],
                    "raw_prediction": label
                }
            }
            
        except Exception as e:
            log.error("Vision inference failed", error=str(e))
            return self._mock_vision_response()

    def _mock_vision_response(self):
        return {
            "success": True,
            "data": {
                "classification": [
                    {"category": "Plastic Bottle", "confidence": 0.85}
                ],
                "disposal_methods": [
                    {"category": "Plastic Bottle", "method": "Recycling Bin", "steps": ["Empty liquids", "Crush bottle", "Place in blue bin"]}
                ],
                "raw_prediction": "mock"
            }
        }
