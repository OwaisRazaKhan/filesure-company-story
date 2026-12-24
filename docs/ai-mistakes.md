# AI mistakes, and how they were caught

All of these happened while building this project and can be found in the chat history. Claude made them, and Claude caught them when checking its own work.

## 1. "One bad year"
The first design mockup was headlined "One bad year, one missing year, then ₹11 crore". The accounts show **two** loss years: 2016-17 (−₹3.1 lakh) and 2019-20 (−₹22.6 lakh).
**Fix:** the site's sentences are generated from the figures, and the assessment lists every loss year. The old headline is still in `design/directions.html`.

## 2. Treating filing dates as event dates
The first mockups said the loan was repaid "before it existed" and that both dates "cannot be right". The file gives only the date each form was **filed**, and the repayment could belong to an earlier loan that is not in the file.
**Fix:** the wording now says "filed 204 days before", and the finding states what cannot be known.

## 3. A double negative
The first build showed "Loss −₹22.6 lakh". It passed every automated test and was caught in a phone screenshot.
**Fix:** losses labelled "Loss" are shown without a minus sign.
