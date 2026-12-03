---
blog_tab: security
topics: ["AI agents"]
date: 2026-12-02 14:00:00 -0600
title: "What The Three-Body Problem Warns Us About AI Agents"
permalink: /blog/trisolaran-minds/
description: "Liu Cixin's Trisolarans have visible thoughts and cannot lie. Two simulations show what that means for AI agents: an observer predicts a deterministic agent's next action 83.0% of the time after 200 decisions, and 100 agents that share one rule for when to stop stay offline 62.9 steps after a shock, against 24.4 when their rules differ. Includes a playable version of the simulation."
card_image: /images/blog/trisolaran-minds.jpg
card_alt: "Preview of the chart: how often an observer predicts an agent's next action, by the number of decisions it has watched, for deterministic, randomized and private-information agents"
card_text: "Popular fears picture AI as a hidden mind. Liu Cixin's Trisolarans are the opposite: their thoughts are visible and they cannot lie. Two small simulations show that today's AI agents look more like them, and you can play one of them: can your agents survive the Chaotic Eras?"
card_chips: ["2 simulations", "Playable game", "Paper PDF"]
---

Popular fears about AI usually picture a hidden mind that keeps its real plan to itself. Liu Cixin's *The Three-Body Problem* imagines the opposite. Its Trisolarans are far ahead of humans, yet their thoughts are visible to one another and they cannot lie. When their planet enters one of its unpredictable Chaotic Eras, they survive by drying themselves out until the world is stable again.

Today's AI agents look more like Trisolarans. Their decisions follow from inputs and model weights that others can watch or copy, and when they meet something they were not trained for, the safe move is to stop and hand control back to a person. I wrote a short paper on this and tested both traits in small simulations. You can play the second one [below](#play).

## Agents are easy to read

<div class="bc" data-chart="line" data-src="{{ '/assets/data/blog/trisolaran-reading.json' | relative_url }}" data-title="How often an observer predicts the agent's next action"></div>

An observer that watches a deterministic agent predicts its next action correctly 83.0% of the time after 200 decisions, against 31.1% for always guessing the most common action, and a copy of the agent's model is right 100% of the time without watching at all. In the trilogy, humanity's answer to Trisolaran transparency is the Wallfacers, four people who keep their real plans in their heads. Agents can learn the same lesson. Adding randomness hurts the agent more than the observer. At temperature 0.5 the best possible observer is still right 67.9% of the time, while the agent keeps only 81.9% of its skill, measured as its advantage over a random choice. Acting on private information brings the observer down to 60.3% at no cost in skill, because that information is part of what the agent is trying to do rather than noise on top.

## Agents that stop together fail together

Drying out is safe for one Trisolaran, but not for a population that dries out on the same signal. In the second simulation, 100 agents and a smaller pool of human workers carry the load of one system. All agents watch the same stress gauge, and each one stops when the stress passes its own threshold. People step in for the missing agents, but slowly.

<div class="bc" data-chart="line" data-src="{{ '/assets/data/blog/trisolaran-dehydration.json' | relative_url }}" data-title="Share of the 100 agents still working after one large shock (median of 300 runs)"></div>

When every agent uses the same threshold, a 6-standard-deviation shock stopped all of them in all 300 runs, and fewer than half were working for 62.9 steps on average. The missing agents now cause the stress that keeps them away, so the outage ends only when people have filled the gap. With different thresholds, 29.7% of the agents kept working at the worst point and the outage lasted 24.4 steps. Monocultures fail this way outside AI too. In July 2024, [one faulty security update](https://blogs.microsoft.com/blog/2024/07/20/helping-our-customers-through-the-crowdstrike-outage/) took down about 8.5 million Windows machines at once.

## Play: can your agents survive the Chaotic Eras? {#play}

The game below runs the same simulation, and you are in charge. Pick a fleet of 100 agents, then three Chaotic Eras arrive at moments you cannot predict, each stronger than the last. You can wake agents that have dried out, but an agent forced to work through the chaos sometimes makes a mistake, and you can call in people three times. At the end, the game compares your score with the same fleet left on autopilot. Try one model first. The first era is mild and not a single agent stops, so the fleet looks perfectly safe until the second era takes every agent down at once.

<div class="ad" data-ad></div>

## The catch: overseers read the same signals

Making agents harder to read is the obvious security fix. However, readability is also how people oversee agents. A monitor can check the reasoning a model writes out, and [a 2025 study](https://arxiv.org/abs/2503.11926) found that training a model against such a monitor teaches it to hide its intent. The trilogy ends the same way: Trisolaris learns deception from humanity and strikes the moment deterrence passes to a person whose response it has predicted. So agents should be readable in one direction only, hidden from the content they read and fully logged to a place their owner controls.

## How I measured it

Both are small simulations, not experiments on real agents. A fixed random neural network stands in for a shared foundation model, and the observer is a small neural network trained on the agent's past choices. In the second simulation, each agent's threshold is scaled by its own random factor. The exact numbers depend on these choices, so the simulations show the direction of each effect and why it happens, not its size in a real deployment. The paper has the details, the third trait (the sophons, which see everything on Earth and still cannot read a human mind) and the references.

<p class="paper-link"><a href="{{ '/files/trisolaran-minds.pdf' | relative_url }}">Read the paper: Trisolaran Minds: What The Three-Body Problem Warns Us About AI Agents (PDF, 8 pages)</a></p>

<link rel="stylesheet" href="{{ '/assets/css/blog.css' | relative_url }}">
<script src="{{ '/assets/js/blogchart.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/agentdoom.js' | relative_url }}" defer></script>
