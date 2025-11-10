const natural = require('natural');
const TfIdf = natural.TfIdf;
const tokenizer = new natural.WordTokenizer();

// Simple embedding generation using TF-IDF
// For production, consider using sentence-transformers via Python API or commercial embeddings API
class SemanticSimilarity {
  constructor() {
    this.tfidf = new TfIdf();
    this.documents = [];
  }

  // Generate a simple embedding vector for text
  generateEmbedding(text) {
    // Normalize and tokenize text
    const normalized = text.toLowerCase().trim();
    const tokens = tokenizer.tokenize(normalized);

    // Add to TF-IDF corpus
    this.tfidf.addDocument(tokens);

    // Create a fixed-size embedding vector (100 dimensions)
    const embedding = new Array(100).fill(0);

    // Use TF-IDF scores to populate embedding
    this.tfidf.tfidfs(tokens, (i, measure) => {
      if (i < embedding.length) {
        embedding[i] = measure;
      }
    });

    // Normalize the embedding vector
    return this.normalizeVector(embedding);
  }

  // Calculate cosine similarity between two embeddings
  cosineSimilarity(embeddingA, embeddingB) {
    if (embeddingA.length !== embeddingB.length) {
      throw new Error('Embeddings must have same dimensions');
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < embeddingA.length; i++) {
      dotProduct += embeddingA[i] * embeddingB[i];
      magnitudeA += embeddingA[i] * embeddingA[i];
      magnitudeB += embeddingB[i] * embeddingB[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
  }

  // Normalize vector to unit length
  normalizeVector(vector) {
    const magnitude = Math.sqrt(
      vector.reduce((sum, val) => sum + val * val, 0)
    );

    if (magnitude === 0) {
      return vector;
    }

    return vector.map(val => val / magnitude);
  }

  // Calculate semantic distance (0-1, where 0 is identical)
  calculateDistance(textA, textB) {
    const embeddingA = this.generateEmbedding(textA);
    const embeddingB = this.generateEmbedding(textB);
    const similarity = this.cosineSimilarity(embeddingA, embeddingB);

    // Convert similarity to distance
    return 1 - similarity;
  }

  // Find similar texts from a corpus
  findSimilar(targetText, corpus, threshold = 0.7, limit = 10) {
    const targetEmbedding = this.generateEmbedding(targetText);

    const similarities = corpus.map((text, index) => {
      const embedding = this.generateEmbedding(text);
      const similarity = this.cosineSimilarity(targetEmbedding, embedding);
      return { text, index, similarity };
    });

    return similarities
      .filter(item => item.similarity >= threshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }
}

// Shared instance
const semanticSimilarity = new SemanticSimilarity();

module.exports = {
  SemanticSimilarity,
  semanticSimilarity,
  generateEmbedding: (text) => semanticSimilarity.generateEmbedding(text),
  cosineSimilarity: (a, b) => semanticSimilarity.cosineSimilarity(a, b),
  calculateDistance: (a, b) => semanticSimilarity.calculateDistance(a, b)
};
