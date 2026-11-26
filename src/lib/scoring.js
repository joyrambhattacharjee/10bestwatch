// Replicates the 10best.how style: a descending pseudo-score per rank,
// a rating label, and a badge for the top two spots.

export function computeScore(index) {
  // index is 0-based. #1 -> 9.9, then step down 0.1, with a floor of 5.0.
  const score = 9.9 - index * 0.1;
  return Math.max(Math.round(score * 10) / 10, 5.0);
}

export function ratingLabel(score) {
  if (score >= 9.5) return 'Exceptional';
  if (score >= 9.0) return 'Excellent';
  if (score >= 8.5) return 'Very Good';
  return 'Good';
}

export function badge(rank) {
  if (rank === 1) return 'Best Choice';
  if (rank === 2) return 'Best Value';
  return null;
}

// Takes a ranked list of raw products and attaches rank/score/rating/badge.
export function enrich(products) {
  return products.map((p, i) => {
    const rank = i + 1;
    const score = computeScore(i);
    return { ...p, rank, score, rating: ratingLabel(score), badge: badge(rank) };
  });
}
