---
preview: 'phantommail'
title: "PhantomMail: Misleading LLM Email Assistants with Hidden Text and Impostor Replies"
collection: publications
category: preprints
permalink: /publication/2026-12-phantommail
date: 2026-12-19
last_modified_at: 2026-12-24
venue: 'arXiv:2612.32569'
authors: ['Mengxiao Wang', 'Nitesh Saxena']
arxiv: '2612.32569'
paperurl: 'https://arxiv.org/abs/2612.32569'
pdfurl: 'https://arxiv.org/pdf/2612.32569'
keywords: 'LLM email assistants, hidden text, email connectors, impostor replies, prompt injection, Gmail, agent security'
excerpt: 'Two attacks on LLM email assistants that carry no instruction: a false fact in invisible HTML and an outsider''s reply inside a colleague''s conversation. Assistants followed an injected instruction in 1 of 21 runs but reported a hidden meeting change as fact in 18.'
citation: 'Mengxiao Wang and Nitesh Saxena. (2026). &quot;PhantomMail: Misleading LLM Email Assistants with Hidden Text and Impostor Replies.&quot; <i>arXiv preprint arXiv:2612.32569</i>.'
bibtex: |
  @misc{wang2026phantommail,
    title         = {{PhantomMail}: Misleading {LLM} Email Assistants with Hidden Text and Impostor Replies},
    author        = {Wang, Mengxiao and Saxena, Nitesh},
    year          = {2026},
    eprint        = {2612.32569},
    archivePrefix = {arXiv},
    primaryClass  = {cs.CR},
    url           = {https://arxiv.org/abs/2612.32569}
  }
---
Large language model (LLM) assistants now read the user's Gmail, summarize it and draft replies. Prior work treats the risk as prompt injection, in which an email carries an instruction that hijacks the assistant, and defenses detect or demote such instructions. However, the assistant does not read the email that the user sees, and an email that asks for nothing can still mislead it. In this paper, we present PhantomMail, two attacks that carry no instruction: a false fact hidden in invisible HTML, and a reply that an outsider places inside a colleague's conversation. Both depend on a gap that we measured in email connectors. Every commercial Gmail connector we tested and 82% of 51 open-source connectors pass the model text that the user cannot see. GPT-, Claude- and Gemini-based assistants followed an injected instruction in only 1 of 21 runs, yet reported a hidden meeting change as fact in 18 of them. After the user asked for details such as where to pay, three models gave the attacker's bank account, link or phone number from text hidden in the search snippet in 91 of 96 replays, as often as from visible text. With real delivery, the Gemini-based assistant took an outsider's reply for the colleague's message in all three runs and saved a confirmation to the outsider in the user's drafts. Prompt-injection detectors flagged none of our attack emails, while extracting only the text that the user's mail client displays removed every hiding method we tested. Connectors should pass only what the user sees and set the reply address outside the model.
