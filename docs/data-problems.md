# Problems in the source data

Source: `data/filings.json`, 19 records, 18 unique. Figures are in lakh rupees.

| Finding | Type | Evidence | What the site does |
|---|---|---|---|
| 2023-24 unit looks wrong | Inconsistency, high | S1239 says 8.91 lakhs. 2022-23 was 638 and 2024-25 was 1,124.6. | Reads it as 8.91 crores (891 lakh), marks it as inferred, shows both |
| Loan repaid before it was registered | Inconsistency, high | S1190 filed 30 June 2019, S1102 filed 20 January 2020, same lender and amount | Changes neither date, marks the order as unresolved |
| No accounts for 2020-21 | Missing, high | No record | Shows a gap |
| Profit turned to loss in 2019-20 | Business movement, medium | 18.2 to −22.6 while revenue fell 7.6% | Uses the figures, says the cause is unknown |
| 2021-22 accounts filed twice | Inconsistency, medium | S1166: 402.9 and 31.5. S1171, "Revised": 412.9 and 29.8 | Uses the revision, keeps the first visible |
| Three units used | Inconsistency, medium | S1014 in rupees, S1204 in crores, the rest in lakhs | Converts all to lakh |
| Six annual returns missing | Missing, medium | Only 2016-17, 2017-18 and 2022-23 are on file | Lists them; notes 2024-25 may not have been due |
| 2019-20 accounts filed late for this company | Unusual, low | 287 days after year end; its median is 213 | Reports it, draws no conclusion |
| S1081 appears twice | Inconsistency, low | Identical apart from the date format | Counts it once |
| Two date formats | Inconsistency, low | 29/10/2019 beside 2019-10-29 | Reads slashed dates day first |
| First year is short | Normal, low | Incorporation filed 11 July 2016 | Labels the 423.9% growth "part-year base" |

## Not concluded

- **Margin does not prove the 2023-24 unit.** It is 8.64% in either unit, because revenue and profit scale together.
- **S1190's number hints that it was filed later.** It falls between filings from December 2022 and October 2023. But S1129 and S1130 show that numbers are not always in date order, so the date is left alone.
- **The 2019-20 loss has no stated cause.** That year ended on 31 March 2020, so Covid is not an obvious explanation.
- **Nothing here shows wrongdoing.**
