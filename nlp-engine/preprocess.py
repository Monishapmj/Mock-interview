import re
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from nltk.stem import WordNetLemmatizer

# Download necessary NLTK data (run once)
try:
    nltk.data.find('tokenizers/punkt')
    nltk.data.find('corpora/stopwords')
    nltk.data.find('corpora/wordnet')
    nltk.data.find('taggers/averaged_perceptron_tagger')
except LookupError:
    nltk.download('punkt')
    nltk.download('stopwords')
    nltk.download('wordnet')
    nltk.download('omw-1.4')
    nltk.download('averaged_perceptron_tagger')

lemmatizer = WordNetLemmatizer()
stop_words = set(stopwords.words('english'))

def preprocess_text(text):
    """
    Cleans, tokenizes, removes stopwords, and lemmatizes input text.
    """
    if not text:
        return ""

    # 1. Lowercase
    text = text.lower()

    # 2. Remove punctuation & special characters
    text = re.sub(r'[^a-zA-Z\s]', '', text)

    # 3. Tokenization
    tokens = word_tokenize(text)

    # 4. Stop-word removal & Lemmatization
    cleaned_tokens = [
        lemmatizer.lemmatize(word) 
        for word in tokens 
        if word not in stop_words
    ]

    return " ".join(cleaned_tokens)

def analyze_grammar(text):
    """
    Basic grammar check using NLTK POS tagging.
    Returns a score 0-1 based on simplified heuristics (sentence structure).
    """
    if not text:
        return 0.0

    tokens = word_tokenize(text)
    if not tokens:
        return 0.0

    pos_tags = nltk.pos_tag(tokens)
    
    # Simple Heuristic: Check for Nouns and Verbs existence
    has_noun = any(tag.startswith('N') for word, tag in pos_tags)
    has_verb = any(tag.startswith('V') for word, tag in pos_tags)
    
    quality_score = 1.0
    if not has_noun: quality_score -= 0.3
    if not has_verb: quality_score -= 0.3
    
    # Check simple length heuristic (too short = bad grammar/incomplete)
    if len(tokens) < 3:
        quality_score -= 0.3

    return max(0.0, quality_score)
