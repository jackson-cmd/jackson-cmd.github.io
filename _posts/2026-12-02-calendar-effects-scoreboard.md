---
title: "Famous Calendar Patterns in the S&P 500: Strong before 2010, Mostly Gone Since"
date: 2026-12-02 07:00:00 -0600
blog_tab: trading
topics: ["Market timing"]
permalink: /blog/calendar-effects-scoreboard/
description: "Seven well-known calendar patterns tested on the S&P 500 in 1950–2009 and again in 2010–2025: Sell in May, turn of the month, pre-holiday days, the Santa Claus rally, Mondays, September and the week after option expiry, plus the January barometer."
card_image: /images/blog/calendar-effects-scoreboard.jpg
card_alt: "Preview of the chart: how many points a year each calendar pattern added or cost in 1950–2009 and in 2010–2025"
card_text: "Sell in May, the turn of the month, the Santa Claus rally, weak Mondays and the January barometer all showed up clearly in the S&P 500 from 1950 to 2009. Since 2010 almost all of them have faded to noise; only a weak September has held on."
card_chips: ["7 patterns", "1950–2025", "Before vs after 2010"]
---

Every December someone writes about the Santa Claus rally, and every spring someone repeats "sell in May and go away". These calendar patterns were real in the old data: most of them were documented by researchers and almanac writers in the 1970s, 1980s and 1990s. The useful question is whether they still work now that everyone knows about them. So I measured seven of the best-known patterns on the S&P 500 twice, once over 1950–2009 and once over 2010–2025, using the same rules for both periods.

The answer is mostly no. From 1950 to 2009, all seven patterns were clear and strong. Since 2010, six of them have shrunk to a fraction of their old size or reversed, and none of the seven is now distinguishable from chance. The chart shows how much each pattern added to, or took away from, a year's return.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/calendar-scoreboard.json' | relative_url }}" data-title="Points per year the pattern added or cost, compared with an average day of the same year"></div>

## Pattern by pattern

- **Turn of the month** (the last trading day of a month and the first three of the next): the strongest pattern before 2010, worth about 4.3 points a year. Since 2010, 0.4 points.
- **Mondays**: before 2010, Mondays were so weak that they cost about 5 points a year. Since 2010 the gap has almost closed, to −0.7 points.
- **Sell in May**: from 1950 to 2009 the November–April half of the year beat the May–October half by 5.3 points on average. Since 2010 the gap is 1.9 points, and the winter half came out ahead in only 8 of the 16 years, no better than a coin flip.
- **Santa Claus rally** (the last five trading days of December and the first two of January): +1.3 points a year before 2010, slightly negative since.
- **The week after monthly option expiry**: once a weak week, costing about 3.4 points a year; since 2010 it has been slightly positive.
- **The day before a market holiday**: still positive, but at about 0.6 points a year, a third of its old size and no longer clearly different from zero.
- **September**: the only pattern that has held up. It was the weakest month before 2010 and has stayed weak since, by about 1.7 points, though 16 years are too few to be sure.

The January barometer, the idea that "as goes January, so goes the year", has faded the same way. From 1950 to 2009, years with an up January gained 11% over the rest of the year, while years with a down January lost 2%. Since 2010, the rest of the year has been almost the same either way: about 11% after an up January and 10% after a down one.

## Why they faded

There are two likely reasons, and the data cannot separate them. First, some patterns may never have been real: when researchers test dozens of calendar rules on the same history, a few will look strong by chance, and those are the ones that get famous. Second, real patterns that become widely known tend to be traded away, because buying ahead of the turn of the month or the holidays moves the gain earlier until it disappears. Either way, a pattern that has not worked for sixteen years is not one to put money on, and the many smaller calendar effects that circulate online, tied to particular holidays or days of the month, rest on even less data.

## How I measured it

I used daily S&P 500 closes from Yahoo Finance for full calendar years from 1950 to 2025, without dividends. For each pattern and each year, I added up the returns on the pattern's days and subtracted what average days of the same year would have earned over the same number of days, which gives the points a year in the chart; the Sell in May bar instead compares the two halves of the year directly. Returns are measured as log returns so that they add up across days. A market holiday is any weekday the exchange was closed, and option expiry is the third Friday of each month. To judge whether a pattern is real I compared its yearly gains with their year-to-year variation; before 2010 every pattern cleared that bar, and after 2010 none did.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
