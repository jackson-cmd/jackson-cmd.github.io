---
blog_tab: finance
topics: ["Long-term investing"]
date: 2026-12-02 12:00:00 -0600
title: "A 3x Nasdaq-100 Fund since 1985: Barely Ahead, After Losing 99.98%"
permalink: /blog/leveraged-nasdaq-since-1985/
description: "What a fund that returns three times the daily move of the Nasdaq-100 would have done from 1985 to 2026, including its fee and the cost of borrowing: 15.1% a year against 14.7% for the index, a 99.98% loss from 2000 to 2009, and a March 2000 buyer still down 68%."
card_image: /images/blog/leveraged-nasdaq-since-1985.jpg
card_alt: "Preview of the chart: growth of $10,000 on a log scale in the Nasdaq-100 and in a 3x Nasdaq-100 fund from 1985 to 2026"
card_text: "TQQQ has returned about 39% a year since 2010. Rebuilt back to 1985 with its fee and borrowing cost, a 3x Nasdaq-100 fund earned 15.1% a year against 14.7% for the plain index, and lost 99.98% between 2000 and 2009."
card_chips: ["1985–2026", "Daily data", "Interactive chart"]
---

Leveraged funds such as TQQQ promise three times the daily move of the Nasdaq-100. Since TQQQ launched in February 2010 it has returned about 39% a year, which makes three times the index look like a free upgrade. However, TQQQ has only lived through one long bull market. So I rebuilt what a 3x Nasdaq-100 fund would have done from October 1985 on, including the two things that make leverage expensive: the yearly fee and the interest the fund pays to borrow its extra exposure.

Over 41 years, $10,000 in the 3x fund grew to about $3.28 million, while the same $10,000 in the plain index grew to $2.83 million. That is 15.1% a year against 14.7%, so three times the risk bought less than half a point of extra return. On the way, the 3x fund was worth $10.3 million at the top in March 2000 and $2,479 nine years later, a loss of 99.98%. Someone who bought it at the top in March 2000 still has only about $3,170 of their $10,000 today, while the same money in the plain index is worth about $67,600.

<div class="bc" data-chart="growth" data-src="{{ '/assets/data/blog/leveraged-nasdaq.json' | relative_url }}" data-name-a="Nasdaq-100" data-name-b="3x Nasdaq-100" data-view-a="Invest in October 1985" data-view-b="Invest at the March 2000 top" data-title="Growth of $10,000, log scale"></div>

## Why three times the index is not three times the return

A 3x fund resets its leverage every day, so it triples each day's move, not the move over a year. This hurts when prices swing. For example, if the index falls 10% and then rises 11.1%, it is back where it started. The 3x fund falls 30% and then rises 33.3%, which leaves it 6.7% down. In a calm, rising market the daily reset helps, because gains compound on a bigger base. In a long, choppy crash it does the opposite. From 2000 to 2002 the Nasdaq-100 lost 83%, and the 3x fund lost almost everything. Once a fund is down 99.98%, it needs to grow about 4,000-fold just to get back to even.

Borrowing is the second cost. To hold three dollars of stock for every dollar it owns, the fund pays interest on the other two dollars. From 1985 to 1999 the three-month Treasury bill paid about 5.4% a year on average, so the fund paid more than 10% a year in interest before it earned anything. If you leave out the borrowing cost and simply triple the index each day, the same backtest shows 22.6% a year since 1985. That is the number many quick backtests report, and it overstates what a real fund could have done.

## How I built it

I used daily prices from Yahoo Finance through December 1, 2026: the Nasdaq-100 index before March 1999, and QQQ with dividends reinvested after that. Each day, the 3x fund earns three times that day's return, minus a 0.95% yearly fee and minus interest at twice the three-month Treasury bill rate, both charged per calendar day. To check the model, I compared it with the real TQQQ from February 2010 to December 2026: the model returned 40.7% a year and TQQQ returned 39.2%. So, if anything, the model is kind to the 3x fund, and the real history before 2010 would likely look worse.

The 3x fund did beat the index by a wide margin from 2010 on, during a long rally with near-zero interest rates. Whether leverage paid off depended almost entirely on when you started and whether you held through a crash like 2000 or 2008.

<p class="blog-note">Not investment advice. Past returns do not predict future returns. The 3x series is a reconstruction, not the record of a real fund before 2010.</p>

<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
