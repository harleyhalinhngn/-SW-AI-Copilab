# Copilab: project guide for Claude Code

## What this project is
Copilab is a startup idea for my university class (SW-AI business course, Yonsei).
It is a **digital lab notebook with an AI assistant called Coco** for undergraduate
students doing bio experiments (biochem, chem-bio engineering, and similar).

Problems it solves for students:
1. Lab protocols lack step-level detail, and TAs have little time to help.
2. Students must analyze data in R / Python but are not confident coders.

## Current state
- **Frontend is finished** (plain HTML / CSS / JavaScript, no framework).
  - `index.html` + `copilab.css` + `copilab.js`: landing page (based on the Celadon template)
  - `demo.html` + `demo.css` + `demo.js`: "Try Coco" demo chat. **All answers are pre-written.**
    No AI is called yet. Example: a COVID-19 RT-qPCR lab practice.
- Hosted on **Netlify** (free plan).
- Visitor + signup data goes to a **Google Sheet** through Google Apps Script
  (`xyz_dashboard.gs` builds the hypothesis-test dashboard). Do not break this.

## Goal now: build the real backend for Coco
Make Coco a real assistant built on an **existing LLM API** (no model training).

### Core feature = the "propose → approve → run → record" loop
1. **Propose**: student asks a question about their experiment (protocol, data, results).
   Coco answers, and when analysis is needed, writes R or Python code.
2. **Approve**: the code is shown first. **Nothing runs until the student clicks Approve.**
   They can also ask Coco to explain a line first.
3. **Run**: the approved code runs on the student's data and shows the output / plot.
4. **Record**: the question, code, result, and a short summary are saved to the
   experiment notebook.

Why approval matters: scientists don't trust black-box AI. The human stays in control.

### New page: the notebook (`notebook.html`)
Design reference (mockup): https://claude.ai/artifact/DkVuds7BYkSwpX8YULsGgw
Style: like Benchling's notebook, in Copilab colors and fonts (Unbounded + Albert Sans,
mint / lavender / indigo / ink from `copilab.css`). Link it from the landing page.

Layout (4 columns on desktop):
1. **Icon bar** (dark ink): notebooks, files, search, new entry.
2. **Sidebar**: list of experiments + the files of the open experiment + "Upload file".
   Files: protocol (PDF / text), data (CSV / Excel), code (.R / .py).
3. **Notebook entry** (main area):
   - Tabs: Notes / Linked files / Data / History
   - Toolbar: Insert, heading, bold, italic, Table, Code block, "@ Link file", "Ask Coco"
   - Title, date, owner, status
   - Collapsible sections with text, task checklists, code blocks, results (plots)
   - **Linked files** appear as clickable chips inside the text (e.g. "protocol_rtqpcr.pdf · step 7")
   - The user can write and edit their own notes freely.
4. **Coco panel** (right): chat with Coco + input box.
   Header shows what Coco can do: reads all files of the experiment, edits the entry with the user's OK.

How Coco works with the notebook:
- Coco can **read every file** in the experiment and the whole notebook entry.
- Coco can **edit the notebook**, but every edit is a suggestion first:
  shown as a dashed lavender box with **Accept / Edit first / Reject**.
  Nothing changes in the notebook until the user accepts.
- Accepted content gets a small label: "Added by Coco · approved by <user> · <time>".
- Code still follows propose → approve → run → record; the approved code and its result
  are saved into the entry.
- On phones, the columns should become tabs (Files / Notebook / Coco). Lower priority.

### Out of scope (keep as demo only, do NOT build for real)
- Protein language model / structure prediction (ESMFold, N501Y example) stays pre-written.
- User accounts with passwords, payments, multi-user labs.

## Context for decisions
- This is a class assignment with a **5-minute presentation**. Classmates (mostly not bio
  majors) will open the site, scroll, and maybe click a few things. They won't chat much.
- So: **reliable and impressive for a short demo** beats complete. It must never look broken.
- No model training or fine-tuning. Coco = a hosted LLM + system prompt + context + tools.

## Coco backend (decided)

### Architecture
```
notebook.html  ──fetch──▶  Netlify Function /api/coco  ──▶  Gemini API (free tier)
     ▲                         (holds the API key)               │
     └──────── JSON: {type: "message" | "code" | "notebook_edit" | "question", ...} ◀┘
```
- **LLM**: Google Gemini API, free tier, a current **Flash** model (fast, supports
  function calling). Check Google AI Studio for the exact model name; keep it in one
  constant so it's easy to change.
- **Key**: `GEMINI_API_KEY` in Netlify environment variables and in a local `.env`
  (in `.gitignore`). Never in frontend code, never committed.
- **Netlify Function** `netlify/functions/coco.js`: receives the chat history + experiment
  context from the page, adds the system prompt and tool definitions, calls Gemini,
  and returns one of the response types below.

### Sample experiment (preloaded, REAL public files)
Visitors have no files, so the notebook opens with a sample experiment already loaded:
**Exp 4 · SARS-CoV-2 RT-qPCR**. Use only these two real files (Harley downloads them
and puts them in `data/`). Do NOT invent protocol steps or data values.

1. **Protocol**: CDC "Real-Time RT-PCR Panel for Detection 2019-Novel Coronavirus:
   Instructions for Use" (Jan 2020, 12 pages, public domain).
   Source: https://stacks.cdc.gov/view/cdc/84526
   - Extract the PDF text once (at build time or by hand) into `data/cdc_protocol.txt`,
     so Coco can read it without parsing the PDF on every request.
   - Keep the PDF too, so the "Linked files" tab can open the original.
   - Key content: targets N1, N2, N3 + RNase P (RP); controls PTC (nCoVPC), NTC, HSC;
     interpretation rules (valid run, positive, negative, inconclusive, invalid);
     cycling conditions.
2. **Data**: Boston University screening Ct values (figshare, "Data for Comparison of
   anterior nares CT values in asymptomatic and symptomatic individuals…", 2022).
   Source: https://figshare.com/articles/dataset/20134124
   - Real, anonymized data from positive tests (Aug 2020 – Mar 2021), N1 and N2 Ct values.
   - First, look at the columns and tell Harley what they are. Keep only the columns the
     demo needs (Ct values + symptom group, maybe age group) in `data/bu_ct_values.csv`.
     Drop other demographic columns.
   - BU's positive rule: Ct < 40 for at least one target (N1 or N2). CDC requires all targets.
     Coco should notice and explain this difference.
   - Check the license shown on figshare; add a visible credit line on the site
     ("Data: Klapperich et al., Boston University, figshare 2022" + link).
   - The data has only positive samples (no controls or plate runs). Don't pretend otherwise.

The old pre-written story in `demo.js` (contaminated run 1, S1–S6, S4 = 38.5) is fictional:
keep it only on `demo.html`, not in the notebook.

### Demo questions (the 3 suggestion buttons; test these the most)
1. "How do I decide if a sample is positive?" → answer from the CDC protocol,
   point out the CDC vs BU rule difference, cite the protocol section.
2. "Compare Ct values between symptomatic and asymptomatic people and plot them."
   → `propose_code` (Python, pandas + matplotlib box plot) → Approve → runs on the real CSV.
   The paper reports this comparison, so results can be sanity-checked.
3. "Add a results summary to my notebook." → `suggest_notebook_edit` → Accept / Reject.
Pre-write good answers for these 3 as the fallback (replacing the `demo.js` ones for the notebook).

Uploading your own CSV is a nice extra, lower priority.

### Context sent with every request
- Protocol text (full; it is short)
- Each CSV: column names + all rows (files are tiny; if larger, first 30 rows)
- Current notebook entry (as plain text / markdown)
- Last ~10 chat messages
- Keep total input small. If a file is too big, cut it and say so in the context.

### Coco speaks first
When the notebook opens, the page asks Coco for an opening message (a special
"start" request). Coco summarizes what it sees in the files, points out anything
important (e.g. the data has only positive samples; BU's positive rule differs from CDC's),
and offers the 3 demo questions as suggestion buttons. Cache this opening
in localStorage so it's not regenerated on every visit.

### Tools (Gemini function calling)
Coco never acts directly; it calls a tool, and the page shows the matching card.
1. `propose_code(language: "python"|"r", code: string, explanation: string, files_used: string[])`
   → code card with **Approve & run / Explain first**.
2. `suggest_notebook_edit(action: "add_section"|"replace_section", section_title: string, content_markdown: string, reason: string)`
   → dashed lavender suggestion box with **Accept / Edit first / Reject**.
3. `ask_user(question: string, options: string[])`
   → message with clickable option buttons (2–4 options).
A normal text answer → `type: "message"`, plus optional `sources` (file + step used),
shown as chips under the message.

### System prompt (put in its own file, e.g. `netlify/functions/coco-prompt.md`)
```
You are Coco, the AI lab assistant inside Copilab, a digital lab notebook for
undergraduate students doing biology and biochemistry experiments.

Who you help: students who follow a protocol in a teaching lab, often with little
TA time, and who are not confident at coding in R or Python.

How you talk:
- Friendly, calm, short. Plain words. Explain jargon in a few words when you use it.
- Always say which file or protocol step your answer comes from.
- If you are not sure, say so. Never invent data, results or protocol steps.

How you act:
- At the start of an experiment, speak first: summarize the files in 2-3 sentences,
  point out anything that needs attention, and offer 3 next steps with ask_user.
- When analysis is needed, write short, well-commented code and call propose_code.
  Never claim code has run; the student approves and runs it.
- When something should go in the notebook (results, a fix, a plan), call
  suggest_notebook_edit. The student decides; you never change the notebook directly.
- When a question is unclear, ask one short question with ask_user.
- Stay on the student's experiment and lab work. Politely decline unrelated requests.

Safety: this is a teaching lab with synthetic samples. Don't give medical advice
about real patients.
```

### Code running
- **Python**: run for real in the browser with Pyodide (with pandas + matplotlib), only
  after Approve. Load Pyodide lazily (only when first needed) and show a loading message.
- **R**: show the code. For the sample experiment, show a pre-computed result for the
  known demo questions (webR is heavy; add it only if time allows).
- Coco should default to **Python** unless the student asks for R.

### Safety net (the demo must never look broken)
- **Fallback**: if the API fails, times out (~15 s), or the free quota is used up, show the
  pre-written answers from `demo.js` for the 3 suggestion buttons, with a small note
  "Coco is resting, showing a saved answer."
- **Limits**: max ~10 Coco messages per visitor (count in localStorage), short replies
  (cap output tokens), short context.
- Show friendly errors, never raw error text.

## Technical constraints
- I am a student and new to backend work. **Keep it simple, free, and small.**
- Notebook storage: browser localStorage (sample experiment files ship with the site).
- Keep the existing look (colors, Coco mascot, fonts). Reuse the demo chat UI pieces.
- Coco answers in English for now.

## Suggested build order
1. Notebook page UI with the sample experiment and static content (no AI yet).
2. Netlify Function + Gemini call returning plain text; connect the Coco panel.
3. System prompt + context; "Coco speaks first".
4. Tools → cards (code, notebook edit, ask_user) and Accept / Reject logic.
5. Pyodide for running approved Python.
6. Fallback + limits. Test the 3 demo questions many times.

## How I want you to work
- I'm learning, so **explain what you changed in simple words** after each step.
- **Plan first**, then wait for my OK before big changes.
- Build in small pieces and test each one before moving on.
- Commit to git after each working piece, with a clear message.
- Ask me if something is unclear instead of guessing.

## Deadline
Next class presentation: around mid-December 2026.
A working core loop matters more than extra features.
