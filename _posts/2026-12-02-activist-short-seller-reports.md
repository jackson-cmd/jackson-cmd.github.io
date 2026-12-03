---
title: "What Happens to a Stock after an Activist Short Seller Publishes a Report? 342 U.S. Reports, 2020–2026"
date: 2026-12-02 03:00:00 -0600
blog_tab: trading
topics: ["Stocks"]
permalink: /blog/activist-short-seller-reports/
description: "Market-adjusted returns of U.S. stocks after 342 public reports by activist short sellers from 2020 to April 2026: a median drop of 3.3% on the day, 16.9% over six months, and two out of three trailing the market, but a few big winners leave the average far smaller."
card_image: /images/blog/activist-short-seller-reports.jpg
card_alt: "Preview of the chart: median and average return of targeted stocks relative to the S&P 500 on the report day and over one, three and six months"
card_text: "After an activist short seller published a report, the typical U.S. target fell 3.3% more than the market on the day and 16.9% more over six months. Yet a quarter of targets beat the market by 10% or more, so shorting every target after the report would have lost money on average."
card_chips: ["342 reports", "2020–2026", "Interactive chart"]
---

Activist short sellers such as Hindenburg Research, Muddy Waters and Spruce Point bet against a company's stock and then publish a report explaining why they think it is overvalued, badly run or worse. Their reports often make headlines, and the stock usually drops the same day. Two questions follow: how much do the targets fall over time, and can someone who reads the report afterwards still profit? I measured both using a catalog of public short reports on U.S.-listed stocks from January 2020 to April 2026.

The typical target kept falling for months. On the day of the report, the median target dropped 3.3% more than the S&P 500, and three out of four fell more than the market. Over six months the median gap grew to 16.9%, and two out of three targets trailed the market. However, the average gap over six months was only 4.5%, far smaller than the median, because a minority of targets rose sharply instead: a quarter of them beat the S&P 500 by 10% or more.

<div class="bc" data-chart="bars" data-src="{{ '/assets/data/blog/short-seller-returns.json' | relative_url }}" data-title="Return of targeted stocks relative to the S&P 500, measured from the close before the report"></div>

## Following the report is harder than it looks

An investor who reads the report and then shorts the stock at the close of the report day misses the first drop, but the slide that follows is still large: over the next six months, the median target fell another 12.6% relative to the market, and 62% of targets trailed it. The average outcome, however, was a gain of 2.2% for the targets, which means a short position in every target would have lost money on average. A few targets surged after the report, some because the accusations did not stick and some in short squeezes, and on a short position a stock that doubles costs more than a stock that halves gains. Betting against the typical target and betting against every target are different trades.

## It depends on the year and on the firm

Outcomes swung with the market. Targets reported on in 2020 actually beat the market over the next six months, by a median of 13.8%, as speculative stocks rallied through the end of 2020 and early 2021. Targets reported on in 2021 then fell by a median of 58% relative to the market, as many of the same kinds of companies, from electric-vehicle start-ups to stocks that came public through mergers with blank-check companies, collapsed in 2022. Results also varied by firm: among firms with at least 15 reports in the sample, the median six-month gap ranged from about −6% for Spruce Point (50 reports) to about −44% for Fuzzy Panda Research (19 reports). With so few reports per firm, those differences say little about any single firm's skill.

## How I measured it

The reports come from a catalog of 622 public short reports from 2020 to April 2026, each with a link to the report, compiled from the firms' published research. I kept the 457 reports on U.S.-listed stocks with an exact publication date, counting follow-up reports on the same company as separate events, and used daily prices adjusted for splits and dividends from Yahoo Finance. Returns are measured from the close before the report and compared with the S&P 500 (SPY) over the same days; one month is 20 trading days and six months is 125. Yahoo Finance had no usable prices for 115 of the 457 reports, mostly because the company was later delisted, renamed or acquired. Delisted companies are often the ones whose stocks collapsed, so the true average outcome for targets is probably worse than shown here.

<p class="blog-note">Not investment advice. Past returns do not predict future returns. This post reports market data about published reports and does not judge any company or report.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
