---
blog_tab: trading
topics: ["Bonds and the Fed"]
date: 2026-12-02 12:00:00 -0600
title: "Does the Stock Market Fall When the Fed Chair Speaks?"
permalink: /blog/fed-press-conference-spy/
description: "SPY on all 89 Fed press-conference days from April 2011 to December 2025: the open-to-close return averaged +0.006%, 43 of 89 days were up, and shorting SPY on every press-conference day lost 0.97% in total."
card_image: /images/blog/fed-press-conference-spy.jpg
card_alt: "Preview of the chart: one dot per Fed press-conference day showing SPY's open-to-close return, grouped by Fed chair, with each group's mean"
card_text: "A common belief is that stocks sell off once the Fed chair starts talking. On 89 press-conference days since 2011, SPY's open-to-close return averaged +0.006%, and shorting it every time lost money."
card_chips: ["89 press conferences", "2011–2025", "Interactive chart"]
---

Since April 2011, the chair of the Federal Reserve has held a press conference after many rate decisions, and after every one since 2019. The decision comes out at 2:00 pm and the chair starts talking at 2:30 pm. A belief I often see among traders is that stocks sell off once the chair takes the stage, because any hint of tighter policy spooks the market. If that were true, betting against the S&P 500 on press-conference days would make money.

It does not. Across all 89 press-conference days from April 2011 to December 2025, SPY's return from the open to the close averaged +0.006%, which is essentially zero, and SPY closed above its open on 43 of the 89 days. Shorting SPY at the open and buying it back at the close on each of those days would have lost 0.97% in total, with 45 winning days, 43 losing days and one flat day. What press conferences do change is how much the market moves, not which way. On a typical press-conference day SPY moved 0.75% between the open and the close, against 0.55% on all other trading days in the same years.

<div class="bc" data-chart="strip" data-src="{{ '/assets/data/blog/fed-press-conference.json' | relative_url }}" data-unit="open-to-close return" data-title="SPY, open to close, on each Fed press-conference day"></div>

Each dot is one press-conference day. The wide bar is the average for the group, and the thin line through it is the 95% interval for that average.

## Different chairs, same answer

Split by chair, press-conference days were on average up under Ben Bernanke (+0.35% over 12 days) and Janet Yellen (+0.31% over 16 days), and down under Jerome Powell (−0.14% over 61 days). The Powell number is the closest to the belief. However, 28 of his 61 press-conference days still ended up, and the 95% interval for his average runs from −0.42% to +0.13%, so a gap of this size is well within what chance alone produces. The three largest drops came on days with real news: the emergency rate cut on March 3, 2020 (−3.0%), the December 18, 2024 meeting that signaled fewer rate cuts for 2025 (−2.9%), and the November 2, 2022 meeting where Powell said it was too early to think about pausing rate hikes (−2.4%). The largest gain, +2.9% on May 4, 2022, came after Powell said a 0.75-point hike was not being considered. A press conference makes a big move more likely, but it does not tell you the direction.

## How I measured it

I used SPY's daily open and close prices from Yahoo Finance, and the Federal Reserve's own calendar for the meeting dates and for which meetings had a press conference. The list includes the emergency rate cut on March 3, 2020, and the Sunday announcement on March 15, 2020, which I measured on the following Monday. With daily prices, the open-to-close return covers both the 2:00 pm decision and the 2:30 pm press conference, so this test cannot separate the two. A test with minute-by-minute prices could ask whether the market turns at 2:30 pm specifically. The day as a whole, though, shows no reliable direction.

<p class="blog-note">Not investment advice. Past returns do not predict future returns.</p>

<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
