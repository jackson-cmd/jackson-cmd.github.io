---
title: "The Inverted Yield Curve: A Good Recession Signal Until 2022, and a Poor Signal to Sell Stocks"
date: 2026-12-02 08:00:00 -0600
blog_tab: finance
topics: ["Bonds and the Fed"]
permalink: /blog/yield-curve-inversion/
description: "Every inversion of the 10-year minus 2-year Treasury spread since 1976, the recessions that followed, and the S&P 500 over the next one and two years. Five of six inversions came before a recession; the 2022–2024 inversion, the longest, has not."
card_image: /images/blog/yield-curve-inversion.jpg
card_alt: "Preview of the chart: the 10-year minus 2-year Treasury spread since 1976 with recessions shaded"
card_text: "Before 2022, every lasting inversion of the 10-year minus 2-year Treasury spread came one to three years before a recession. The 2022–2024 inversion, the longest since the early 1980s, has not been followed by one, and stocks usually kept rising for a year or two after the curve inverted."
card_chips: ["1976–2026", "FRED data", "Interactive charts"]
---

Normally, the government pays a higher interest rate to borrow for ten years than for two years. When the two-year rate rises above the ten-year rate, the yield curve is said to be "inverted", and it has a reputation as the most reliable recession warning in economics. The curve inverted in April 2022 and stayed inverted for over two years. Because many readers worry about two things when this happens, whether a recession is coming and whether to sell stocks, I looked at every inversion since 1976 and what followed.

Before 2022, the reputation was earned. The 10-year minus 2-year spread inverted five times from 1976 to 2007, each time for at least a week, and each inversion was followed by a recession within 14 to 35 months: in 1980, 1990, 2001 (after two inversions, in 1998 and 2000) and 2008. Then the 2022 inversion broke the pattern. It was the longest since the early 1980s, lasting until September 2024 and reaching −1.08 points, and no recession has been declared since, more than four years after it began.

<div class="bc" data-chart="line" data-src="{{ '/assets/data/blog/yield-curve-spread.json' | relative_url }}" data-title="10-year minus 2-year Treasury yield, monthly average (recessions shaded)"></div>

The shaded areas are recessions as dated by the National Bureau of Economic Research. The other common version of the signal, the 10-year minus 3-month spread, tells the same story: it inverted before the 1990, 2001, 2008 and 2020 recessions, and its long inversion from October 2022 to October 2025 has not been followed by one either. The 2020 recession is also a reminder that the timing can be a coincidence, since that recession was caused by the pandemic, a year after the 2019 inversion.

## Stocks kept rising after most inversions

An inversion has been a poor signal to sell stocks. The S&P 500 was higher twelve months after four of the six inversions, and in most cases it kept rising for a year and a half or more before it peaked. After the December 1988 inversion the index gained 27% over the next year; after the May 1998 inversion it gained 17%, and it went on to rise almost 40% before the top in 2000. The clear exception was February 2000, when the inversion came only weeks before the market peak and the index was down 23% two years later.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/yield-curve-spx.json' | relative_url }}" data-title="S&P 500 return after each yield-curve inversion began"></div>

The 2022 case looks bad over one year (−10%) only because the inversion began while stocks were already falling in the 2022 bear market. Two years after it began the index was 15% higher.

## Why the signal may have weakened

The curve inverts when markets expect short-term interest rates to fall, which usually happens because a slowdown is coming. In 2022 the inversion came instead from the fastest rate increases in four decades, while the economy kept growing. It is possible that a recession still follows, since the lag has been as long as three years, but a signal that was right five times in a row and then failed once, in a sample this small, should be treated as a sign of risk rather than a forecast.

## How I measured it

I used the daily 10-year minus 2-year Treasury spread (FRED series T10Y2Y, from June 1976) and the 10-year minus 3-month spread (T10Y3M, from 1982), the recession indicator based on NBER dates (USREC), and daily S&P 500 closes from Yahoo Finance, all through the end of November 2026. An inversion begins on the first day the spread closes below zero, and gaps of less than six months are treated as part of the same inversion; inversions shorter than five trading days, such as three days in August 2019, are left out. Stock returns are measured from the close on the first day of the inversion over the next 252 and 504 trading days, without dividends. With only six inversions, none of these numbers are precise.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
