def calculate_final_score(similarity_score, grammar_score, completeness_score=1.0):
    """
    Calculates weighted score based on NLP metrics.

    Weights:
    - Semantic Similarity: 60%
    - Grammar/Quality: 25%
    - Completeness (coverage of key concepts): 15%
    """

    # Weight configuration
    W_SIM = 0.6
    W_GRAM = 0.25
    W_COMP = 0.15

    # Clamp inputs to [0,1]
    sim = max(0.0, min(1.0, similarity_score or 0.0))
    gram = max(0.0, min(1.0, grammar_score or 0.0))
    comp = max(0.0, min(1.0, completeness_score or 0.0))

    # Raw Score (0-1)
    raw_score = (sim * W_SIM) + (gram * W_GRAM) + (comp * W_COMP)

    # Scale to 0-10 and allow 0 floor for clarity
    final_rating = round(raw_score * 10, 1)

    # Ensure bounds 0-10
    return max(0, min(10, final_rating))
