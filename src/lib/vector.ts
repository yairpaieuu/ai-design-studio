import type OpenAI from 'openai';

export function cosineSimilarity(a: number[] | null | undefined, b: number[] | null | undefined): number {
  if (!a || !b || a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export function keywordOverlapScore(query: string, documentText: string): number {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  if (tokens.length === 0) return 0;
  const hay = documentText.toLowerCase();
  let hits = 0;
  for (const token of tokens) {
    if (hay.includes(token)) hits += 1;
  }
  return hits / tokens.length;
}

export async function createEmbeddingSafe(
  client: OpenAI | null,
  text: string,
  model = 'text-embedding-3-small'
): Promise<number[] | null> {
  if (!client || !text.trim()) return null;
  try {
    const res = await client.embeddings.create({
      model,
      input: text.slice(0, 6000),
    });
    return res.data[0]?.embedding ?? null;
  } catch {
    return null;
  }
}

export function rankItemsByRelevance<T>(
  items: T[],
  queryText: string,
  queryEmbedding: number[] | null,
  getEmbedding: (item: T) => number[] | null,
  getSearchableText: (item: T) => string,
  getBoost: (item: T) => number,
  topK: number
): T[] {
  return [...items]
    .map((item) => {
      const emb = getEmbedding(item);
      const semantic = queryEmbedding && emb ? cosineSimilarity(queryEmbedding, emb) : 0;
      const lexical = keywordOverlapScore(queryText, getSearchableText(item));
      const boost = getBoost(item);
      const score = (semantic > 0 ? semantic * 0.72 + lexical * 0.28 : lexical * 0.85) + boost;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((entry) => entry.item);
}
