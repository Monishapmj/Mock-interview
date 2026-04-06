import math
from collections import Counter

def compute_tf(text):
    tokens = text.split()
    if not tokens: return {}
    tf_map = Counter(tokens)
    total = len(tokens)
    return {k: v/total for k, v in tf_map.items()}

def compute_idf(documents):
    idf_map = {}
    N = len(documents)
    all_tokens = set(word for doc in documents for word in doc.split())
    
    for token in all_tokens:
        count = sum(1 for doc in documents if token in doc.split())
        idf_map[token] = math.log(N / (count if count > 0 else 1))
    return idf_map

def get_tfidf_vectors(corpus):
    """
    Manual TF-IDF implementation.
    Returns a list of dictionaries representing TF-IDF vectors.
    """
    if not corpus: return None, None
    
    # 1. Compute TF for each doc
    tfs = [compute_tf(doc) for doc in corpus]
    
    # 2. Compute IDF across corpus
    idfs = compute_idf(corpus)
    
    # 3. Compute TF-IDF
    vectors = []
    for tf in tfs:
        vec = {}
        for word, val in tf.items():
            vec[word] = val * idfs.get(word, 0)
        vectors.append(vec)
        
    return vectors, None
