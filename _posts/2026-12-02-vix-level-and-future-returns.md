---
title: "Buying When the VIX Is High: S&P 500 Returns by Fear Level since 1990"
date: 2026-12-02 10:00:00 -0600
blog_tab: trading
topics: ["Market timing"]
permalink: /blog/vix-level-and-future-returns/
description: "S&P 500 returns over the next 12 months, grouped by the VIX close, 1990–2026. Above 40 the index rose a year later 96% of the time, but those days come from only ten episodes; between 20 and 30 a third of days were followed by losses."
card_image: /images/blog/vix-level-and-future-returns.jpg
card_alt: "Preview of the chart: average S&P 500 return over the next 12 months for each VIX level, from below 12 to above 40"
card_text: "When the VIX closed above 40, the S&P 500 was higher a year later 96% of the time. Those days come from only ten crises, though, and the real danger zone is a VIX of 20 to 30, where a third of days were followed by a loss."
card_chips: ["1990–2026", "9,000 trading days", "Interactive charts"]
---

The VIX is often called the market's fear gauge. It measures how much the S&P 500 is expected to move over the next month, based on option prices, and it jumps when stocks fall. A common piece of advice, usually told with Warren Buffett's line about being greedy when others are fearful, is to buy stocks when the VIX is high. To test it, I grouped every trading day since 1990 by where the VIX closed and measured the S&P 500's return over the following twelve months.

Buying at extreme fear has worked so far. On the 208 days when the VIX closed above 40, the S&P 500 was higher a year later 96% of the time, with an average gain of 33%, against 81% and 10% for all days. However, those days are rare, only 2% of the sample, and they come from just ten separate episodes: 1998, 2001, 2002, 2008–09, 2010, 2011, 2015, two in 2020, and April 2025. Nine of the ten were followed by gains; the exception was the week after September 11, 2001, which was followed by a 15% loss. Moreover, the long 2008–09 crisis alone supplies 125 of the 208 days, so the average leans heavily on one recovery.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/vix-level-1y.json' | relative_url }}" data-title="Average S&P 500 return over the next 12 months, by VIX close"></div>

## The danger zone is in the middle

A VIX between 20 and 30 was a worse time to buy than either a calm market or a panic. When the VIX closed between 20 and 25, the average 12-month return was only 5%, a third of those days were followed by a loss, and one day in ten was followed by a loss of more than 22%. This is what the start or the middle of a long bear market looks like: volatility has risen, but prices still have a long way to fall. For example, the VIX was around 30 in November 2007 and March 2008, and the S&P 500 fell another 38% to 42% over the following year. By the time the VIX passes 40, a large part of the decline has usually already happened.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/vix-level-range.json' | relative_url }}" data-title="Range of 12-month S&P 500 returns, by VIX close"></div>

The second chart shows the spread of outcomes. The bad case is the return that 10% of days did worse than, and the good case is the return that only 10% of days beat. In calm markets, with the VIX below 15, the bad case was a loss of 2% or less, and the index was higher a year later on 84% to 89% of days, so a low VIX is not a warning sign by itself. In the 20 to 30 range the bad case falls to a loss of more than 20%, which is the real cost of buying into rising fear too early.

## What this means in practice

High fear has been a good time to buy, but the evidence rests on about ten crises that all recovered within a year or two, and a reader in 2001 or early 2008 would have been badly hurt by buying when the VIX first passed 30. A rule like "buy when the VIX is above 40" also trades very rarely; it fired in only 27 months out of 431. The more robust lesson is the middle of the chart: a VIX in the 20s means the market is unsettled, and outcomes over the next year are far more spread out than usual, in both directions.

## How I measured it

I used the daily VIX close and the S&P 500 price index from Yahoo Finance, from January 2, 1990 to December 1, 2026. Each day is placed in a group by its VIX close, and its 12-month return is the change in the S&P 500 over the next 252 trading days, without dividends; days in the last year of the data do not have a full 12-month outcome yet. Neighboring days share most of their 12-month window, so 200 days in a row are not 200 independent tests. For that reason I also counted the distinct episodes, defined as runs of high-VIX days with no gap longer than about three months, and they are what the conclusions above rely on.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
