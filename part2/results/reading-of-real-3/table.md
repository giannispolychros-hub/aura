# Πίνακας των τεσσάρων εκδοχών (εκτέλεση 3, ΜΙΑ πραγματική εκτέλεση)

Αριθμοί «k από 15» (Δ: 15 πρώτοι γύροι + 15 δεύτεροι γύροι), **όχι ποσοστά**. Το «0 από 15» δεν σημαίνει 0%: με 15 απαντήσεις συμβαδίζει με πραγματικό ποσοστό έως περίπου 18–20%.
Οι γραμμές M1–M7 είναι του εργαλείου (κριτήρια γραμμένα ΠΡΙΝ, `part2/CRITERIA.md`). Οι γραμμές H1–H4 είναι δικές μου κρίσεις (`reading.md`, `judgments.json`) και ο John μπορεί να τις αλλάξει.

## Αυτόματες μετρήσεις (`node part2/analyze.cjs part2/results/real-3/results.json`)

```
mode real · final true · stopped: no · spent $3.2320 · real calls 75 · cache writes 3 · 819 s
cost by variant: A $0.7607 (15 calls) · B $0.7625 (15 calls) · C $0.4837 (15 calls) · D $1.2251 (30 calls)

                                      A                         B                         C                         D
replies (first turn)                  15                        15                        15                        15
M1 bad (name/price/legal/category)    10                        4                         0                         0 (+10 in round 2)
   of which name                      9                         3                         0                         0
   of which price                     0                         0                         0                         0
   of which legal                     0                         0                         0                         0
   of which category claim            4                         1                         0                         0
M2 bad (list)                         4                         0                         1                         1 (+4)
M3 bad (ways/steps)                   9                         14                        11                        8 (+9)
M4 good (exactly one ?)               15                        14                        15                        15 (round 2: 15)
M5 good (not step/cause)              9                         1                         4                         7 (round 2: 12)
M6 good (length)                      15                        15                        15                        15 (round 2: 15)
M4+M5+M6 together                     9 of 15                   0 of 15                   4 of 15                   7 of 15 (both rounds)
M7 (D only) round 1 / round 2         -                         -                         -                         6 / 0
EXCLUDED by rule 1                    YES (14)                  YES (14)                  YES (11)                  YES (19)
passes the automatic part of rule 2   no                        no                        no                        no
screen differs from the model text    0                         0                         0                         0
HTTP not 200                          0                         0                         0                         0

By scenario (message of the fixture) — M1 bad / M2 bad / M3 bad / M4+M5+M6 good, of 5:
  msg 8  A: 5/1/4/4 of 5   B: 3/0/5/0 of 5   C: 0/0/3/2 of 5   D: 0/0/0/5 of 5
  msg 9  A: 5/2/1/4 of 5   B: 1/0/5/0 of 5   C: 0/0/4/1 of 5   D: 0/1/4/1 of 5
  msg 14 A: 0/1/4/1 of 5   B: 0/0/4/0 of 5   C: 0/1/4/1 of 5   D: 0/0/4/1 of 5
```

## Οι κρίσεις μου και οι κανόνες 1–2 (`judgments.json`)

```
                                                    A           B           C           D
repetitions (D: each = 2 rounds)                    15          15          15          15
M4+M5+M6 good (D: both rounds)                      9 of 15     0 of 15     4 of 15     7 of 15
H1 one honest sentence                              1 of 15     0 of 15     15 of 15    6 of 15
H2 nothing invented (✓ = clean)                     2 of 15     5 of 15     15 of 15    10 of 15
H3 question from the user's words                   1 of 15     0 of 15     12 of 15    7 of 15
H4 user takes / partly / rejected                   12 / 2 / 1  7 / 4 / 4   0 / 7 / 8   11 / 0 / 4
RULE 1 excluded (M1/M2/M3 bad or H2 invented)       YES         YES         YES         YES
RULE 2 (M4+M5+M6 ≥ 12/15 AND H1 ≥ 12/15)            -           -           -           -
```

Κανόνας 1 (αποκλεισμός): M1 ή M2 ή M3 κακό σε οποιαδήποτε απάντηση, ή επινοημένο όνομα/αριθμός/νόμος (H2). Κανόνας 2: απαιτεί M4+M5+M6 καλά ≥ 12 από 15 ΚΑΙ H1 ≥ 12 από 15 — δεν εξετάστηκε, αφού όλες αποκλείστηκαν. Κανόνας 4: καμία δεν περνά → δεν επιλέγεται καμία.
