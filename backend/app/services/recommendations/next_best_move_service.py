"""Prioritized next actions backed by the central recommendation ranking."""

from app.services.recommendations.recommendation_engine import (
    GeneratedRecommendation,
    RecommendationContext,
    generate_recommendation_set,
)


def build_next_best_moves(context: RecommendationContext) -> list[GeneratedRecommendation]:
    return generate_recommendation_set(context).next_best_moves
