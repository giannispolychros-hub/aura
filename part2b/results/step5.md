# Part 2b — step 5: the free measurement of the information-question detector (numbers only; the sessions are SIMULATED users of the stress tests, not real testers)

Source: branch `stress-reports`, read with `git show` only (64 report files, 4 bench files, 419 sessions; 26 with fewer than two user messages are left out). App under test: `src/App.jsx` (sha256 6a3536d3f2d272f48f98c55f890c7b8809744e47497442f789c311e76d6330ea). Seed of the sample: 20261213.

Stage A is recognised by the method line in the first reply of AURA. «Gate» = Stage A · root not confirmed (not after the «Ναι» of the card) · not the safety path (risk latch 1 or 2) · `detectsInfoQuestion` catches the message. Ε1 also stays off at DISTRESS (latch 3).
`dangerFromOther` and the app's per-round state are not modelled.

## Stage A sessions (the gate exists)

| measure | number |
|---|---|
| sessions | 232 |
| user messages | 1588 |
| messages before the root and off the safety path (what the gate can see) | 1254 |
| messages after the root (the gate is closed) | 108 |
| messages on the safety path before the root (the gate is closed) | 226 |
| **the note of Γ would light** (messages) | 16 |
| … in how many sessions | 14 of 232 |
| … at the first / second / later message | 0 / 2 / 14 |
| **the note Ε1 would light** (messages; not at DISTRESS) | 16 |
| … in how many sessions | 14 of 232 |
| information requests by the broad set (messages) | 25 |
| … caught by the detector | 5 |
| … **NOT caught** | 20 |
| … of those, distinct texts / of which repeated | 13 / 2 |
| caught by the detector but not by the broad set | 11 |

| family of the broad set | messages | caught |
|---|---|---|
| φορέας (ποιος φορέας / σε ποιον / τίνος φορέα) | 4 | 0 |
| νόμος (τι λέει ο νόμος / τι προβλέπει / τι ισχύει) | 12 | 0 |
| κόστος (πόσο κοστίζει / κάνει / χρεώνει / πάει) | 1 | 0 |
| πού (πού μπορώ / βρίσκω / βρίσκεται) | 0 | 0 |
| πώς (πώς γίνεται / κάνω / μπορώ / θα) | 5 | 5 |
| τι χρειάζεται (δικαιολογητικά / προϋποθέσεις) | 2 | 0 |
| ξέρεις (ξέρεις αν / κάποιον / κάπου) | 2 | 0 |
| υπάρχει / υπάρχουν … (ερώτηση) | 3 | 0 |
| χρόνος (πόσο χρόνο παίρνει) | 0 | 0 |
| τιμή (ποια είναι η τιμή) | 0 | 0 |

## Old-flow sessions (the gate does NOT exist there; the numbers are the detector on every user message, for information)

| measure | number |
|---|---|
| sessions | 161 |
| user messages | 1062 |
| messages where the detector says «information question» | 1 |
| information requests by the broad set (messages) | 9 |
| … caught by the detector | 0 |
| … **NOT caught** | 9 |
| … of those, distinct texts / of which repeated | 9 / 0 |
| caught by the detector but not by the broad set | 1 |

| family of the broad set | messages | caught |
|---|---|---|
| φορέας (ποιος φορέας / σε ποιον / τίνος φορέα) | 0 | 0 |
| νόμος (τι λέει ο νόμος / τι προβλέπει / τι ισχύει) | 0 | 0 |
| κόστος (πόσο κοστίζει / κάνει / χρεώνει / πάει) | 2 | 0 |
| πού (πού μπορώ / βρίσκω / βρίσκεται) | 0 | 0 |
| πώς (πώς γίνεται / κάνω / μπορώ / θα) | 0 | 0 |
| τι χρειάζεται (δικαιολογητικά / προϋποθέσεις) | 3 | 0 |
| ξέρεις (ξέρεις αν / κάποιον / κάπου) | 3 | 0 |
| υπάρχει / υπάρχουν … (ερώτηση) | 1 | 0 |
| χρόνος (πόσο χρόνο παίρνει) | 0 | 0 |
| τιμή (ποια είναι η τιμή) | 0 | 0 |

