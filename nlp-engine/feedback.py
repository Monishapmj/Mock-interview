def generate_feedback(rating, similarity, grammar, completeness=1.0, missing_terms=None):
    """
    Generates actionable feedback based on analysis metrics.

    Parameters:
    - rating: numeric 0-10
    - similarity: 0-1
    - grammar: 0-1
    - completeness: 0-1 (coverage of key concepts)
    - missing_terms: list of important terms/concepts not present in user's answer
    """
    # Check for empty answer
    if rating == 0 and similarity == 0 and grammar == 0 and completeness == 0:
        return "no answer provided"

    feedback_parts = []

    # 1. Overall Impression
    if rating >= 8.0:
        feedback_parts.append("Excellent answer! You demonstrated strong understanding and coverage.")
    elif rating >= 6.0:
        feedback_parts.append("Good answer. You covered several relevant points but could be more complete or precise.")
    elif rating >= 4.0:
        feedback_parts.append("Fair attempt. You touched on the topic but missed important concepts or clarity was lacking.")
    else:
        feedback_parts.append("The answer needs significant improvement to match the expected concept.")

    # 2. Relevance / Completeness
    if similarity >= 0.8 and completeness >= 0.8:
        feedback_parts.append("Your explanation is accurate and well-aligned with expectations.")
    elif similarity >= 0.5 or completeness >= 0.5:
        feedback_parts.append("You included several correct points, but some important items were missing or not explained fully.")
    else:
        feedback_parts.append("The answer is off-topic or missing core concepts compared to the ideal response.")

    # 3. Missing concepts (actionable)
    if missing_terms:
        # limit to top 5 for readability
        top_missing = missing_terms[:5]
        feedback_parts.append("Missing or under-explained concepts: " + ", ".join(top_missing) + ".")

    # 4. Grammar/Presentation
    if grammar < 0.75:
        feedback_parts.append("Work on sentence structure and clarity: keep sentences concise, use clear topic sentences, and avoid run-ons.")

    # 5. Actionable Next Steps
    tips = []
    if completeness < 0.6:
        tips.append("Focus on covering key concepts and use examples to illustrate your points.")
    if similarity < 0.5:
        tips.append("Re-read the question, map it to the expected concepts, and explicitly mention technical terms or steps.")
    if grammar < 0.6:
        tips.append("Write shorter sentences and proofread for grammatical errors; consider using bullets for steps.")

    if tips:
        feedback_parts.append("Suggested improvements: " + " ".join(tips))

    return " ".join(feedback_parts) 
