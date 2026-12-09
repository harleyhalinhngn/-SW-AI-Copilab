/* =====================================================================
   protein-preview.js: "Protein Discovery · coming soon" preview (notebook page)

   A PRE-WRITTEN example. Nothing here calls Gemini and nothing is predicted:
   - the drawing is a simple hand-made illustration of the spike receptor-binding
     domain (restored from the old demo.js), NOT a predicted 3D structure
   - "View the real structure" links to RCSB PDB 6M0J (spike RBD bound to ACE2)
   - "Notify me" saves an email to the signup tab (tab_final) like the landing
     page form, with request = "protein"

   Opened by: the 4th suggestion chip in the Coco panel (detail "chip") and the
   locked item in the left icon bar (detail "sidebar").
   Events: protein_preview (chip / sidebar), protein_notify.
   ===================================================================== */
(function () {
    "use strict";

    /* same Apps Script /exec URL as js/copilab.js and js/track.js */
    var ADDR_SCRIPT = "https://script.google.com/macros/s/AKfycbzvkrxDJt4FnqHQ9vWYrqw24y0rm9rTe4t6iQ5BNFWmmfpB6TrDVezuLoDyhjjEjFs/exec";
    /* like copilab.js: local runs do not write to the Sheet unless ?sheet is in the address */
    var LOCAL = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (LOCAL && !/[?&]sheet\b/.test(location.search)) ADDR_SCRIPT = "";

    var PDB_URL = "https://www.rcsb.org/structure/6M0J";

    /* hand-drawn illustration (not to scale, not a prediction) */
    var RBD_SVG = "<svg viewBox=\"0 0 320 176\" role=\"img\" aria-label=\"Hand-drawn illustration (not a predicted structure): the spike protein receptor-binding domain, a five-strand beta-sheet core with two short helices and a loop on top that touches the human ACE2 receptor; the N501Y mutation is marked on the loop where it contacts ACE2\">\n<path d=\"M53.8 13.7 L54.6 14.1 L55.4 15.1 L56.4 16.4 L57.6 18.2 L58.9 20.3 L60.5 22.5 L62.3 24.8 L64.3 27.0 L66.5 29.0 L68.8 30.7 L71.4 32.0 L74.0 32.9 L76.7 33.3 L79.4 33.1\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M100.8 12.9 L101.6 13.2 L102.5 14.0 L103.4 15.3 L104.5 17.0 L105.8 19.0 L107.3 21.1 L109.0 23.4 L111.0 25.6 L113.1 27.7 L115.4 29.5 L117.9 31.0 L120.5 32.0 L123.2 32.5 L125.9 32.5\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M148.7 12.4 L149.5 13.0 L150.4 14.2 L151.5 15.8 L152.7 17.7 L154.1 19.8 L155.8 22.1 L157.7 24.3 L159.8 26.5 L162.1 28.3 L164.5 29.9 L167.1 31.0 L169.8 31.7 L172.5 31.8\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M195.7 11.5 L196.5 12.1 L197.4 13.1 L198.4 14.6 L199.6 16.4 L201.0 18.5 L202.6 20.7 L204.4 23.0 L206.5 25.2 L208.7 27.1 L211.1 28.8 L213.7 30.0 L216.3 30.8 L219.0 31.1 L221.7 30.8\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M242.8 10.7 L243.6 11.1 L244.4 12.0 L245.4 13.4 L246.6 15.1 L247.9 17.2 L249.4 19.4 L251.2 21.6 L253.2 23.9 L255.3 25.9 L257.7 27.6 L260.2 29.0 L262.8 29.9 L265.5 30.3 L268.2 30.2\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M30.2 34.0 L32.8 33.7 L35.5 32.9 L38.0 31.6 L40.4 29.9 L42.6 27.9 L44.6 25.7 L46.3 23.3 L47.9 21.0 L49.2 18.9 L50.4 17.0 L51.3 15.5 L52.2 14.4 L53.0 13.8 L53.8 13.7\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M79.4 33.1 L82.0 32.4 L84.6 31.3 L87.0 29.7 L89.3 27.7 L91.3 25.5 L93.1 23.2 L94.7 20.9 L96.1 18.7 L97.3 16.8 L98.4 15.1 L99.2 13.9 L100.1 13.1 L100.8 12.9\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M125.9 32.5 L128.6 31.9 L131.2 30.9 L133.6 29.4 L135.9 27.6 L138.0 25.4 L139.9 23.1 L141.6 20.8 L143.0 18.6 L144.3 16.5 L145.4 14.8 L146.3 13.4 L147.1 12.6 L147.9 12.2 L148.7 12.4\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M172.5 31.8 L175.1 31.4 L177.8 30.5 L180.3 29.1 L182.6 27.4 L184.8 25.3 L186.7 23.1 L188.4 20.7 L189.9 18.4 L191.2 16.3 L192.4 14.5 L193.3 13.0 L194.2 12.0 L195.0 11.5 L195.7 11.5\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M221.7 30.8 L224.3 30.1 L226.9 28.8 L229.3 27.1 L231.5 25.2 L233.5 22.9 L235.3 20.6 L236.8 18.3 L238.2 16.2 L239.3 14.2 L240.3 12.7 L241.2 11.5 L242.0 10.9 L242.8 10.7\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M268.2 30.2 L270.9 29.6 L273.5 28.5 L275.9 26.9 L278.2 25.0 L280.2 22.8 L282.1 20.5 L283.7 18.2 L285.1 16.0 L286.3 14.0 L287.4 12.3 L288.3 11.1 L289.1 10.3 L289.8 10.0\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M110 98 C 104 66, 136 44, 160 44 S 214 62, 210 98\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M135 98 Q 147 84, 160 98\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M185 98 Q 197 84, 210 98\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M110 152 Q 122 166, 135 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M160 152 Q 172 166, 185 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M86 140 C 96 160, 102 158, 110 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M234 140 C 226 160, 218 158, 210 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<polygon points=\"105.0,152 115.0,152 115.0,110.0 119.5,110.0 110,98 100.5,110.0 105.0,110.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"130.0,98 140.0,98 140.0,140.0 144.5,140.0 135,152 125.5,140.0 130.0,140.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"155.0,152 165.0,152 165.0,110.0 169.5,110.0 160,98 150.5,110.0 155.0,110.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"180.0,98 190.0,98 190.0,140.0 194.5,140.0 185,152 175.5,140.0 180.0,140.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"205.0,152 215.0,152 215.0,110.0 219.5,110.0 210,98 200.5,110.0 205.0,110.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<path d=\"M62.9 111.9 L62.8 112.0 L62.7 112.1 L62.6 112.3 L62.4 112.5 L62.2 112.8 L62.0 113.1 L61.8 113.6 L61.5 114.0 L61.2 114.5 L61.0 115.1 L60.7 115.7 L60.4 116.3 L60.1 117.0 L59.8 117.8 L59.6 118.5 L59.3 119.3 L59.1 120.1 L59.0 120.9 L58.8 121.7 L58.7 122.5 L58.6 123.3 L58.6 124.1 L58.6 124.9 L58.6 125.6 L58.7 126.4 L58.9 127.1 L59.1 127.8 L59.3 128.4 L59.6 129.0 L59.9 129.6 L60.3 130.0 L60.8 130.5 L61.3 130.9\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M78.9 124.4 L78.8 124.5 L78.7 124.6 L78.6 124.8 L78.4 125.0 L78.2 125.3 L77.9 125.7 L77.7 126.1 L77.4 126.6 L77.1 127.2 L76.9 127.7 L76.6 128.4 L76.3 129.0 L76.0 129.7 L75.7 130.4 L75.5 131.2 L75.3 132.0 L75.1 132.8 L74.9 133.6 L74.8 134.4 L74.7 135.2 L74.6 136.0 L74.6 136.8 L74.6 137.6 L74.7 138.3 L74.8 139.1 L74.9 139.8 L75.1 140.4 L75.4 141.1 L75.7 141.6 L76.1 142.2 L76.5 142.6 L76.9 143.1 L77.4 143.4\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M45.1 118.3 L45.6 118.7 L46.2 119.0 L46.7 119.2 L47.4 119.4 L48.0 119.5 L48.7 119.6 L49.4 119.6 L50.2 119.5 L50.9 119.4 L51.7 119.2 L52.4 119.0 L53.2 118.8 L54.0 118.5 L54.7 118.2 L55.5 117.8 L56.2 117.4 L56.9 117.0 L57.6 116.6 L58.2 116.2 L58.8 115.7 L59.4 115.3 L60.0 114.9 L60.5 114.5 L60.9 114.0 L61.3 113.7 L61.7 113.3 L62.0 113.0 L62.3 112.7 L62.5 112.4 L62.7 112.2 L62.8 112.1 L62.9 112.0 L62.9 111.9 L62.9 111.9\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M61.3 130.9 L61.8 131.2 L62.3 131.5 L62.9 131.7 L63.6 131.9 L64.3 132.0 L64.9 132.0 L65.7 132.0 L66.4 131.9 L67.2 131.8 L67.9 131.6 L68.7 131.4 L69.4 131.1 L70.2 130.8 L71.0 130.5 L71.7 130.1 L72.4 129.8 L73.1 129.3 L73.8 128.9 L74.4 128.5 L75.0 128.0 L75.6 127.6 L76.1 127.2 L76.6 126.8 L77.1 126.4 L77.5 126.0 L77.8 125.6 L78.1 125.3 L78.4 125.0 L78.6 124.8 L78.7 124.6 L78.8 124.5 L78.9 124.4 L78.9 124.4 L78.9 124.4\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M77.4 143.4 L78.0 143.8 L78.5 144.0 L79.2 144.2 L79.8 144.4 L80.5 144.4 L81.2 144.5 L81.9 144.4 L82.7 144.3 L83.4 144.2 L84.2 144.0 L84.9 143.8 L85.7 143.5 L86.5 143.2 L87.2 142.8 L87.9 142.5 L88.7 142.1\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M266.9 124.5 L266.9 124.4 L266.8 124.3 L266.6 124.1 L266.5 123.9 L266.2 123.7 L265.9 123.4 L265.6 123.0 L265.2 122.7 L264.8 122.3 L264.3 121.9 L263.8 121.4 L263.2 121.0 L262.6 120.6 L262.0 120.1 L261.3 119.7 L260.7 119.3 L259.9 118.9 L259.2 118.5 L258.5 118.2 L257.7 117.8 L256.9 117.6 L256.2 117.3 L255.4 117.1 L254.7 117.0 L253.9 116.9 L253.2 116.9 L252.5 116.9 L251.8 117.0 L251.2 117.1 L250.5 117.3 L250.0 117.6 L249.4 117.9 L248.9 118.3\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M250.9 136.9 L250.8 136.9 L250.7 136.7 L250.6 136.5 L250.4 136.3 L250.1 136.0 L249.8 135.7 L249.5 135.4 L249.1 135.0 L248.6 134.6 L248.1 134.2 L247.6 133.7 L247.0 133.3 L246.4 132.9 L245.8 132.4 L245.1 132.0 L244.4 131.6 L243.7 131.2 L243.0 130.8 L242.2 130.5 L241.4 130.2 L240.7 129.9 L239.9 129.7 L239.2 129.5 L238.4 129.4 L237.7 129.3 L236.9 129.3 L236.3 129.4 L235.6 129.5 L234.9 129.6 L234.3 129.8 L233.8 130.1 L233.3 130.5 L232.8 130.8\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M265.1 105.7 L264.6 106.1 L264.2 106.6 L263.8 107.1 L263.5 107.6 L263.2 108.2 L263.0 108.9 L262.8 109.6 L262.7 110.3 L262.6 111.1 L262.6 111.8 L262.6 112.6 L262.6 113.4 L262.7 114.2 L262.8 115.0 L263.0 115.8 L263.2 116.6 L263.4 117.4 L263.7 118.2 L263.9 118.9 L264.2 119.6 L264.5 120.3 L264.8 121.0 L265.0 121.5 L265.3 122.1 L265.6 122.6 L265.9 123.0 L266.1 123.4 L266.3 123.8 L266.5 124.0 L266.7 124.2 L266.8 124.4 L266.9 124.5 L266.9 124.5 L266.9 124.5\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M248.9 118.3 L248.5 118.7 L248.1 119.2 L247.7 119.7 L247.4 120.3 L247.1 120.9 L246.9 121.6 L246.8 122.3 L246.7 123.0 L246.6 123.8 L246.6 124.5 L246.6 125.3 L246.7 126.1 L246.8 126.9 L246.9 127.8 L247.1 128.6 L247.3 129.4 L247.5 130.1 L247.7 130.9 L248.0 131.6 L248.3 132.3 L248.6 133.0 L248.9 133.6 L249.1 134.2 L249.4 134.7 L249.7 135.2 L249.9 135.6 L250.2 136.0 L250.4 136.3 L250.6 136.6 L250.7 136.7 L250.8 136.9 L250.9 137.0 L250.9 137.0 L250.9 136.9\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M232.8 130.8 L232.3 131.3 L231.9 131.8 L231.6 132.3 L231.3 132.9 L231.1 133.6 L230.9 134.2 L230.7 134.9 L230.6 135.7 L230.6 136.5 L230.6 137.2 L230.6 138.0 L230.7 138.8 L230.8 139.7 L231.0 140.5 L231.1 141.3 L231.3 142.1\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"160\" cy=\"44\" r=\"7.5\" style=\"fill:var(--pink)\" stroke=\"#FFFFFF\" stroke-width=\"2.5\"/>\n<text x=\"160\" y=\"72\" font-size=\"12\" font-weight=\"700\" text-anchor=\"middle\" style=\"fill:var(--ink)\">N501Y</text>\n<text x=\"22\" y=\"52\" font-size=\"9.5\" font-weight=\"600\" style=\"fill:var(--ink-2)\">ACE2 (human cell)</text>\n</svg>";

    function T(event, detail) {
        try { if (window.CopilabTrack) window.CopilabTrack.track(event, detail); } catch (e) { }
    }
    function visitorId() {   /* same 6-letter "user" cookie as the landing page */
        var parts = ("; " + document.cookie).split("; user=");
        if (parts.length === 2) return parts.pop().split(";").shift();
        var id = Math.random().toString(36).substring(2, 8).toUpperCase();
        document.cookie = "user=" + id + "; expires=" + new Date(Date.now() + 180 * 864e5).toUTCString() + "; path=/";
        return id;
    }
    function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }

    var HTML =
        '<p class="pp-banner"><b>Preview</b> · pre-written example. <b>Coming soon:</b> paste any protein sequence and see its predicted 3D structure.</p>' +
        '<div class="pp-grid">' +
        '<figure class="pp-fig">' + RBD_SVG +
        '<div class="pp-legend"><span><i class="lg-helix"></i>α-helix</span><span><i class="lg-sheet"></i>β-sheet</span><span><i class="lg-loop"></i>loop</span><span><i class="lg-mut"></i>mutation</span><span><i class="lg-ace"></i>ACE2</span></div>' +
        '<figcaption>Illustration of the spike protein\'s receptor-binding domain (RBD) touching the human ACE2 receptor. Simplified drawing, not to scale and not a predicted structure.</figcaption>' +
        '</figure>' +
        '<div class="pp-text">' +
        '<h3>Why did the Alpha variant spread faster?</h3>' +
        '<p>The virus enters our cells with its <b>spike protein</b>. The tip of the spike, the <b>receptor-binding domain</b>, grabs a human protein called <b>ACE2</b>.</p>' +
        '<p>In the Alpha variant, amino acid number 501 changed from <b>N</b> (asparagine) to <b>Y</b> (tyrosine): <b>N501Y</b>. Position 501 sits right where the spike touches ACE2. Tyrosine is bigger and has a ring, so it fits against ACE2 better and the spike <b>holds on more tightly</b>.</p>' +
        '<p>Tighter grip = easier infection. That is one of the reasons scientists think Alpha spread faster (other mutations helped too). Beta, Gamma and Omicron carry N501Y as well.</p>' +
        '<p class="pp-links"><a class="c-btn go" href="' + PDB_URL + '" target="_blank" rel="noopener">View the real structure ↗</a>' +
        '<span class="pp-small">RCSB PDB 6M0J: the original virus\'s RBD bound to ACE2, measured by X-ray crystallography (position 501 is still N there).</span></p>' +
        '<form class="pp-notify" novalidate>' +
        '<label for="pp-email">Want Protein Discovery when it\'s ready?</label>' +
        '<div class="pp-row"><input id="pp-email" type="email" placeholder="you@school.edu" autocomplete="email"><button type="submit" class="c-btn go">Notify me</button></div>' +
        '<p class="pp-msg" aria-live="polite"></p>' +
        '</form>' +
        '</div></div>';

    function open(detail) {
        T("protein_preview", detail === "sidebar" ? "sidebar" : "chip");
        var ov = document.createElement("div");
        ov.className = "big-ov";
        ov.innerHTML =
            '<div class="big-box pp-box" role="dialog" aria-modal="true" aria-labelledby="pp-title">' +
            '<div class="big-head"><b id="pp-title">🔒 Protein Discovery · Coming soon</b>' +
            '<button type="button" class="big-x" aria-label="Close">✕</button></div>' +
            '<div class="big-body">' + HTML + '</div></div>';
        var close = ov.querySelector(".big-x");
        function onKey(e) { if (e.key === "Escape") shut(); }
        function shut() { ov.remove(); document.removeEventListener("keydown", onKey); }
        close.addEventListener("click", shut);
        ov.addEventListener("click", function (e) { if (e.target === ov) shut(); });
        document.addEventListener("keydown", onKey);

        var form = ov.querySelector(".pp-notify");
        var input = ov.querySelector("#pp-email");
        var msg = ov.querySelector(".pp-msg");
        var sendBtn = form.querySelector("button");
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var email = input.value.trim();
            if (!validEmail(email)) { msg.textContent = "Please enter a valid email."; msg.className = "pp-msg bad"; return; }
            if (!ADDR_SCRIPT) {
                msg.textContent = "Local test: not saved (add ?sheet to the address to save for real).";
                msg.className = "pp-msg";
                return;
            }
            sendBtn.disabled = true;
            msg.textContent = "Saving…";
            msg.className = "pp-msg";
            /* same row format as the landing page form (id, email, advice, request) */
            var row = { id: visitorId(), email: email, advice: "Protein Discovery preview", request: "protein" };
            var url = ADDR_SCRIPT + "?action=insert&table=tab_final&data=" + encodeURIComponent(JSON.stringify(row));
            fetch(url).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                T("protein_notify", "");
                input.value = "";
                msg.textContent = "✓ Thanks! We'll email you when Protein Discovery is ready.";
                msg.className = "pp-msg ok";
            }).catch(function () {
                sendBtn.disabled = false;
                msg.textContent = "Something went wrong. Please try again in a moment.";
                msg.className = "pp-msg bad";
            });
        });

        document.body.appendChild(ov);
        close.focus();
    }

    window.CopilabProtein = { open: open };
})();
