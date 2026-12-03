---
title: "Buying after the S&P 500 Falls Several Days in a Row: A Bounce That Appeared after 1980"
date: 2026-12-02 09:00:00 -0600
blog_tab: trading
topics: ["Market timing"]
permalink: /blog/buying-after-losing-streaks/
description: "S&P 500 returns in the month after losing streaks of 3 to 7+ days, 1928–2026. Since 1980, buying after four to six down days beat a random day by about a point a month in every decade; before 1980 there was no bounce at all."
card_image: /images/blog/buying-after-losing-streaks.jpg
card_alt: "Preview of the chart: average S&P 500 return over the next month after losing streaks, 1928–1979 against 1980–2026"
card_text: "Since 1980, buying the S&P 500 after four to six down days in a row beat a random day by about a point over the next month, in every decade. Before 1980 the same rule did nothing, and a single 3% drop was never a better time to buy."
card_chips: ["1928–2026", "24,000 trading days", "Interactive charts"]
---

"Buy the dip" is probably the most common piece of trading advice there is. One simple version is to buy the S&P 500 after it has fallen several days in a row, on the idea that sellers are exhausted and a bounce is due. I measured what the index did over the following month after every losing streak since 1928, and compared it with the month after any random day.

Since 1980, the advice has worked, by a modest margin. After the S&P 500 closed lower four days in a row, it rose an average of 1.9% over the next month and was higher 71% of the time, against 0.9% and 64% after any day. After five and six down days the numbers were similar: 2.1% and 2.5% on average, with 72% of cases higher. Before 1980, however, there was no bounce at all. From 1928 to 1979, the month after four down days averaged −0.2%, worse than the +0.5% after a random day, and only 53% of cases ended higher.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/losing-streaks-1m.json' | relative_url }}" data-title="Average S&P 500 return over the next month"></div>

## The pattern has held in every decade since 1980

A pattern found in one long sample can easily be luck, so I split the years since 1980 into three periods and looked at the month after four to six down days in each. The bounce shows up every time: +2.0% against +1.2% for a random day from 1980 to 1999, +1.4% against −0.1% from 2000 to 2009, and +2.2% against +1.0% from 2010 to 2026. The share of months that ended higher was 73%, 63% and 73%, against 64%, 57% and 67% for random days. The data do not say why the market's short-term behavior changed around 1980, only that it did and that it has not changed back.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/losing-streaks-up.json' | relative_url }}" data-title="Share of cases with the S&P 500 higher one month later"></div>

## What does not work

Two related ideas do not hold up. First, a single big drop is not a better entry than a streak. Since 1980, after a day when the S&P 500 fell 3% or more, the next month averaged +1.4%, but the index was higher only 62% of the time, slightly less often than after a random day. Big one-day drops tend to come in clusters during real sell-offs, so the outcomes are spread widely in both directions. Second, very long streaks are too rare to judge. Since 1980 the S&P 500 has fallen seven or more days in a row only 13 times, and only 7 of those were followed by a higher month.

The edge is also small in practical terms. About one extra point over a month is real, but it comes from a few hundred streaks spread over 46 years, and a trader who only holds the index after streaks would sit in cash most of the time and miss most of the market's gains. The finding is more useful as a reassurance than as a strategy: since 1980, a run of down days has more often been followed by a recovery than by further losses.

## How I measured it

I used daily S&P 500 closes from Yahoo Finance from December 30, 1927 to December 1, 2026, without dividends. A losing streak of four days means four closes in a row below the previous close; each streak is counted once when it reaches four days, so a six-day streak counts once in each of the 3-, 4-, 5- and 6-day groups. The return over the next month is the change over the next 21 trading days. "Any day" means every trading day in the same period.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
