"""Controlled certification recommendations backed by the central engine."""

from app.services.recommendations.recommendation_engine import (
    GeneratedRecommendation,
    RecommendationContext,
    generate_recommendation_set,
)


def build_certification_recommendations(context: RecommendationContext) -> list[GeneratedRecommendation]:
    return generate_recommendation_set(context).certifications
