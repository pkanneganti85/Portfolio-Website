"""Five-number summary of global sales per critic-score tier, for src/components/TierChart.astro.

Reproduces Fig. 2 of the CS 17600 report ("Sales Distribution by Critic Score Tier"):
- data: Kaggle "Video Game Sales 2024" (asaniczka/video-game-sales-2024), vgchartz-2024.csv
- cleaning: every row with any missing value dropped, then duplicates dropped (df3_cleaned in the report)
- tiers: the report's cuts, closed on the right, so a score exactly on a boundary counts in the lower tier

Usage: python3 scripts/critic-tiers.py path/to/vgchartz-2024.csv
"""
import json
import sys
from pathlib import Path

import pandas as pd

df = pd.read_csv(sys.argv[1]).dropna().drop_duplicates()
labels = ["Under 60", "60–69", "70–79", "80–89", "90–100"]
df["tier"] = pd.cut(df["critic_score"], bins=[0, 6, 7, 8, 9, 10], labels=labels)


def five(s: pd.Series) -> dict:
    q1, med, q3 = s.quantile([0.25, 0.5, 0.75])
    return {k: round(float(v), 2) for k, v in dict(min=s.min(), q1=q1, median=med, q3=q3, max=s.max()).items()} | {"count": int(s.size)}


sales = df["total_sales"]
high = df["critic_score"] > 8
top = df[high].nlargest(1, "total_sales").iloc[0]
out = {
    "source": "Kaggle, Video Game Sales 2024 (VGChartz)",
    "url": "https://www.kaggle.com/datasets/asaniczka/video-game-sales-2024",
    "games": int(len(df)),
    "tiers": [{"label": t} | five(sales[df["tier"] == t]) for t in labels],
    "below80": five(sales[~high]),
    "above80": five(sales[high]) | {"topTitle": f"{top['title']} ({top['console']})"},
}
path = Path(__file__).resolve().parent.parent / "src/data/critic-tiers.json"
path.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n")
print(json.dumps(out, indent=1, ensure_ascii=False))
