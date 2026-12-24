---
preview: 'pre-q-day'
title: "Pre-Q-Day Watch: A Daily Web Tracker for the Post-Quantum Transition After Early AI-Driven Cryptographic Warnings"
collection: publications
category: preprints
permalink: /publication/2026-12-pre-q-day-watch
date: 2026-12-16
last_modified_at: 2026-12-24
venue: 'arXiv:2612.25886'
authors: ['Mengxiao Wang', 'Nitesh Saxena']
arxiv: '2612.25886'
paperurl: 'https://arxiv.org/abs/2612.25886'
pdfurl: 'https://arxiv.org/pdf/2612.25886'
projecturl: 'https://spies-at-tamu.github.io/pre-q-day-watch/'
keywords: 'post-quantum cryptography, Pre-Q-Day, Q-Day, P-256, certificate chains, TLS, web measurement, harvest now decrypt later'
excerpt: 'A public tracker that tests the same 15,103 websites every day for two post-quantum exposures: a classical key exchange and a P-256 key in the certificate chain. On 14 December 2026, 3,307 sites were still on chains that Chrome, Edge and Safari will distrust from 15 March 2027.'
citation: 'Mengxiao Wang and Nitesh Saxena. (2026). &quot;Pre-Q-Day Watch: A Daily Web Tracker for the Post-Quantum Transition After Early AI-Driven Cryptographic Warnings.&quot; <i>arXiv preprint arXiv:2612.25886</i>.'
bibtex: |
  @misc{wang2026preqdaywatch,
    title         = {{Pre-Q-Day Watch}: A Daily Web Tracker for the Post-Quantum Transition After Early {AI}-Driven Cryptographic Warnings},
    author        = {Wang, Mengxiao and Saxena, Nitesh},
    year          = {2026},
    eprint        = {2612.25886},
    archivePrefix = {arXiv},
    primaryClass  = {cs.CR},
    url           = {https://arxiv.org/abs/2612.25886}
  }
---
Websites protect their visitors with two uses of classical public-key cryptography (e.g., RSA or discrete-logarithm-based schemes). For confidentiality, a key exchange feeds into the symmetric-key encryption that hides the traffic, and for authentication, certificate authority (CA) signatures establish the server's identity. An attacker can record this traffic today and, if equipped with a powerful quantum computer in the future, will decrypt it later, and an attacker who breaks one CA key that browsers trust can impersonate any website. After reports of AI-assisted advances in cryptanalysis, the U.S. National Security Agency (NSA) urged an immediate move to post-quantum cryptography. We call this day Pre-Q-Day, a precursor to Q-Day, when quantum computers break classical cryptography. Chrome, Edge and Safari then decided to distrust every chain with a CA key on the P-256 curve from 15 March 2027. However, public post-quantum trackers and measurement studies follow only the key exchange, and on-demand checkers test one site at a time, so no public source counts how many websites are on such chains. In this paper, we present Pre-Q-Day Watch, the first academic web tracker of both exposures. Unlike other trackers, it builds each chain as a browser does, examines every CA key on it, and tests the same 15,103 websites daily. This brief reports its design, implementation and validation against headless Chrome, and a preliminary analysis of its data from 7 December to 14 December. By then, 32.3% of reachable sites still used a classical key exchange, and 3,307 sites, including www.google.com, were still on such chains, a number that fell by only 4 in the first week. Site owners, CAs and browser vendors can now follow both exposures.
