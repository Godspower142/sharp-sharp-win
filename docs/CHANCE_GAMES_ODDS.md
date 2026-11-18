# Chance Games Odds & Fair Mathematical Models

This document details the transparent, verifiable odds, probabilities, expected values, and reward distributions for all chance-based casual mini-games (**Lucky Dice** and **Spin & Win**) in Sharp Sharp Wins.

> [!IMPORTANT]
> **Mandatory Disclosures:**
> 1. Results are random and independent of previous rolls or spins.
> 2. Rewards are virtual, non-cash and non-redeemable.
> 3. Points and badges never count for leaderboards, personal bests or championships.
> 4. Daily limit: up to 10 plays per day.

---

## 1. Lucky Dice

- **Rules Version:** `lucky-dice-v1.0`
- **Rolls per Play:** 3
- **Configured Daily Play Limit:** 10
- **Random Generator:** Deterministic 32-bit Mulberry32 PRNG with FNV-1a seeded hash.
- **Possible Combinations:** 36 equally likely outcomes ($6 \times 6$).

### Category Summary Table

| Category | Combinations | Fraction | Decimal Probability | Reward Description | Virtual Points Range |
| :--- | :---: | :---: | :---: | :--- | :---: |
| **Doubles (Matching Dice)** | 6 / 36 | 6/36 (1/6) | 0.166667 (16.6667%) | Sum + 100 Bonus Virtual Points + ✨ Double Charm | 102–112 pts |
| **Lucky Sums (7 or 11)** | 8 / 36 | 8/36 (2/9) | 0.222222 (22.2222%) | Sum + 50 Bonus Virtual Points + 🍀 Lucky Roll | 57–61 pts |
| **Regular Rolls** | 22 / 36 | 22/36 (11/18) | 0.611111 (61.1111%) | Sum of Dice in Virtual Points | 3–10 pts |

### Complete 36 Two-Dice Combination Outcomes

| Dice (D1, D2) | Sum | Classification | Probability | Virtual Points | Awarded Collectible Charm |
| :---: | :---: | :--- | :---: | :---: | :--- |
| (1, 1) | 2 | ✨ Double | 1/36 (2.7778%) | 102 | ✨ Double Charm |
| (1, 2) | 3 | Regular Roll | 1/36 (2.7778%) | 3 | — |
| (1, 3) | 4 | Regular Roll | 1/36 (2.7778%) | 4 | — |
| (1, 4) | 5 | Regular Roll | 1/36 (2.7778%) | 5 | — |
| (1, 5) | 6 | Regular Roll | 1/36 (2.7778%) | 6 | — |
| (1, 6) | 7 | 🍀 Lucky Sum | 1/36 (2.7778%) | 57 | 🍀 Lucky Roll |
| (2, 1) | 3 | Regular Roll | 1/36 (2.7778%) | 3 | — |
| (2, 2) | 4 | ✨ Double | 1/36 (2.7778%) | 104 | ✨ Double Charm |
| (2, 3) | 5 | Regular Roll | 1/36 (2.7778%) | 5 | — |
| (2, 4) | 6 | Regular Roll | 1/36 (2.7778%) | 6 | — |
| (2, 5) | 7 | 🍀 Lucky Sum | 1/36 (2.7778%) | 57 | 🍀 Lucky Roll |
| (2, 6) | 8 | Regular Roll | 1/36 (2.7778%) | 8 | — |
| (3, 1) | 4 | Regular Roll | 1/36 (2.7778%) | 4 | — |
| (3, 2) | 5 | Regular Roll | 1/36 (2.7778%) | 5 | — |
| (3, 3) | 6 | ✨ Double | 1/36 (2.7778%) | 106 | ✨ Double Charm |
| (3, 4) | 7 | 🍀 Lucky Sum | 1/36 (2.7778%) | 57 | 🍀 Lucky Roll |
| (3, 5) | 8 | Regular Roll | 1/36 (2.7778%) | 8 | — |
| (3, 6) | 9 | Regular Roll | 1/36 (2.7778%) | 9 | — |
| (4, 1) | 5 | Regular Roll | 1/36 (2.7778%) | 5 | — |
| (4, 2) | 6 | Regular Roll | 1/36 (2.7778%) | 6 | — |
| (4, 3) | 7 | 🍀 Lucky Sum | 1/36 (2.7778%) | 57 | 🍀 Lucky Roll |
| (4, 4) | 8 | ✨ Double | 1/36 (2.7778%) | 108 | ✨ Double Charm |
| (4, 5) | 9 | Regular Roll | 1/36 (2.7778%) | 9 | — |
| (4, 6) | 10 | Regular Roll | 1/36 (2.7778%) | 10 | — |
| (5, 1) | 6 | Regular Roll | 1/36 (2.7778%) | 6 | — |
| (5, 2) | 7 | 🍀 Lucky Sum | 1/36 (2.7778%) | 57 | 🍀 Lucky Roll |
| (5, 3) | 8 | Regular Roll | 1/36 (2.7778%) | 8 | — |
| (5, 4) | 9 | Regular Roll | 1/36 (2.7778%) | 9 | — |
| (5, 5) | 10 | ✨ Double | 1/36 (2.7778%) | 110 | ✨ Double Charm |
| (5, 6) | 11 | 🍀 Lucky Sum | 1/36 (2.7778%) | 61 | 🍀 Lucky Roll |
| (6, 1) | 7 | 🍀 Lucky Sum | 1/36 (2.7778%) | 57 | 🍀 Lucky Roll |
| (6, 2) | 8 | Regular Roll | 1/36 (2.7778%) | 8 | — |
| (6, 3) | 9 | Regular Roll | 1/36 (2.7778%) | 9 | — |
| (6, 4) | 10 | Regular Roll | 1/36 (2.7778%) | 10 | — |
| (6, 5) | 11 | 🍀 Lucky Sum | 1/36 (2.7778%) | 61 | 🍀 Lucky Roll |
| (6, 6) | 12 | ✨ Double | 1/36 (2.7778%) | 112 | ✨ Double Charm |

### Lucky Dice Mathematical Expectations

- **Expected Virtual Points per Roll:** `34.7778` virtual points ($313 / 9$)
- **Expected Virtual Points per Play (3 Rolls):** `104.3333` virtual points ($313 / 3$)
- **Variance per Roll:** `1478.6716` (Std Dev $\approx 38.4535` pts)
- **Variance per Play (3 Rolls):** `4436.0148` (Std Dev $\approx 66.6034` pts)
- **Minimum Points per Roll / Play:** 3 pts / 9 pts
- **Maximum Points per Roll / Play:** 112 pts / 336 pts

---

## 2. Spin & Win

- **Rules Version:** `spin-and-win-v1.0`
- **Spins per Play:** 3
- **Configured Daily Play Limit:** 10
- **Random Generator:** Deterministic 32-bit Mulberry32 PRNG with FNV-1a seeded hash.
- **Slice Count:** 8 equally-sized segments (45° each, $1/8 = 12.5\%$ probability each).

### Wheel Segments Probability & Reward Table

| Index | Segment Label | Badge Collectible | Fraction | Decimal Probability | Awarded Virtual Points | Color |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 0 | **Lucky Star** | 🌟 | 1/8 | 0.1250 (12.50%) | 50 pts | `#F59E0B` |
| 1 | **Booster** | 🔥 | 1/8 | 0.1250 (12.50%) | 20 pts | `#EF4444` |
| 2 | **Lightning** | ⚡ | 1/8 | 0.1250 (12.50%) | 40 pts | `#3B82F6` |
| 3 | **Gem** | 💎 | 1/8 | 0.1250 (12.50%) | 100 pts | `#8B5CF6` |
| 4 | **Clover** | 🍀 | 1/8 | 0.1250 (12.50%) | 30 pts | `#10B981` |
| 5 | **Crown** | 👑 | 1/8 | 0.1250 (12.50%) | 150 pts | `#EC4899` |
| 6 | **Bullseye** | 🎯 | 1/8 | 0.1250 (12.50%) | 25 pts | `#06B6D4` |
| 7 | **Rocket** | 🚀 | 1/8 | 0.1250 (12.50%) | 60 pts | `#84CC16` |

### Spin & Win Mathematical Expectations

- **Expected Virtual Points per Spin:** `59.3750` virtual points ($475 / 8$)
- **Expected Virtual Points per Play (3 Spins):** `178.1250` virtual points ($1425 / 8$)
- **Variance per Spin:** `1740.2344` (Std Dev $\approx 41.7161` pts)
- **Variance per Play (3 Spins):** `5220.7031` (Std Dev $\approx 72.2544` pts)
- **Minimum Points per Spin / Play:** 20 pts / 60 pts
- **Maximum Points per Spin / Play:** 150 pts / 450 pts
