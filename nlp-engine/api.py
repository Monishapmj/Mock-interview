from flask import Flask, request, jsonify
import sys

# Import custom modules
# (Assuming they are in the same directory)
from preprocess import preprocess_text, analyze_grammar
from vectorizer import get_tfidf_vectors
from similarity import calculate_similarity
from scoring import calculate_final_score
from feedback import generate_feedback
from collections import Counter

# Helper: build a short, user-friendly guidance when no answer is provided
def no_answer_response(clean_ideal):
    # Use simple token frequency to extract top terms
    tokens = clean_ideal.split()
    counts = Counter(tokens)
    top_terms = [t for t, _ in counts.most_common(5)] if counts else []

    feedback_lines = [
        "Score: 0/10",
        "",
        "No answer was provided.",
    ]
    if top_terms:
        feedback_lines.append("Missing concepts: " + ", ".join(top_terms) + ".")

    feedback_lines += [
        "",
        "Suggested structure:",
        "1) Start with a concise definition or summary.",
        "2) Explain the key concepts or steps (mention the missing concepts above).",
        "3) Give a short example or use-case if possible.",
        "",
        "Try answering briefly following this structure and include the technical terms where applicable.",
    ]

    return {
        "score": 0,
        "feedback": "\n".join(feedback_lines),
        "missing_concepts": top_terms,
        "metrics": {"similarity": 0.0, "grammar": 0.0, "completeness": 0.0}
    }

app = Flask(__name__)

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "online", "service": "NLP Engine"}), 200

@app.route('/analyze', methods=['POST'])
def analyze_answer():
    try:
        data = request.get_json()
        user_answer = data.get('userAnswer', '')
        ideal_answer = data.get('idealAnswer', '')
        
        # 1. Preprocessing
        clean_user = preprocess_text(user_answer)
        clean_ideal = preprocess_text(ideal_answer)
        
        # 2. Grammar Analysis (on raw text)
        grammar_s = analyze_grammar(user_answer)

        # Early exit: if no user answer provided, return structured guidance and missing concepts
        if not user_answer or not user_answer.strip():
            return jsonify(no_answer_response(clean_ideal))
        # We form a corpus of just these two docs to measure specific overlap
        corpus = [clean_user, clean_ideal]
        tfidf_matrix, _ = get_tfidf_vectors(corpus)

        similarity_s = calculate_similarity(tfidf_matrix)

        # 3.a Identify top ideal terms and check coverage
        ideal_vec = tfidf_matrix[1] if len(tfidf_matrix) > 1 else {}
        # sort by tf-idf value descending
        ideal_sorted = sorted(ideal_vec.items(), key=lambda x: x[1], reverse=True)
        top_terms = [t for t, v in ideal_sorted[:5]] if ideal_sorted else []
        user_tokens = set(clean_user.split())
        missing_terms = [t for t in top_terms if t not in user_tokens]
        completeness = 1.0 - (len(missing_terms) / max(1, len(top_terms))) if top_terms else 1.0

        # 4. Scoring (include completeness)
        final_rating = calculate_final_score(similarity_s, grammar_s, completeness)
        
        # 5. Feedback (pass missing terms and completeness for actionable messages)
        generated_feedback = generate_feedback(final_rating, similarity_s, grammar_s, completeness, missing_terms)
        
        response = {
            "score": final_rating,
            "feedback": generated_feedback,
            "missing_concepts": missing_terms,
            "metrics": {
                "similarity": round(similarity_s, 2),
                "grammar": round(grammar_s, 2),
                "completeness": round(completeness, 2)
            }
        }
        
        return jsonify(response)

    except Exception as e:
        sys.stderr.write(f"Error: {str(e)}\n")
        return jsonify({"error": str(e)}), 500

@app.route('/check_similarity', methods=['POST'])
def check_similarity():
    try:
        data = request.get_json()
        candidate = data.get('candidate', '')
        history = data.get('history', []) # List of strings

        if not history:
             return jsonify({"is_similar": False, "max_score": 0.0})

        candidate_cleaned = preprocess_text(candidate)
        
        # Check against each history item
        max_sim = 0.0
        for item in history:
            item_cleaned = preprocess_text(item)
            corpus = [candidate_cleaned, item_cleaned]
            vectors, _ = get_tfidf_vectors(corpus)
            sim = calculate_similarity(vectors)
            if sim > max_sim:
                max_sim = sim
        
        # Threshold: > 0.85 means it's likely a repeat for short questions
        is_similar = max_sim > 0.85
        
        return jsonify({
            "is_similar": is_similar,
            "max_score": round(max_sim, 2)
        })

    except Exception as e:
        sys.stderr.write(f"Error: {str(e)}\n")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Run on port 5001 to avoid conflict with Node (5000) or React (5173/3000)
    print("Starting NLP Engine on port 5001...")
    app.run(host='0.0.0.0', port=5001, debug=True)
