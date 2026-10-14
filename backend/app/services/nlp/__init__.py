"""Career-agnostic resume NLP services."""

from app.services.nlp.pipeline import ExtractionResult, analyze_resume_text

__all__ = ["ExtractionResult", "analyze_resume_text"]
