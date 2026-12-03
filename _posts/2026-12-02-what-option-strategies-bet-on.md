---
title: "What Is Each Options Strategy Really Betting On? The Greeks of 17 Common Strategies"
date: 2026-12-02 01:00:00 -0600
blog_tab: trading
topics: ["Options"]
permalink: /blog/what-option-strategies-bet-on/
description: "A table of delta, gamma, theta and vega for 17 common option strategies, computed with the Black–Scholes model, and what each sign means as a bet on direction, the size of moves, time and volatility."
card_image: /images/blog/what-option-strategies-bet-on.jpg
card_alt: "Preview of the chart: profit or loss at expiration against the stock price for a short put, a long straddle, a short iron condor and a long calendar spread"
card_text: "Iron condors, straddles, credit spreads and calendars are usually taught as recipes to memorize. Four signs tell you what any of them is really betting on: direction, big moves, time and volatility. This table gives them for 17 strategies."
card_chips: ["17 strategies", "Black–Scholes", "Interactive chart"]
---

Options strategies have colorful names, from iron condors to strangles, and are usually taught as recipes with payoff diagrams to memorize. There is a simpler way to see what any of them is betting on. Every option position has four main sensitivities, called the Greeks, and their signs answer four plain questions: does the position want the stock to go up or down (delta), does it want big moves or calm (gamma), does it earn or lose money as time passes (theta), and does it want volatility to rise or fall (vega). I computed the four Greeks for 17 common strategies with the standard Black–Scholes model, so the table below can be checked by anyone with an options calculator.

| Strategy | Direction (delta) | Big moves (gamma) | Time passing (theta) | Volatility (vega) |
|---|---|---|---|---|
| Long call | Up | Wants | Loses | Wants higher |
| Short call | Down | Wants calm | Earns | Wants lower |
| Long put | Down | Wants | Loses | Wants higher |
| Short put | Up | Wants calm | Earns | Wants lower |
| Covered call (stock + short call) | Up | Wants calm | Earns | Wants lower |
| Protective put (stock + long put) | Up | Wants | Loses | Wants higher |
| Bull call spread | Up | Wants, a little | Loses, a little | Wants higher, a little |
| Bear put spread | Down | Wants, a little | Loses, a little | Wants higher, a little |
| Bull put spread (credit) | Up | Wants calm, a little | Earns, a little | Wants lower, a little |
| Bear call spread (credit) | Down | Wants calm, a little | Earns, a little | Wants lower, a little |
| Long straddle | Neutral | Wants, strongly | Loses, fast | Wants higher, strongly |
| Short straddle | Neutral | Wants calm, strongly | Earns, fast | Wants lower, strongly |
| Long strangle | Neutral | Wants | Loses | Wants higher |
| Short strangle | Neutral | Wants calm | Earns | Wants lower |
| Short iron condor | Neutral | Wants calm | Earns | Wants lower |
| Short iron butterfly | Neutral | Wants calm, strongly | Earns, fast | Wants lower, strongly |
| Long calendar spread | Neutral | Wants calm, a little | Earns, a little | **Wants higher**, a little |

The examples are for a $100 stock with 20% volatility, options with 30 days left (60 days for the calendar's back month), strikes at $100 for at-the-money legs and $95 or $105 for the outer ones, and wings at $90 and $110. "A little" marks strategies whose Greeks are less than half those of a single at-the-money option, and "strongly" or "fast" those with one and a half times or more. The signs stay the same for other reasonable choices of strikes and dates.

## Three things the table shows

First, earning from time and wanting calm always come together. Every strategy that earns money as time passes is also hurt by big moves, and every strategy that wants big moves pays for it with time decay. An iron condor or a covered call is not free income: it is paid to accept the risk of a large move, and a single large move can take back many weeks of collected premium. The neutral "income" strategies are, at heart, bets that the stock will move less than the option market expects.

Second, many strategies with different names are the same bet in different sizes. A short put, a bull put spread and a covered call all bet on the stock rising or staying put, on calm and on falling volatility; they differ in how much they can lose. A short strangle and a short iron condor are the same bet, except that the condor buys wings to cap the loss.

Third, the long calendar spread is the odd one out. It earns from time like the income strategies, but it gains when volatility rises, because the longer-dated option it owns is more sensitive to volatility than the short-dated option it sold. That makes it a different bet from an iron condor, even though both are "neutral".

<div class="bc" data-chart="line" data-src="{{ '/assets/data/blog/options-payoffs.json' | relative_url }}" data-title="Profit or loss at the front-month expiry, per share, for four strategies"></div>

The chart shows the same idea at expiry. The short put and the iron condor make a small, capped profit over a range of prices and lose more outside it, while the long straddle loses a little if the stock stays near $100 and gains on a large move either way. The calendar spread makes the most if the stock ends near its strike, where the short option expires worthless and the long one is still worth the most.

## How I computed it

The Greeks come from the Black–Scholes formula with a 4% interest rate, computed numerically: delta per $1 move in the stock, gamma per $1 move, theta per calendar day and vega per one point of volatility. The chart values each strategy at the expiry of its front-month options, valuing any longer-dated leg with the same formula and the same volatility, and subtracts the starting cost. Real options have different volatilities at different strikes and dates, which changes the size of the Greeks but not their signs for these strategies.

<p class="blog-note">Not investment advice. Options can lose more than the premium collected.</p>
<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
