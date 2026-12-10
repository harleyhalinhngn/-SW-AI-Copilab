/*
  Copilab notebook page (build step 1).
  - Loads the 2 real sample files from data/ and shows them.
  - Tabs, file viewer, clickable file chips, editable notes saved in this browser.
  - Coco panel sends questions to /api/coco (Netlify Function -> Gemini). Step 2: plain text only.
  Nothing here invents data: every number shown is counted from data/bu_ct_values.csv.
*/
(function () {
    "use strict";

    /* ---------- the sample experiment's files ---------- */
    var FILES = {
        protocol: {
            name: "cdc_protocol.pdf",
            type: "pdf",
            text: "data/cdc_protocol.txt",      /* text extracted from the PDF, for reading + for Coco */
            original: "data/cdc_84526_DS1.pdf",
            about: "CDC, \"Real-Time RT-PCR Panel for Detection 2019-Novel Coronavirus: Instructions for Use\" (effective 24 Jan 2020, 12 pages, public domain).",
            source: "https://stacks.cdc.gov/view/cdc/84526"
        },
        data: {
            name: "bu_ct_values.csv",
            type: "csv",
            text: "data/bu_ct_values.csv",
            about: "Real, anonymized Ct values from Boston University's campus screening (Aug 2020 to Mar 2021). Positive tests only.",
            source: "https://figshare.com/articles/dataset/20134124"
        }
    };
    var CREDITS =
        'Protocol: <a href="https://stacks.cdc.gov/view/cdc/84526" target="_blank" rel="noopener">CDC 2019-nCoV rRT-PCR Panel, Instructions for Use (2020)</a>, public domain. ' +
        'Data: <a href="https://figshare.com/articles/dataset/20134124" target="_blank" rel="noopener">Klapperich et al., Boston University, figshare 2022</a>, ' +
        '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. ' +
        'Columns were cut down and blank rows removed; Ct values are unchanged.';

    /* what each column of bu_ct_values.csv means (shown in the Data tab) */
    var COLUMNS = {
        id: "Anonymous sample code from the study (BUP = BU positive).",
        N1: "Ct for the N1 virus target. ND = not detected.",
        N2: "Ct for the N2 virus target. ND = not detected.",
        RP: "Ct for RNase P, a human gene: checks the swab had enough cells.",
        symptoms: "\"yes\" = had symptoms, \"no\" = no symptoms (from the study's Asymptomatic? column).",
        n_symptoms: "How many of the 14 listed symptoms the person reported.",
        age: "Age in years."
    };

    var STORE_KEY = "copilab.exp4.entry.v1";
    var HIST_KEY = "copilab.exp4.history.v1";

    var $ = function (id) { return document.getElementById(id); };
    var loaded = {};          /* file key -> text */
    var csvRows = null;       /* parsed data rows */

    /* ---------- small helpers ---------- */
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function load(key) {
        if (loaded[key] != null) return Promise.resolve(loaded[key]);
        /* data/sample-files.js has a copy of the files, so the page works even from file:// */
        var bundled = window.COPILAB_SAMPLE_FILES && window.COPILAB_SAMPLE_FILES[FILES[key].text];
        if (bundled) { loaded[key] = bundled; return Promise.resolve(bundled); }
        return fetch(FILES[key].text).then(function (r) {
            if (!r.ok) throw new Error(r.status);
            return r.text();
        }).then(function (t) { loaded[key] = t; return t; });
    }
    function parseCsv(text) {
        /* the cleaned file has no quoted commas, so a simple split is enough */
        var lines = text.trim().split(/\r?\n/);
        var head = lines.shift().split(",");
        return { head: head, rows: lines.map(function (l) { return l.split(","); }) };
    }
    function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }

    /* ---------- event log (track.js); never sends what the student types ---------- */
    function T(event, detail) {
        try { if (window.CopilabTrack) window.CopilabTrack.track(event, detail); } catch (e) { }
    }

    /* ---------- tabs ---------- */
    function showTab(name) {
        document.querySelectorAll(".tab").forEach(function (t) { t.classList.toggle("on", t.dataset.tab === name); });
        document.querySelectorAll(".pane").forEach(function (p) { p.classList.toggle("on", p.id === "pane-" + name); });
        document.querySelectorAll(".ib-btn[data-go]").forEach(function (b) { b.classList.toggle("on", b.dataset.go === name); });
        if (name === "history") renderHistory();
    }
    document.querySelectorAll(".tab").forEach(function (t) {
        t.addEventListener("click", function () { showTab(t.dataset.tab); T("tab_switch", t.dataset.tab); });
    });
    document.querySelectorAll(".ib-btn[data-go]").forEach(function (b) {
        b.addEventListener("click", function () { showTab(b.dataset.go); T("tab_switch", b.dataset.go); });
    });

    /* ---------- sidebar + linked files ---------- */
    function renderFileLists() {
        var sb = $("sb-files");
        var lf = $("lf-list");
        Object.keys(FILES).forEach(function (k) {
            var f = FILES[k];
            var li = document.createElement("li");
            li.innerHTML = '<button type="button" data-file="' + k + '"><span class="ftype ' + f.type + '">' + f.type + "</span>" + esc(f.name) + "</button>";
            sb.appendChild(li);

            var card = document.createElement("div");
            card.className = "lf-card";
            card.innerHTML =
                '<span class="ftype ' + f.type + '">' + f.type + "</span>" +
                "<div><b>" + esc(f.name) + "</b><p>" + esc(f.about) + '</p><div class="lf-actions">' +
                '<button type="button" class="btn-ghost" data-file="' + k + '">Open here</button>' +
                (f.original ? '<a class="btn-ghost" href="' + f.original + '" target="_blank" rel="noopener">Open original PDF</a>' : "") +
                '<a class="btn-ghost" href="' + f.source + '" target="_blank" rel="noopener">Source</a>' +
                "</div></div>";
            lf.appendChild(card);
        });
        $("credits").innerHTML = CREDITS;
        $("doc-credits").innerHTML = CREDITS;
    }

    /* one click handler for every element with data-file (sidebar, cards, chips) */
    document.addEventListener("click", function (e) {
        var el = e.target.closest("[data-file]");
        if (!el) return;
        e.preventDefault();
        openFile(el.dataset.file, el.dataset.find);
        T("file_open", el.dataset.file + (el.dataset.find ? " · chip" : ""));
    });

    /* ---------- file viewer (Data tab) ---------- */
    function openFile(key, find) {
        showTab("data");
        document.querySelectorAll(".sb-files button").forEach(function (b) { b.classList.toggle("on", b.dataset.file === key); });
        var v = $("viewer");
        v.innerHTML = '<p class="muted">Loading ' + esc(FILES[key].name) + "&hellip;</p>";
        load(key).then(function (text) {
            if (key === "data") renderData(text); else renderProtocol(text, find);
        }).catch(function () {
            v.innerHTML = '<p class="muted">Could not load this file. If you opened the page by double-clicking it, open it through the website (or a local server) instead.</p>';
        });
    }

    /* where is a section in the protocol? Prefer a line that is just the heading
       (the table of contents line has dots and a page number), else the first match */
    function findHeading(text, find) {
        var low = text.toLowerCase(), f = find.toLowerCase().trim(), pos = 0, first = -1;
        if (!f) return -1;
        while ((pos = low.indexOf(f, pos)) >= 0) {
            if (first < 0) first = pos;
            var ls = low.lastIndexOf("\n", pos) + 1, le = low.indexOf("\n", pos);
            if (low.slice(ls, le < 0 ? undefined : le).trim() === f) return pos;
            pos += f.length;
        }
        return first;
    }

    function renderProtocol(text, find) {
        var f = FILES.protocol;
        var body = esc(text);
        var at = find ? findHeading(text, find) : -1;
        if (at >= 0) {
            body = esc(text.slice(0, at)) + '<mark id="find-hit">' + esc(text.substr(at, find.length)) + "</mark>" + esc(text.slice(at + find.length));
        }
        $("viewer").innerHTML =
            '<div class="v-head"><h2>' + esc(f.name) + '</h2><a class="btn-ghost" href="' + f.original + '" target="_blank" rel="noopener">Open original PDF</a></div>' +
            '<p class="v-sub">Text extracted from the PDF so Coco can read it. ' + esc(f.about) + "</p>" +
            '<pre class="protocol-text">' + body + "</pre>";
        var hit = $("find-hit");
        if (hit) hit.scrollIntoView({ block: "center" });
        else $("pane-data").scrollTop = 0;
    }

    function renderData(text) {
        var csv = parseCsv(text);
        csvRows = csv.rows;
        var h = csv.head;
        var ix = function (name) { return h.indexOf(name); };

        /* counts, straight from the file */
        var n = csv.rows.length;
        var sym = { yes: 0, no: 0, blank: 0 };
        var nd = { N1: 0, N2: 0 };
        csv.rows.forEach(function (r) {
            var s = r[ix("symptoms")];
            if (s === "yes") sym.yes++; else if (s === "no") sym.no++; else sym.blank++;
            if (r[ix("N1")] === "ND") nd.N1++;
            if (r[ix("N2")] === "ND") nd.N2++;
        });
        function range(col) {
            var vals = csv.rows.map(function (r) { return num(r[ix(col)]); }).filter(function (x) { return x !== null; });
            return Math.min.apply(null, vals).toFixed(1) + " to " + Math.max.apply(null, vals).toFixed(1);
        }

        var stats =
            '<div class="stats">' +
            '<div class="stat"><b>' + n + "</b><span>people (all tested positive)</span></div>" +
            '<div class="stat"><b>' + sym.yes + "</b><span>had symptoms</span></div>" +
            '<div class="stat"><b>' + sym.no + "</b><span>no symptoms" + (sym.blank ? " (" + sym.blank + " not recorded)" : "") + "</span></div>" +
            '<div class="stat"><b>' + nd.N1 + " / " + nd.N2 + "</b><span>N1 / N2 not detected (ND)</span></div>" +
            "</div>";

        var cols = '<table class="cols"><tr><th>Column</th><th>Meaning</th><th>Values</th></tr>' +
            h.map(function (c) {
                var extra = (c === "N1" || c === "N2" || c === "RP") ? "Ct " + range(c) : "";
                return "<tr><td><code>" + esc(c) + "</code></td><td>" + esc(COLUMNS[c] || "") + "</td><td>" + extra + "</td></tr>";
            }).join("") + "</table>";

        var SHOW = 100;
        var table = '<div class="table-wrap"><table><thead><tr>' +
            h.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") +
            "</tr></thead><tbody>" +
            csv.rows.slice(0, SHOW).map(function (r) {
                return "<tr>" + r.map(function (v) {
                    return v === "ND" ? '<td class="nd">ND</td>' : "<td>" + esc(v) + "</td>";
                }).join("") + "</tr>";
            }).join("") +
            "</tbody></table></div>";

        $("viewer").innerHTML =
            '<div class="v-head"><h2>' + esc(FILES.data.name) + "</h2></div>" +
            '<p class="v-sub">' + esc(FILES.data.about) + "</p>" +
            stats + cols +
            '<p class="v-sub">First ' + Math.min(SHOW, n) + " of " + n + " rows:</p>" + table +
            '<p class="credits" style="margin-top:14px">' + CREDITS + "</p>";
        $("pane-data").scrollTop = 0;
    }

    /* ---------- editable notes, saved in this browser ---------- */
    var docBody = $("doc-body");
    var ORIGINAL = docBody.innerHTML;
    var saveTimer = null;

    function history() {
        try { return JSON.parse(localStorage.getItem(HIST_KEY)) || []; } catch (e) { return []; }
    }
    function addHistory(text) {
        var h = history();
        var last = h[h.length - 1];
        /* merge repeated "edited" events within 5 minutes so the list stays short */
        if (last && last.text === text && Date.now() - last.t < 5 * 60 * 1000) last.t = Date.now();
        else h.push({ t: Date.now(), text: text });
        try { localStorage.setItem(HIST_KEY, JSON.stringify(h.slice(-50))); } catch (e) { }
    }
    function renderHistory() {
        var h = history().slice().reverse();
        $("hist").innerHTML = h.length ? h.map(function (x) {
            var d = new Date(x.t);
            return "<li><time>" + d.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) + "</time>" + esc(x.text) + "</li>";
        }).join("") : '<li class="muted">No changes yet. Edits you make in Notes show up here.</li>';
    }

    function saveNow() {
        /* keep checkbox state: copy .checked into the HTML attribute before saving */
        docBody.querySelectorAll('input[type="checkbox"]').forEach(function (c) {
            if (c.checked) c.setAttribute("checked", ""); else c.removeAttribute("checked");
        });
        try {
            localStorage.setItem(STORE_KEY, docBody.innerHTML);
            $("saved-state").textContent = "Saved · just now";
        } catch (e) {
            $("saved-state").textContent = "Not saved (browser storage is off)";
        }
    }
    function changed(what) {
        $("saved-state").textContent = "Saving…";
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () { saveNow(); addHistory(what || "You edited the notes"); }, 600);
    }

    var saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch (e) { }
    if (saved) docBody.innerHTML = saved;
    else addHistory("Entry created with the sample experiment");

    docBody.addEventListener("input", function () { changed(); });
    docBody.addEventListener("change", function (e) {
        if (e.target.type === "checkbox") changed("You " + (e.target.checked ? "checked" : "unchecked") + " a task");
    });

    $("reset-entry").addEventListener("click", function () {
        docBody.innerHTML = ORIGINAL;
        try { localStorage.removeItem(STORE_KEY); } catch (e) { }
        addHistory("Entry reset to the original");
        $("saved-state").textContent = "Saved";
        renderHistory();
    });

    /* ---------- toolbar ---------- */
    var lastRange = null;
    document.addEventListener("selectionchange", function () {
        var s = window.getSelection();
        if (s.rangeCount && docBody.contains(s.anchorNode)) lastRange = s.getRangeAt(0).cloneRange();
    });
    function restoreSelection() {
        docBody.focus();
        if (lastRange) {
            var s = window.getSelection();
            s.removeAllRanges();
            s.addRange(lastRange);
        }
    }
    function insertHtml(html) {
        restoreSelection();
        document.execCommand("insertHTML", false, html);
        changed();
    }

    var linkMenu = $("link-menu");
    linkMenu.innerHTML = Object.keys(FILES).map(function (k) {
        return '<button type="button" data-insert="' + k + '">' + esc(FILES[k].name) + "</button>";
    }).join("");
    linkMenu.addEventListener("click", function (e) {
        var b = e.target.closest("[data-insert]");
        if (!b) return;
        e.stopPropagation();
        linkMenu.hidden = true;
        var k = b.dataset.insert;
        insertHtml('<span class="fchip" contenteditable="false" data-file="' + k + '">' + esc(FILES[k].name) + "</span>&nbsp;");
    });

    $("toolbar").addEventListener("mousedown", function (e) {
        if (e.target.closest("button")) e.preventDefault();   /* keep the text cursor in the notes */
    });
    $("toolbar").addEventListener("click", function (e) {
        var b = e.target.closest("button[data-cmd]");
        if (!b) return;
        var cmd = b.dataset.cmd;
        if (cmd === "link") { linkMenu.hidden = !linkMenu.hidden; return; }
        linkMenu.hidden = true;
        if (cmd === "coco") { $("cp-q").focus(); return; }
        restoreSelection();
        if (cmd === "bold" || cmd === "italic") { document.execCommand(cmd); changed(); }
        else if (cmd === "h") { document.execCommand("formatBlock", false, "h3"); changed(); }
        else if (cmd === "table") insertHtml("<table><tr><th>Sample</th><th>Ct</th><th>Note</th></tr><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></table><p></p>");
        else if (cmd === "code") insertHtml("<pre># code</pre><p></p>");
    });
    document.addEventListener("click", function (e) {
        if (!e.target.closest(".tb-wrap")) linkMenu.hidden = true;
    });

    /* ---------- Coco panel (step 2: plain text answers from /api/coco) ---------- */
    var DEMO_QUESTIONS = [
        "How do I decide if a sample is positive?",
        "Compare Ct values between symptomatic and asymptomatic people. Is the difference significant?",
        "Add a results summary to my notebook."
    ];
    var log = $("cp-log");
    /* tiny, safe formatter for Coco's replies: escape everything first, then allow
       **bold**, *italic*, `code` and "- " bullets */
    function simpleMarkdown(text) {
        return esc(text)
            .replace(/^[ \t]*[-*] /gm, "• ")
            .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>")
            .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<i>$2</i>")
            .replace(/`([^`\n]+)`/g, "<code>$1</code>")
            .replace(/\n{3,}/g, "\n\n")
            .trim();
    }
    function addMsg(cls, text) {
        var d = document.createElement("div");
        d.className = "msg m-" + cls;   /* "m-" prefix: copilab.css already uses .coco and .note */
        if (cls === "coco") d.innerHTML = simpleMarkdown(text);
        else d.textContent = text;     /* user text is never inserted as HTML */
        log.appendChild(d);
        log.scrollTop = log.scrollHeight;
        return d;
    }
    /* "where this came from" chips under a Coco answer; a click opens the file there */
    function addSources(msgEl, sources) {
        if (!Array.isArray(sources) || !sources.length) return;
        var row = document.createElement("div");
        row.className = "msg-src";
        sources.forEach(function (s) {
            if (!s || !FILES[s.file]) return;
            var b = document.createElement("button");
            b.type = "button";
            b.className = "fchip";
            b.dataset.file = s.file;
            if (s.section) b.dataset.find = s.section;
            b.textContent = FILES[s.file].name + (s.section ? " · " + s.section : "");
            row.appendChild(b);
        });
        if (row.children.length) msgEl.appendChild(row);
    }
    function notesText() {
        return (docBody.innerText || docBody.textContent || "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 4000);
    }
    /* ---- talking to the Coco function (/api/coco) ---- */
    var chat = [];            /* {role: "user" | "coco", text} sent to the function */
    var busy = false;
    var COCO_TIMEOUT = 15000; /* ms */

    function typingRow() {
        var d = document.createElement("div");
        d.className = "msg m-coco m-typing";
        d.setAttribute("aria-label", "Coco is typing");
        d.innerHTML = "<span></span><span></span><span></span>";
        log.appendChild(d);
        log.scrollTop = log.scrollHeight;
        return d;
    }
    function setBusy(v) {
        busy = v;
        $("cp-q").disabled = v;
        document.querySelectorAll("#cp-chips button, #cp-form button").forEach(function (b) { b.disabled = v; });
    }

    /* q = what the chat shows; sendText (optional) = a longer version sent to Coco;
       kind = a short label for the event log (demo1-3, typed, explain, fix, option) */
    function ask(q, sendText, kind) {
        if (busy || !q) return;
        T("coco_chat", kind || "other");
        if (location.protocol !== "file:") loadPython().catch(function () { });   /* warm up Python + scipy while Coco thinks */
        var hint = log.querySelector(".cp-empty");
        if (hint) hint.remove();
        addMsg("me", q);
        chat.push({ role: "user", text: sendText || q });
        setBusy(true);
        var dots = typingRow();

        /* no live Coco here: opened by double-click (no server), or today's limit is used up */
        var offline = location.protocol === "file:";
        if (offline || !underLimit()) {
            setTimeout(function () {
                dots.remove();
                var why = offline
                    ? "Coco only answers live on the website."
                    : "You've used today's " + DAILY_LIMIT + " live Coco messages for this demo.";
                if (!useSaved(q, why)) {
                    chat.pop();
                    addMsg("note", why + " Try one of the 3 suggestion buttons: they always work.");
                }
                setBusy(false);
            }, 500);
            return;
        }
        countMessage();

        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, COCO_TIMEOUT);
        fetch("/api/coco", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: chat, notes: notesText() }),
            signal: ctrl.signal
        }).then(function (r) {
            return r.json().catch(function () { return {}; });
        }).then(function (data) {
            var actions = (data && Array.isArray(data.actions)) ? data.actions : [];
            if (data && data.type === "message" && (data.text || actions.length)) {
                dots.remove();
                showReply(data, q);
            } else {
                if (data && data.why) console.warn("Coco could not answer:", data.why);   /* for debugging */
                throw new Error("no answer");
            }
        }).catch(function () {
            if (dots.parentNode) dots.remove();
            if (useSaved(q, "Coco is resting, showing a saved answer.")) return;
            chat.pop();   /* forget the question so a retry starts clean */
            addMsg("note", "Coco is resting right now. Please try again in a moment, or use one of the 3 suggestion buttons.");
        }).then(function () {
            clearTimeout(timer);
            setBusy(false);
            $("cp-q").focus();
        });
    }

    /* show one answer from Coco: text + source chips + cards */
    function showReply(data, q) {
        var actions = Array.isArray(data.actions) ? data.actions : [];
        if (data.text) {
            var m = addMsg("coco", data.text);
            addSources(m, data.sources);
            /* Coco points to the Protein Discovery preview for structure questions: add a button to open it */
            if (/protein discovery/i.test(data.text)) {
                var pb = btn("🔒 Open the Protein Discovery preview", "c-btn", function () { openProtein("chip"); });
                pb.classList.add("pp-open");
                m.appendChild(pb);
            }
        }
        /* cards; each returns a short text so Coco remembers what it suggested */
        var memory = data.text || "";
        actions.forEach(function (a) { memory += "\n" + showAction(a, q); });
        chat.push({ role: "coco", text: memory.trim() });
    }

    /* =====================================================================
       Step 6: safety net
       - a daily limit of live Coco messages per browser (protects the free quota);
         open notebook.html?presenter once to switch the limit off in that browser
       - saved answers for the 3 demo buttons, used when Gemini can't answer.
         They contain no invented numbers: Q3's numbers are counted from the CSV here.
       ===================================================================== */
    var DAILY_LIMIT = 10;
    var COUNT_KEY = "copilab.cocoCount";
    var PRESENTER_KEY = "copilab.presenter";
    try {
        if (/[?&]presenter\b/.test(location.search)) localStorage.setItem(PRESENTER_KEY, "1");
        if (/[?&]visitor\b/.test(location.search)) localStorage.removeItem(PRESENTER_KEY);
    } catch (e) { }
    function today() { return new Date().toISOString().slice(0, 10); }
    function usage() {
        try {
            var u = JSON.parse(localStorage.getItem(COUNT_KEY));
            if (u && u.day === today()) return u;
        } catch (e) { }
        return { day: today(), n: 0 };
    }
    function underLimit() {
        try { if (localStorage.getItem(PRESENTER_KEY) === "1") return true; } catch (e) { }
        return usage().n < DAILY_LIMIT;
    }
    function countMessage() {
        var u = usage();
        u.n++;
        try { localStorage.setItem(COUNT_KEY, JSON.stringify(u)); } catch (e) { }
    }

    /* Q2: box plots + Mann-Whitney U test (scipy). Its output on bu_ct_values.csv is in SAVED_Q2 below. */
    var SAVED_CODE = [
        "import pandas as pd",
        "import matplotlib.pyplot as plt",
        "from scipy.stats import mannwhitneyu",
        "",
        "# Load the data. \"ND\" (not detected) becomes an empty value",
        "df = pd.read_csv(\"bu_ct_values.csv\")",
        "for col in [\"N1\", \"N2\"]:",
        "    df[col] = pd.to_numeric(df[col], errors=\"coerce\")",
        "df = df[df[\"symptoms\"].isin([\"yes\", \"no\"])]   # symptom status known",
        "",
        "fig, axes = plt.subplots(1, 2, figsize=(9, 4), sharey=True)",
        "for ax, col in zip(axes, [\"N1\", \"N2\"]):",
        "    yes = df.loc[df[\"symptoms\"] == \"yes\", col].dropna()",
        "    no = df.loc[df[\"symptoms\"] == \"no\", col].dropna()",
        "    # Mann-Whitney U: do the two groups' Ct values differ?",
        "    u, p = mannwhitneyu(yes, no, alternative=\"two-sided\")",
        "    print(f\"{col}: median {yes.median():.1f} (symptoms, n={len(yes)}) \"",
        "          f\"vs {no.median():.1f} (no symptoms, n={len(no)}), U={u:.0f}, p={p:.1e}\")",
        "    ax.boxplot([yes, no], tick_labels=[\"Symptoms\", \"No symptoms\"])",
        "    ax.set_title(f\"{col} Ct (p = {p:.1e})\")",
        "axes[0].set_ylabel(\"Ct value (lower = more virus)\")",
        "fig.suptitle(\"Ct values: with vs without symptoms\")",
        "plt.tight_layout()"
    ].join("\n");

    /* Q2's saved text. The numbers are the real output of SAVED_CODE on data/bu_ct_values.csv
       (pandas 3 + scipy 1.18; rerun the code if the CSV ever changes):
         N1: median 24.5 (symptoms, n=1234) vs 29.7 (no symptoms, n=320), U=141878, p=8.0e-15
         N2: median 24.4 (symptoms, n=1212) vs 29.9 (no symptoms, n=293), U=125410, p=5.7e-15 */
    var SAVED_Q2 =
        "This code draws box plots and runs a **Mann-Whitney U test** for N1 and N2. I used this test because Ct values are not bell-shaped, and it compares the two groups by rank. Click **Approve & run** to check it yourself.\n" +
        "What it gives on bu_ct_values.csv:\n" +
        "- **N1:** median Ct **24.5** with symptoms (1,234 people) vs **29.7** without (320), p = 8.0e-15\n" +
        "- **N2:** median Ct **24.4** (1,212) vs **29.9** (293), p = 5.7e-15\n" +
        "**What the p-value means:** if the two groups really had the same Ct values, a gap this big would almost never happen by luck (about 1 in 100 trillion). So yes, the difference is **significant** (p < 0.05). People with symptoms had about 5 cycles lower Ct, which means much more virus (each cycle is roughly 2x).";

    function median(xs) {
        var a = xs.slice().sort(function (x, y) { return x - y; });
        var m = Math.floor(a.length / 2);
        return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
    }
    /* Q3: real numbers, counted from bu_ct_values.csv in the browser */
    function savedSummary() {
        var csv = parseCsv(loaded.data);
        var h = csv.head, iS = h.indexOf("symptoms"), i1 = h.indexOf("N1"), i2 = h.indexOf("N2");
        var g = { yes: { N1: [], N2: [] }, no: { N1: [], N2: [] } };
        csv.rows.forEach(function (r) {
            var grp = g[r[iS]];
            if (!grp) return;
            if (num(r[i1]) !== null) grp.N1.push(num(r[i1]));
            if (num(r[i2]) !== null) grp.N2.push(num(r[i2]));
        });
        var n = csv.rows.length, ny = csv.rows.filter(function (r) { return r[iS] === "yes"; }).length,
            nn = csv.rows.filter(function (r) { return r[iS] === "no"; }).length;
        var f = function (x) { return x.toFixed(1); };
        return [
            "- Data: " + n.toLocaleString("en-US") + " positive tests from Boston University's screening (bu_ct_values.csv): " + ny + " people with symptoms, " + nn + " without.",
            "- Median N1 Ct: **" + f(median(g.yes.N1)) + "** with symptoms vs **" + f(median(g.no.N1)) + "** without. Median N2 Ct: **" + f(median(g.yes.N2)) + "** vs **" + f(median(g.no.N2)) + "**.",
            "- A lower Ct means more virus, so people with symptoms carried more virus. This matches the direction reported in the BU paper (Klapperich et al., 2022).",
            "- Note: BU called a test positive if N1 **or** N2 had Ct under 40. The CDC protocol needs **all** targets, so the two rules are not the same."
        ].join("\n");
    }

    function savedAnswer(q) {
        var i = DEMO_QUESTIONS.indexOf(q);
        if (i === 0) return {
            text: "There are two rules here, and they are not the same:\n" +
                "- **CDC protocol (Jan 2020):** a sample is positive only if **all** virus markers (N1, N2, N3) cross the threshold line. If only one or two do, the result is *inconclusive* and the sample is tested again. RP (the human control gene) should be positive at or before 35 cycles, and the run has 45 cycles.\n" +
                "- **BU screening:** a sample was positive if **N1 or N2** had Ct under 40 (Klapperich et al., 2022). The BU data has no N3.\n" +
                "In bu_ct_values.csv, 1,413 of the 1,633 positives have both N1 and N2 under 40. The rest were called positive with only one target.",
            sources: [{ file: "protocol", section: "Interpreting Test Results" }, { file: "data", section: "" }],
            actions: []
        };
        if (i === 1) return {
            text: SAVED_Q2,
            sources: [{ file: "data", section: "" }],
            actions: [{ type: "code", language: "python", code: SAVED_CODE, explanation: "Box plots of N1 and N2 Ct for people with vs without symptoms, plus a Mann-Whitney U test (scipy) for each target.", files_used: ["bu_ct_values.csv"] }]
        };
        if (i === 2 && loaded.data) return {
            text: "I wrote a results summary from the data. It's waiting in your notebook: accept, edit or reject it.",
            sources: [{ file: "data", section: "" }],
            actions: [{ type: "notebook_edit", action: "replace_section", section_title: "Part 3: Results", content_markdown: savedSummary(), reason: "You asked for a results summary." }]
        };
        return null;
    }
    /* show a saved answer if this is a demo question; returns false if there is none */
    function useSaved(q, note) {
        var data = savedAnswer(q);
        if (!data) return false;
        addMsg("note", note);
        showReply(data, q);
        return true;
    }

    /* =====================================================================
       Step 4-5: Coco's cards
       - code card: Explain first / Approve & run (Python runs in the browser
         with Pyodide) / Save to notebook
       - notebook edit box: Accept / Edit first / Reject
       - question: answer buttons
       Nothing runs and nothing changes in the notes until the student clicks.
       ===================================================================== */
    var USER_NAME = "Harley";
    var PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

    function timeNow() {
        return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }
    function btn(label, cls, onClick) {
        var b = el("button", cls, label);
        b.type = "button";
        b.addEventListener("click", onClick);
        return b;
    }
    /* small markdown -> HTML for notebook text (escaped first, so it's safe) */
    function mdToHtml(md) {
        var out = [], list = false;
        String(md).replace(/\r/g, "").split("\n").forEach(function (line) {
            var t = line.trim();
            var inline = function (x) {
                return esc(x).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
                    .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<i>$2</i>")
                    .replace(/`([^`]+)`/g, "<code>$1</code>");
            };
            if (/^[-*] /.test(t)) {
                if (!list) { out.push("<ul>"); list = true; }
                out.push("<li>" + inline(t.slice(2)) + "</li>");
                return;
            }
            if (list) { out.push("</ul>"); list = false; }
            if (!t) return;
            if (/^#{1,6} /.test(t)) out.push("<h3>" + inline(t.replace(/^#+ /, "")) + "</h3>");
            else out.push("<p>" + inline(t) + "</p>");
        });
        if (list) out.push("</ul>");
        return out.join("");
    }

    /* ---------- expand (big view) ---------- */
    function openBig(node, title) {
        var ov = el("div", "big-ov");
        var box = el("div", "big-box");
        var head = el("div", "big-head");
        head.appendChild(el("b", "", title || "Coco"));
        var close = btn("✕", "big-x", function () { ov.remove(); document.removeEventListener("keydown", onKey); });
        close.setAttribute("aria-label", "Close");
        head.appendChild(close);
        box.appendChild(head);
        var body = el("div", "big-body");
        body.appendChild(node);
        box.appendChild(body);
        ov.appendChild(box);
        ov.addEventListener("click", function (e) { if (e.target === ov) close.click(); });
        function onKey(e) { if (e.key === "Escape") close.click(); }
        document.addEventListener("keydown", onKey);
        document.body.appendChild(ov);
        close.focus();
    }
    function expandBtn(getNode, title) {
        var b = btn("⤢", "card-x", function () { openBig(getNode(), title); });
        b.title = "Open big";
        b.setAttribute("aria-label", "Open big");
        return b;
    }

    /* ---------- Python in the browser (Pyodide) ---------- */
    var pyReady = null;   /* a Promise, created the first time it's needed */
    function loadPython() {
        if (pyReady) return pyReady;
        pyReady = new Promise(function (resolve, reject) {
            var sc = document.createElement("script");
            sc.src = PYODIDE_URL + "pyodide.js";
            sc.onload = resolve;
            sc.onerror = reject;
            document.head.appendChild(sc);
        }).then(function () {
            return window.loadPyodide({ indexURL: PYODIDE_URL });
        }).then(function (py) {
            return py.loadPackage(["pandas", "matplotlib", "scipy"]).then(function () { return load("data"); }).then(function (csv) {
                py.FS.writeFile("bu_ct_values.csv", csv);   /* the student's data, inside the browser only */
                return py;
            });
        });
        pyReady.catch(function () { pyReady = null; });   /* allow a retry after a network error */
        return pyReady;
    }
    var PY_WRAPPER = [
        "import sys, io, base64, warnings, traceback, matplotlib",
        "matplotlib.use('Agg')",
        "import matplotlib.pyplot as plt",
        "plt.show = lambda *a, **k: None",
        "plt.close('all')",
        "_buf = io.StringIO()",
        "_old = sys.stdout, sys.stderr",
        "sys.stdout = sys.stderr = _buf",
        "_err = None",
        "try:",
        "    with warnings.catch_warnings():",
        "        warnings.simplefilter('ignore')",
        "        exec(_user_code, {'__name__': '__main__'})",
        "except Exception:",
        "    _err = traceback.format_exc(limit=-2)",
        "finally:",
        "    sys.stdout, sys.stderr = _old",
        "_imgs = []",
        "for _n in plt.get_fignums():",
        "    _b = io.BytesIO()",
        "    plt.figure(_n).savefig(_b, format='png', dpi=110, bbox_inches='tight')",
        "    _imgs.append(base64.b64encode(_b.getvalue()).decode())",
        "plt.close('all')",
        "{'out': _buf.getvalue()[-4000:], 'err': _err, 'imgs': _imgs[:4]}"
    ].join("\n");
    function runPython(code) {
        return loadPython().then(function (py) {
            return py.loadPackagesFromImports(code).catch(function () { }).then(function () {
                py.FS.writeFile("bu_ct_values.csv", loaded.data);   /* fresh copy each run */
                py.globals.set("_user_code", code);
                var r = py.runPython(PY_WRAPPER);
                var res = r.toJs({ dict_converter: Object.fromEntries });
                r.destroy();
                return res;
            });
        });
    }

    /* ---------- code card ---------- */
    function codeCard(a, question) {
        var card = el("div", "msg m-card");
        var head = el("div", "card-head");
        head.appendChild(el("span", "card-tag", a.language === "r" ? "R code" : "Python code"));
        if (a.files_used && a.files_used.length) head.appendChild(el("span", "card-sub", "uses " + a.files_used.join(", ")));
        head.appendChild(expandBtn(function () {
            var c = el("div");
            c.appendChild(el("p", "", a.explanation));
            c.appendChild(el("pre", "card-code big", a.code));
            return c;
        }, (a.language === "r" ? "R" : "Python") + " code from Coco"));
        card.appendChild(head);
        if (a.explanation) card.appendChild(el("p", "card-expl", a.explanation));
        card.appendChild(el("pre", "card-code", a.code));

        var row = el("div", "card-btns");
        var result = el("div", "card-result");
        var explain = btn("Explain first", "c-btn", function () {
            ask("Explain this code first, please.", "Explain this code in simple words, a few lines at a time:\n```\n" + a.code + "\n```", "explain");
        });
        row.appendChild(explain);
        if (a.language === "python") {
            var run = btn("Approve & run", "c-btn go", function () {
                run.disabled = true;
                run.textContent = "Running…";
                addHistory("You approved and ran Coco's code");
                T("code_approved", a.language);
                result.innerHTML = "";
                var status = el("p", "card-status", pyReady ? "Running the code…" : "Loading Python in your browser (first time takes ~10-20 s)…");
                result.appendChild(status);
                var started = Date.now();
                runPython(a.code).then(function (res) {
                    showResult(result, res, a, question, Date.now() - started);
                    run.textContent = "Run again";
                    run.disabled = false;
                }).catch(function () {
                    status.textContent = "Python couldn't load (network problem?). Please try again.";
                    run.textContent = "Approve & run";
                    run.disabled = false;
                });
            });
            row.appendChild(run);
            loadPython().catch(function () { });   /* start the download now; the code still waits for Approve */
        } else {
            row.appendChild(el("span", "card-sub", "R can't run in the browser yet. Ask Coco for Python to run it."));
        }
        card.appendChild(row);
        card.appendChild(result);
        log.appendChild(card);
        log.scrollTop = log.scrollHeight;
        return "[Coco proposed " + a.language + " code: " + a.explanation + "]\n```\n" + a.code + "\n```";
    }

    function showResult(box, res, a, question, ms) {
        box.innerHTML = "";
        if (res.err) {
            var lines = String(res.err).trim().split("\n");
            box.appendChild(el("p", "card-status bad", "The code stopped with an error: " + lines[lines.length - 1]));
            if (res.out) box.appendChild(el("pre", "card-out", res.out));
            var fix = btn("Ask Coco to fix it", "c-btn", function () {
                ask("The code didn't work. Can you fix it?", "I ran your code and got this error:\n" + res.err.slice(-1500) + "\nPlease fix the code.", "fix");
            });
            box.appendChild(fix);
            return;
        }
        box.appendChild(el("p", "card-status ok", "✓ Ran in " + (ms / 1000).toFixed(1) + " s, in your browser."));
        if (res.out && res.out.trim()) box.appendChild(el("pre", "card-out", res.out.trim()));
        (res.imgs || []).forEach(function (b64) {
            var img = el("img", "card-img");
            img.src = "data:image/png;base64," + b64;
            img.alt = "Plot made by the code";
            var wrap = el("div", "card-imgwrap");
            wrap.appendChild(img);
            wrap.appendChild(expandBtn(function () { var i = img.cloneNode(); i.className = "big-img"; return i; }, "Plot"));
            box.appendChild(wrap);
        });
        var row = el("div", "card-btns");
        var save = btn("Save to notebook", "c-btn go", function () {
            saveAnalysis(a, question, res);
            T("notebook_accepted", "saved_result");
            save.disabled = true;
            save.textContent = "✓ Saved to notebook";
        });
        row.appendChild(save);
        box.appendChild(row);
        /* let Coco know the output, so follow-up questions (like a summary) can use real numbers */
        chat.push({ role: "user", text: "[I ran the code. Output:]\n" + (res.out || "(no printed output)").slice(0, 1500) + ((res.imgs || []).length ? "\n[and it made " + res.imgs.length + " plot(s)]" : "") });
        chat.push({ role: "coco", text: "Got it, I can see the output." });
        log.scrollTop = log.scrollHeight;
    }

    /* the approved code + its result go into the notebook as a new section */
    function saveAnalysis(a, question, res) {
        var d = document.createElement("details");
        d.open = true;
        d.className = "coco-added";
        var title = "Analysis: " + (question || "Coco's code").replace(/[.?!]+$/, "").slice(0, 70);
        d.innerHTML =
            "<summary>" + esc(title) + "</summary>" +
            '<p class="added-label" contenteditable="false">Added by Coco · approved by ' + esc(USER_NAME) + " · " + esc(timeNow()) + "</p>" +
            (a.explanation ? "<p>" + esc(a.explanation) + "</p>" : "") +
            "<pre>" + esc(a.code) + "</pre>" +
            (res.out && res.out.trim() ? '<pre class="out">' + esc(res.out.trim()) + "</pre>" : "") +
            (res.imgs || []).map(function (b) { return '<p><img class="nb-img" alt="Plot" src="data:image/png;base64,' + b + '"></p>'; }).join("");
        docBody.appendChild(d);
        saveNow();
        addHistory("You saved Coco's analysis to the notebook");
        showTab("notes");
        d.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    /* ---------- notebook edit box (lives inside the notes until you decide) ---------- */
    function findSection(title) {
        var t = String(title).trim().toLowerCase();
        var hit = null;
        docBody.querySelectorAll(":scope > details > summary").forEach(function (s) {
            if (!hit && s.textContent.trim().toLowerCase() === t) hit = s.parentNode;
        });
        return hit;
    }
    function editSuggestion(a) {
        var box = el("div", "sug");
        box.setAttribute("contenteditable", "false");
        box.dataset.action = a.action;
        box.dataset.title = a.section_title;
        var target = a.action === "replace_section" ? findSection(a.section_title) : null;
        box.innerHTML =
            '<p class="sug-tag">Coco suggests ' + (target ? "replacing this section" : "adding this section") + "</p>" +
            '<p class="sug-title">' + esc(a.section_title) + "</p>" +
            '<div class="sug-body">' + mdToHtml(a.content_markdown) + "</div>" +
            (a.reason ? '<p class="sug-why">Why: ' + esc(a.reason) + "</p>" : "") +
            '<div class="sug-btns"><button type="button" data-sug="accept" class="c-btn go">Accept</button>' +
            '<button type="button" data-sug="edit" class="c-btn">Edit first</button>' +
            '<button type="button" data-sug="reject" class="c-btn plain">Reject</button></div>';
        if (target) target.after(box); else docBody.appendChild(box);
        saveNow();
        showTab("notes");
        box.scrollIntoView({ behavior: "smooth", block: "center" });

        var note = el("div", "msg m-card");
        note.appendChild(el("p", "card-expl", "✏️ I put a suggestion in your notebook: “" + a.section_title + "”. It changes nothing until you click Accept."));
        note.appendChild(btn("Show it", "c-btn", function () { showTab("notes"); var s = docBody.querySelector(".sug"); if (s) s.scrollIntoView({ behavior: "smooth", block: "center" }); }));
        log.appendChild(note);
        log.scrollTop = log.scrollHeight;
        return "[Coco suggested a notebook edit: " + a.action + " \"" + a.section_title + "\":\n" + a.content_markdown + "]";
    }
    /* one click handler for every suggestion box (also after a page reload) */
    docBody.addEventListener("click", function (e) {
        var b = e.target.closest("[data-sug]");
        if (!b) return;
        e.preventDefault();
        var box = b.closest(".sug");
        var what = b.dataset.sug;
        var body = box.querySelector(".sug-body");
        if (what === "reject") {
            box.remove();
            saveNow();
            addHistory("You rejected Coco's suggestion “" + box.dataset.title + "”");
            return;
        }
        if (what === "edit") {
            body.setAttribute("contenteditable", "true");
            body.classList.add("editing");
            body.focus();
            b.remove();
            box.querySelector('[data-sug="accept"]').textContent = "Accept my version";
            return;
        }
        /* accept */
        var edited = body.classList.contains("editing");
        var d = document.createElement("details");
        d.open = true;
        d.className = "coco-added";
        d.innerHTML = "<summary>" + esc(box.dataset.title) + "</summary>" +
            '<p class="added-label" contenteditable="false">Added by Coco' + (edited ? ", edited by " + esc(USER_NAME) : "") +
            " · approved by " + esc(USER_NAME) + " · " + esc(timeNow()) + "</p>";
        body.removeAttribute("contenteditable");
        Array.prototype.slice.call(body.childNodes).forEach(function (n) { d.appendChild(n); });
        var old = box.dataset.action === "replace_section" ? findSection(box.dataset.title) : null;
        if (old) old.replaceWith(d); else box.before(d);
        box.remove();
        saveNow();
        addHistory("You accepted Coco's suggestion “" + box.dataset.title + "”" + (edited ? " (edited)" : ""));
        T("notebook_accepted", edited ? "suggestion_edited" : "suggestion");
    });

    /* ---------- question with answer buttons ---------- */
    function questionCard(a) {
        var card = el("div", "msg m-coco");
        card.appendChild(el("div", "", a.question));
        var row = el("div", "q-opts");
        a.options.forEach(function (o) {
            row.appendChild(btn(o, "c-btn", function () {
                row.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
                ask(o, null, "option");
            }));
        });
        card.appendChild(row);
        log.appendChild(card);
        log.scrollTop = log.scrollHeight;
        return "[Coco asked: " + a.question + " Options: " + a.options.join(" / ") + "]";
    }

    function showAction(a, question) {
        if (a.type === "code") return codeCard(a, question);
        if (a.type === "notebook_edit") return editSuggestion(a);
        if (a.type === "question") return questionCard(a);
        return "";
    }

    /* ---------- resizable Coco panel ---------- */
    (function () {
        var KEY = "copilab.cocoWidth";
        var panel = document.querySelector(".coco-panel");
        var handle = el("div", "cp-resize");
        handle.title = "Drag to resize Coco · double-click to reset";
        handle.setAttribute("role", "separator");
        handle.setAttribute("aria-orientation", "vertical");
        panel.appendChild(handle);
        function setW(w) {
            var max = Math.max(340, Math.round(window.innerWidth * 0.6));
            w = Math.min(max, Math.max(300, Math.round(w)));
            document.body.style.setProperty("--cp-w", w + "px");
            return w;
        }
        var savedW = parseInt(localStorage.getItem(KEY) || "", 10);
        if (savedW) setW(savedW);
        handle.addEventListener("pointerdown", function (e) {
            e.preventDefault();
            document.body.classList.add("resizing");
            function move(ev) { setW(window.innerWidth - ev.clientX); }
            function up() {
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", up);
                document.body.classList.remove("resizing");
                var w = parseInt(getComputedStyle(document.body).getPropertyValue("--cp-w"), 10);
                if (w) try { localStorage.setItem(KEY, w); } catch (er) { }
            }
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
        });
        handle.addEventListener("dblclick", function () {
            document.body.style.removeProperty("--cp-w");
            try { localStorage.removeItem(KEY); } catch (er) { }
        });
    })();

    /* ---- Coco speaks first ---- */
    var OPENING_KEY = "copilab.exp4.opening.v2";
    var FALLBACK_HELLO = "Hi, I'm Coco! This experiment has 2 files: the CDC RT-PCR protocol and the Boston University Ct values. Ask me anything about RT-qPCR.";
    function showOpening(o) {
        addSources(addMsg("coco", o.text), o.sources);
        chat.push({ role: "coco", text: o.text });
    }
    /* done() runs once the greeting is on screen (or skipped) */
    function speakFirst(done) {
        done = done || function () { };
        /* A/B test: the "quiet" half of visitors get no greeting, only a short hint.
           Presenter mode always gets the greeting. */
        var tr = window.CopilabTrack;
        if (tr && tr.group === "quiet" && !tr.presenter()) {
            log.appendChild(el("p", "cp-empty", "Ask Coco anything about this experiment, or try a button below."));
            done();
            return;
        }
        var cached = null;
        try { cached = JSON.parse(localStorage.getItem(OPENING_KEY)); } catch (e) { }
        if (cached && cached.text) { showOpening(cached); done(); return; }
        if (location.protocol === "file:") { addMsg("coco", FALLBACK_HELLO); done(); return; }

        setBusy(true);
        var dots = typingRow();
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, COCO_TIMEOUT);
        fetch("/api/coco", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ start: true, messages: [], notes: notesText() }),
            signal: ctrl.signal
        }).then(function (r) { return r.json(); }).then(function (data) {
            if (!(data && data.type === "message" && data.text)) throw new Error("no answer");
            var o = { text: data.text, sources: data.sources || [] };
            try { localStorage.setItem(OPENING_KEY, JSON.stringify(o)); } catch (e) { }
            dots.remove();
            showOpening(o);
        }).catch(function () {
            if (dots.parentNode) dots.remove();
            addMsg("coco", FALLBACK_HELLO);   /* not cached, so the next visit tries again */
        }).then(function () {
            clearTimeout(timer);
            setBusy(false);
            done();
        });
    }

    /* notebook.html?q=1 / 2 / 3 (links on the landing page): ask that demo question
       right after the greeting, then take ?q off the address so a reload doesn't ask again */
    function askFromLink() {
        var m = /[?&]q=([123])\b/.exec(location.search);
        if (!m) return;
        var i = +m[1];
        setTimeout(function () {
            try {
                var url = new URL(location.href);
                url.searchParams.delete("q");
                window.history.replaceState(null, "", url.pathname + url.search + url.hash);   /* window.: this file has its own history() */
            } catch (e) { }
            ask(DEMO_QUESTIONS[i - 1], null, "demo" + i);
        }, 600);
    }
    DEMO_QUESTIONS.forEach(function (q, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = q;
        b.addEventListener("click", function () { ask(q, null, "demo" + (i + 1)); });
        $("cp-chips").appendChild(b);
    });
    /* 4th chip: the pre-written Protein Discovery preview (js/protein-preview.js, no Gemini call) */
    function openProtein(detail) {
        if (window.CopilabProtein) window.CopilabProtein.open(detail);
    }
    (function () {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "cp-chip-locked";
        b.innerHTML = "🔒 Preview: Why did the Alpha variant spread faster?<small>Protein Discovery · coming soon</small>";
        b.addEventListener("click", function () { openProtein("chip"); });
        $("cp-chips").appendChild(b);
    })();
    $("ib-protein").addEventListener("click", function () { openProtein("sidebar"); });

    $("cp-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var q = $("cp-q").value.trim();
        if (!q) return;
        $("cp-q").value = "";
        ask(q, null, "typed");
    });

    /* ---------- start ---------- */
    speakFirst(askFromLink);
    /* presenter mode: load Python (pandas, matplotlib, scipy) right away so the live demo never waits */
    try {
        if (localStorage.getItem(PRESENTER_KEY) === "1" && location.protocol !== "file:") {
            setTimeout(function () { loadPython().catch(function () { }); }, 1500);
        }
    } catch (e) { }
    renderFileLists();
    openFile("data");     /* pre-load the data so the Data tab is ready... */
    showTab("notes");     /* ...but open on the Notes tab */
})();
