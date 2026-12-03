---
title: "How Bad Was 2022 for Bonds? The Worst Year for U.S. Treasuries since at Least 1928"
date: 2026-12-02 05:00:00 -0600
blog_tab: finance
topics: ["Bonds and the Fed"]
permalink: /blog/bonds-2022-in-history/
description: "10-year U.S. Treasury returns from 1928 to 2025: 2022 lost 17.8%, far worse than any other year, and 22.8% after inflation. Long-term Treasuries fell 48% from 2020 to 2023, and in real terms bonds lost 55% from 1940 to 1981."
card_image: /images/blog/bonds-2022-in-history.jpg
card_alt: "Preview of the chart: yearly total return of 10-year U.S. Treasury bonds from 1928 to 2025, with 2022 the lowest point"
card_text: "In 2022 a 10-year U.S. Treasury bond lost 17.8%, the worst year since at least 1928 by a wide margin. Long-term Treasuries fell 48% from top to bottom. It was not the first time bonds lost half their value: after inflation, they did it slowly from 1940 to 1981."
card_chips: ["1928–2025", "After inflation", "Interactive charts"]
---

Bonds are supposed to be the safe part of a portfolio. Then in 2022, as the Federal Reserve raised interest rates at the fastest pace in four decades, bond prices fell along with stocks. To see how unusual that year was, I compared it with every year since 1928, using the yearly total return of a 10-year U.S. Treasury bond, the same data behind my [compound interest calculator]({{ '/blog/compound-interest/' | relative_url }}).

It was not close. A 10-year Treasury lost 17.8% in 2022, including the interest it paid. Before that, the worst year since 1928 was 2009, at −11.1%, followed by 2013 at −9.1%. After inflation, which ran at 6.4% that year, the loss was 22.8%, again far worse than the next worst year, 1980, at −13.7%.

<div class="bc" data-chart="line" data-src="{{ '/assets/data/blog/bonds-yearly.json' | relative_url }}" data-title="Yearly total return of a 10-year U.S. Treasury bond, 1928–2025"></div>

## When bonds and stocks fall together

The usual reason to own bonds is that they tend to rise, or at least hold steady, when stocks fall. Since 1928, both stocks and 10-year Treasuries lost money in the same year only five times: 1931, 1941, 1969, 2018 (when bonds lost just 0.02%) and 2022. In every earlier case the bond loss was small. As a result, a classic portfolio of 60% stocks and 40% bonds lost 18.0% in 2022, its third-worst year since 1928, behind only 1931 and 1937. In 2008, when stocks lost 37%, the same portfolio lost 13.9% because bonds gained 20%.

Longer bonds fell much further. An ETF of Treasuries maturing in 20 years or more (TLT) fell 48% from its peak in August 2020 to its low in October 2023, about as much as the S&P 500 lost in the 2000–2002 bear market. A fund of 7- to 10-year Treasuries (IEF) fell 24%, and the broad U.S. bond market fund AGG fell 18%. By December 2026 the long-bond fund was still 43% below its 2020 peak.

## The slow version: 1940 to 1981

2022 was a fast loss, but bonds have lost more before, slowly. Measured after inflation, a 10-year Treasury bought in 1940 lost 55% of its value by 1981, as inflation kept running ahead of interest rates for four decades, and it did not get back to its 1940 value until 1991. Treasury bills, which roll over every few months and so keep up with rising rates, lost less: about a third over the same years, almost all of it in the 1940s, when rates were held near zero. From 1965 to 1981, while bonds lost 41% after inflation, bills roughly kept pace with inflation, as the second chart shows.

<div class="bc" data-chart="line" data-src="{{ '/assets/data/blog/bonds-real-growth.json' | relative_url }}" data-title="Growth of $10,000 after inflation, log scale, 1928–2025"></div>

The lesson is not that bonds are dangerous, since over most of the last century they did what they were meant to do. It is that their safety depends on inflation. A bond's interest payments are fixed, so when inflation and interest rates rise quickly, as in 2022 or the 1970s, long bonds can lose as much as stocks. Shorter bonds and Treasury bills lose far less in those years.

## How I measured it

The yearly returns of 10-year U.S. Treasury bonds, three-month Treasury bills, the S&P 500 and inflation from 1928 to 2025 come from Aswath Damodaran's historical returns data set at NYU Stern, the same data used by the compound interest page. Bond returns include interest. "After inflation" divides each year's growth by that year's change in the consumer price index. The ETF drawdowns use daily prices adjusted for distributions from Yahoo Finance, from 2002 to December 1, 2026.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
