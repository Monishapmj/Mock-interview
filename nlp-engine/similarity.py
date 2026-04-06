import math

def calculate_cosine_similarity(vec1, vec2):
    """
    Calculates cosine similarity between two dict vectors.
    """
    if not vec1 or not vec2:
        return 0.0
        
    intersection = set(vec1.keys()) & set(vec2.keys())
    
    numerator = sum([vec1[x] * vec2[x] for x in intersection])
    
    sum1 = sum([vec1[x]**2 for x in vec1.keys()])
    sum2 = sum([vec2[x]**2 for x in vec2.keys()])
    denominator = math.sqrt(sum1) * math.sqrt(sum2)
    
    if not denominator:
        return 0.0
        
    return float(numerator / denominator)

def calculate_similarity(vectors):
    """
    Wrapper to match previous API. 
    Expects a list of 2 dicts [userVal, idealVal].
    """
    if not vectors or len(vectors) < 2:
        return 0.0
        
    return calculate_cosine_similarity(vectors[0], vectors[1])
