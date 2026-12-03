---
title: "The Death Cross: What 50 Signals in the S&P 500 since 1929 Were Followed By"
date: 2026-12-02 11:00:00 -0600
blog_tab: trading
topics: ["Market timing"]
permalink: /blog/death-cross-since-1929/
description: "Every S&P 500 death cross since 1929: a year later the index was higher 68% of the time with a median gain of 8.6%, about the same as after any random day. Since 1980, 18 of 22 death crosses were followed by gains."
card_image: /images/blog/death-cross-since-1929.jpg
card_alt: "Preview of the chart: average S&P 500 return 1, 3, 6 and 12 months after a death cross, after a golden cross and after any day"
card_text: "Financial news treats the death cross as a warning. Across all 50 since 1929, the S&P 500 was higher a year later 68% of the time, close to the 70% after any random day, and 18 of the 22 since 1980 were followed by gains."
card_chips: ["50 signals", "1929–2026", "Interactive charts"]
---

When the S&P 500's 50-day moving average falls below its 200-day moving average, financial news calls it a "death cross" and treats it as a warning that a bear market may follow. The most recent one came on April 14, 2025, after the tariff sell-off. To see whether the warning deserves its reputation, I found every death cross in the S&P 500 since 1929 and measured what the index did over the following year.

There have been 50 of them. A year later the index was higher after 34 of the 50, and the median gain was 8.6%. That is almost the same as after any random trading day, when the index was higher a year later 70% of the time with a median gain of 9.6%. The average after a death cross is lower, +5.4% against +8.2%, because a handful of death crosses came just before the worst crashes in the record: December 2007 (−41% over the next twelve months), May 1937 (−39%) and November 1929 (−23%). The opposite signal, the "golden cross", had a better record, with 74% of cases higher a year later and a median gain of 12.7%.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/death-cross-horizons.json' | relative_url }}" data-title="Average S&P 500 return after the signal, by horizon"></div>

## Why the signal is weak

A 200-day average moves so slowly that, by the time the 50-day average crosses below it, much of the fall has already happened. At the median death cross, the S&P 500 was already 9.5% below its high of the past year. Some of the weakness does continue for a little while: in the month after a death cross the index rose only 48% of the time, against 60% after a random day. Over a full year, however, that difference mostly disappears.

The death cross also does not warn of crashes better than chance. In the twelve months after a death cross, the median further drop from the day of the cross was 8.7%, a little deeper than the 6.6% after a random day. A further fall of more than 20% followed 14% of death crosses, against 17% of random days, because random days include days that were already deep inside bear markets.

<div class="bc" data-chart="strip" data-src="{{ '/assets/data/blog/death-cross-events.json' | relative_url }}" data-unit="12-month return" data-noun="crosses" data-title="S&P 500 return over the 12 months after each death cross"></div>

Each dot is one death cross. The wide bar is the average for the group, and the thin line through it is the 95% interval for that average.

## The record has changed over time

Before 1980, the death cross was a fair warning. The 28 death crosses from 1929 to 1979 were followed by an average 12-month return of +0.6%, and only 16 of them ended higher. Since 1980 the picture has flipped: 18 of the 22 death crosses were followed by gains, with an average of +11.4% a year later. Several of the best years in the sample started with a death cross, including March 2020 (+51% over the next year) and July 2010 (+31%). One likely reason is that most declines since 1980 have been short, so a slow trend signal now tends to fire near the bottom of a pullback rather than at the start of a long bear market.

## How I measured it

I used daily S&P 500 closes from Yahoo Finance, from December 30, 1927 through December 1, 2026, and the 50-day and 200-day simple moving averages of the close. A death cross is the first day the 50-day average closes below the 200-day average after being above it, and a golden cross is the reverse. Returns are measured over the next 21, 63, 126 and 252 trading days, using the index price without dividends; dividends would add roughly two to four points a year, depending on the era, to every group alike. "Any day" means every trading day from the first death cross, on November 22, 1929, to one year before the end of the data. Fifty events is a small sample, and differences of a few points between the groups are within what chance alone produces.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
