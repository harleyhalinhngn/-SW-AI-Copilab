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

    /* ---------- tabs ---------- */
    function showTab(name) {
        document.querySelectorAll(".tab").forEach(function (t) { t.classList.toggle("on", t.dataset.tab === name); });
        document.querySelectorAll(".pane").forEach(function (p) { p.classList.toggle("on", p.id === "pane-" + name); });
        document.querySelectorAll(".ib-btn[data-go]").forEach(function (b) { b.classList.toggle("on", b.dataset.go === name); });
        if (name === "history") renderHistory();
    }
    document.querySelectorAll(".tab").forEach(function (t) {
        t.addEventListener("click", function () { showTab(t.dataset.tab); });
    });
    document.querySelectorAll(".ib-btn[data-go]").forEach(function (b) {
        b.addEventListener("click", function () { showTab(b.dataset.go); });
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
        "Compare Ct values between symptomatic and asymptomatic people and plot them.",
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

    function ask(q) {
        if (busy || !q) return;
        addMsg("me", q);
        chat.push({ role: "user", text: q });
        setBusy(true);
        var dots = typingRow();

        if (location.protocol === "file:") {
            /* opened by double-click: there is no server, so no Coco */
            setTimeout(function () {
                dots.remove();
                addMsg("note", "Coco only answers on the website (or with netlify dev). The rest of the notebook works here.");
                chat.pop();
                setBusy(false);
            }, 500);
            return;
        }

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
            dots.remove();
            if (data && data.type === "message" && data.text) {
                addSources(addMsg("coco", data.text), data.sources);
                chat.push({ role: "coco", text: data.text });
            } else {
                throw new Error("no answer");
            }
        }).catch(function () {
            if (dots.parentNode) dots.remove();
            chat.pop();   /* forget the question so a retry starts clean */
            addMsg("note", "Coco is resting right now. Please try again in a moment.");
        }).then(function () {
            clearTimeout(timer);
            setBusy(false);
            $("cp-q").focus();
        });
    }

    /* ---- Coco speaks first ---- */
    var OPENING_KEY = "copilab.exp4.opening.v2";
    var FALLBACK_HELLO = "Hi, I'm Coco! This experiment has 2 files: the CDC RT-PCR protocol and the Boston University Ct values. Ask me anything about RT-qPCR.";
    function showOpening(o) {
        addSources(addMsg("coco", o.text), o.sources);
        chat.push({ role: "coco", text: o.text });
    }
    function speakFirst() {
        var cached = null;
        try { cached = JSON.parse(localStorage.getItem(OPENING_KEY)); } catch (e) { }
        if (cached && cached.text) { showOpening(cached); return; }
        if (location.protocol === "file:") { addMsg("coco", FALLBACK_HELLO); return; }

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
        });
    }
    DEMO_QUESTIONS.forEach(function (q) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = q;
        b.addEventListener("click", function () { ask(q); });
        $("cp-chips").appendChild(b);
    });
    $("cp-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var q = $("cp-q").value.trim();
        if (!q) return;
        $("cp-q").value = "";
        ask(q);
    });

    /* ---------- start ---------- */
    speakFirst();
    renderFileLists();
    openFile("data");     /* pre-load the data so the Data tab is ready... */
    showTab("notes");     /* ...but open on the Notes tab */
})();
