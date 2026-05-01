# Scoring Formula Reference

## Weighted Final Score

```
final_score = (relevance × 0.40) + (learning × 0.30) + (reputation × 0.20) + (level × 0.10)
```

Range: 0.0 – 5.0

## Thresholds

| Score | Action |
|-------|--------|
| ≥ 3.5 | Recommend (include in top 5) |
| 3.0–3.4 | Stretch (include if fewer than 5 qualify) |
| < 3.0 | Skip |
| null | Exclude (dealbreaker triggered) |

## Example

Job: "AI Intern at Siemens"
- Relevance: 5.0 × 0.40 = 2.00
- Learning: 4.5 × 0.30 = 1.35
- Reputation: 4.5 × 0.20 = 0.90
- Level: 5.0 × 0.10 = 0.50
- **Final: 4.75 → APPLY**

## Probability Formula

```
base = final_score × 18   # maps 0–5 → 0–90%
probability = base + hiring_adj + competition_adj + match_adj
```

Caps: min 20%, max 95%
