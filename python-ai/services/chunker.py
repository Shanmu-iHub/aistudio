from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
from typing import List


def chunk_text(text: str, words_per_chunk: int = 500, overlap: int = 30) -> List[str]:
    if not text or not text.strip():
        return []
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = " ".join(words[i: i + words_per_chunk])
        if chunk.strip():
            chunks.append(chunk)
        i += words_per_chunk - overlap
    return chunks


def retrieve_top_chunks(query: str, chunks: List[str], top_k: int = 5) -> List[str]:
    if not chunks:
        return []
    if len(chunks) <= top_k:
        return chunks
    try:
        vectorizer = TfidfVectorizer(stop_words="english", max_features=5000)
        all_texts = [query] + chunks
        tfidf_matrix = vectorizer.fit_transform(all_texts)
        query_vec = tfidf_matrix[0]
        chunk_vecs = tfidf_matrix[1:]
        similarities = cosine_similarity(query_vec, chunk_vecs)[0]
        top_indices = np.argsort(similarities)[::-1][:top_k]
        return [chunks[i] for i in sorted(top_indices)]
    except Exception:
        return chunks[:top_k]
