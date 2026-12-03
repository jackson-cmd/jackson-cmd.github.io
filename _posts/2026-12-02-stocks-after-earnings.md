---
title: "Do Stocks Keep Moving after Earnings? 8,000 Reports from 200 Popular U.S. Stocks"
date: 2026-12-02 02:00:00 -0600
blog_tab: trading
topics: ["Stocks"]
permalink: /blog/stocks-after-earnings/
description: "Market-adjusted returns over the 60 trading days after 8,015 quarterly earnings reports of 202 popular U.S. stocks, grouped by the earnings-day reaction. The classic post-earnings drift is weak: the median stock after a big jump beat the market by 1.2%, and after a big drop it lagged by 0.4%."
card_image: /images/blog/stocks-after-earnings.jpg
card_alt: "Preview of the chart: median and average return over the next 60 trading days relative to the S&P 500, for five groups of earnings-day reactions"
card_text: "Textbooks say stocks keep drifting in the direction of their earnings surprise. In 8,000 recent reports from 200 popular U.S. stocks, the drift was small: the median stock after a big jump beat the market by 1.2% over three months, and after a big drop it lagged by just 0.4%."
card_chips: ["8,015 reports", "202 stocks", "Interactive chart"]
---

One of the oldest findings in finance is "post-earnings announcement drift": after a company reports results that surprise the market, its stock keeps moving in the same direction for weeks, as if investors take time to digest the news. If it still worked, a simple rule would follow: buy stocks that jump on earnings, and avoid those that fall. I tested it on 8,015 quarterly reports from 202 of the most actively traded U.S. stocks, mostly from 2016 to early 2026, by sorting each report into one of five equal groups by how much the stock beat or trailed the market on the earnings day and then following the next 60 trading days, about three months.

The drift is weak in this sample. For the fifth of reports with the biggest earnings-day jumps, which beat the market by 11% on average on the day, the median stock beat the market by another 1.2% over the next three months. For the fifth with the biggest drops, which fell 9.5% more than the market on the day, the median stock lagged the market by only 0.4% afterwards. The other groups sat in between and close to zero. The direction matches the textbook story, but the size is small, and across 49 quarters the big-jump group beat the big-drop group in only 31.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/earnings-drift.json' | relative_url }}" data-title="Return over the 60 trading days after the earnings-day close, relative to the S&P 500"></div>

## Why the averages look so much better than the medians

The gray bars in the chart, the averages, are positive for every group: +3.3% after the biggest drops and +4.6% after the biggest jumps. Two things push them up. First, a few stocks in each group made huge gains, which lifts the average far above what a typical stock did. Second, and more important, this sample has a survivor bias: it is made of stocks that are large and heavily traded today, so it leaves out companies whose stocks collapsed and dropped out of the market. Survivor bias lifts every group by a similar amount, so comparing the groups with each other is more reliable than reading any group's average on its own.

## What this means in practice

Buying a stock because it jumped on earnings, or selling one because it fell, has not given a reliable edge among popular large stocks in recent years. After a big drop, the typical stock neither bounced back nor kept sliding; it roughly tracked the market. Beating the analysts' estimate did not help either: reports that beat the earnings estimate were followed by about the same three-month return as reports that missed it, 2.2% and 2.7% above the market on average. The drift that academic studies found was strongest in small, thinly traded stocks decades ago, and among today's most-watched stocks the earnings news appears to be priced in within a day.

## How I measured it

The sample is 202 actively traded U.S. stocks with listed options, with quarterly earnings dates, estimates and reported results from Yahoo Finance, and daily prices adjusted for splits and dividends. For a report released after the close, the earnings-day reaction is the next trading day; for one released before the open, it is the same day. All returns are measured relative to the S&P 500 ETF (SPY) over the same days. The five groups are fifths of all 8,015 reports by earnings-day reaction, and the quarter-by-quarter comparison sets the average three-month return of reports in the top fifth against those in the bottom fifth within each calendar quarter. About 1,075 reports are from before 2016 and come from a smaller set of stocks.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
