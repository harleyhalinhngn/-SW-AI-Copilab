/*
  Copilab - "Try Coco" demo chat
  Everything here is pre-written: no AI is called. Answers use example data
  from a COVID-19 RT-qPCR lab practice with synthetic control samples.
*/
(function () {
    "use strict";

    var CT_SVG = "<svg viewBox=\"0 0 330 150\" role=\"img\" aria-label=\"Bar chart of Ct values: positive control 27.9, negative control no amplification, S1 24.1, S2 none, S3 31.8, S4 38.5, S5 none, S6 33.0; cutoff at Ct 40\">\n<path d=\"M36 10V124H312\" fill=\"none\" style=\"stroke:var(--lavender-200)\" stroke-width=\"1.5\"/>\n<text x=\"32\" y=\"127.5\" font-size=\"9\" text-anchor=\"end\" style=\"fill:var(--ink-2)\">0</text>\n<text x=\"32\" y=\"78.6\" font-size=\"9\" text-anchor=\"end\" style=\"fill:var(--ink-2)\">20</text>\n<text x=\"32\" y=\"29.7\" font-size=\"9\" text-anchor=\"end\" style=\"fill:var(--ink-2)\">40</text>\n<path d=\"M36 26.2H312\" style=\"stroke:var(--pink)\" stroke-width=\"1.5\" stroke-dasharray=\"4 3\"/>\n<text x=\"312\" y=\"22.2\" font-size=\"9\" font-weight=\"700\" text-anchor=\"end\" style=\"fill:var(--ink)\">cutoff Ct 40</text>\n<rect x=\"48\" y=\"55.8\" width=\"20\" height=\"68.2\" rx=\"4\" style=\"fill:var(--lavender-200)\"/>\n<text x=\"58\" y=\"51.8\" font-size=\"9\" font-weight=\"700\" text-anchor=\"middle\" style=\"fill:var(--ink)\">27.9</text>\n<text x=\"58\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">PC</text>\n<text x=\"92\" y=\"118\" font-size=\"9\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">none</text>\n<text x=\"92\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">NTC</text>\n<rect x=\"116\" y=\"65.1\" width=\"20\" height=\"58.9\" rx=\"4\" style=\"fill:var(--mint)\"/>\n<text x=\"126\" y=\"61.1\" font-size=\"9\" font-weight=\"700\" text-anchor=\"middle\" style=\"fill:var(--ink)\">24.1</text>\n<text x=\"126\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">S1</text>\n<text x=\"160\" y=\"118\" font-size=\"9\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">none</text>\n<text x=\"160\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">S2</text>\n<rect x=\"184\" y=\"46.3\" width=\"20\" height=\"77.7\" rx=\"4\" style=\"fill:var(--mint)\"/>\n<text x=\"194\" y=\"42.3\" font-size=\"9\" font-weight=\"700\" text-anchor=\"middle\" style=\"fill:var(--ink)\">31.8</text>\n<text x=\"194\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">S3</text>\n<rect x=\"218\" y=\"29.9\" width=\"20\" height=\"94.1\" rx=\"4\" style=\"fill:var(--mint-300)\"/>\n<rect x=\"218\" y=\"29.9\" width=\"20\" height=\"94.1\" rx=\"4\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"1.2\" stroke-dasharray=\"3 2\"/>\n<text x=\"228\" y=\"25.9\" font-size=\"9\" font-weight=\"700\" text-anchor=\"middle\" style=\"fill:var(--ink)\">38.5</text>\n<text x=\"228\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">S4</text>\n<text x=\"262\" y=\"118\" font-size=\"9\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">none</text>\n<text x=\"262\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">S5</text>\n<rect x=\"286\" y=\"43.3\" width=\"20\" height=\"80.7\" rx=\"4\" style=\"fill:var(--mint)\"/>\n<text x=\"296\" y=\"39.3\" font-size=\"9\" font-weight=\"700\" text-anchor=\"middle\" style=\"fill:var(--ink)\">33.0</text>\n<text x=\"296\" y=\"138\" font-size=\"10\" text-anchor=\"middle\" style=\"fill:var(--ink-2)\">S6</text>\n<text x=\"8\" y=\"70\" font-size=\"9\" style=\"fill:var(--ink-2)\" transform=\"rotate(-90 8 70)\" text-anchor=\"middle\">Ct</text>\n</svg>";
    var RBD_SVG = "<svg viewBox=\"0 0 320 176\" role=\"img\" aria-label=\"Illustration: the spike protein receptor-binding domain, a five-strand beta-sheet core with two short helices and a loop on top that touches the human ACE2 receptor; the N501Y mutation is marked on the loop where it contacts ACE2\">\n<path d=\"M53.8 13.7 L54.6 14.1 L55.4 15.1 L56.4 16.4 L57.6 18.2 L58.9 20.3 L60.5 22.5 L62.3 24.8 L64.3 27.0 L66.5 29.0 L68.8 30.7 L71.4 32.0 L74.0 32.9 L76.7 33.3 L79.4 33.1\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M100.8 12.9 L101.6 13.2 L102.5 14.0 L103.4 15.3 L104.5 17.0 L105.8 19.0 L107.3 21.1 L109.0 23.4 L111.0 25.6 L113.1 27.7 L115.4 29.5 L117.9 31.0 L120.5 32.0 L123.2 32.5 L125.9 32.5\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M148.7 12.4 L149.5 13.0 L150.4 14.2 L151.5 15.8 L152.7 17.7 L154.1 19.8 L155.8 22.1 L157.7 24.3 L159.8 26.5 L162.1 28.3 L164.5 29.9 L167.1 31.0 L169.8 31.7 L172.5 31.8\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M195.7 11.5 L196.5 12.1 L197.4 13.1 L198.4 14.6 L199.6 16.4 L201.0 18.5 L202.6 20.7 L204.4 23.0 L206.5 25.2 L208.7 27.1 L211.1 28.8 L213.7 30.0 L216.3 30.8 L219.0 31.1 L221.7 30.8\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M242.8 10.7 L243.6 11.1 L244.4 12.0 L245.4 13.4 L246.6 15.1 L247.9 17.2 L249.4 19.4 L251.2 21.6 L253.2 23.9 L255.3 25.9 L257.7 27.6 L260.2 29.0 L262.8 29.9 L265.5 30.3 L268.2 30.2\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 14%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M30.2 34.0 L32.8 33.7 L35.5 32.9 L38.0 31.6 L40.4 29.9 L42.6 27.9 L44.6 25.7 L46.3 23.3 L47.9 21.0 L49.2 18.9 L50.4 17.0 L51.3 15.5 L52.2 14.4 L53.0 13.8 L53.8 13.7\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M79.4 33.1 L82.0 32.4 L84.6 31.3 L87.0 29.7 L89.3 27.7 L91.3 25.5 L93.1 23.2 L94.7 20.9 L96.1 18.7 L97.3 16.8 L98.4 15.1 L99.2 13.9 L100.1 13.1 L100.8 12.9\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M125.9 32.5 L128.6 31.9 L131.2 30.9 L133.6 29.4 L135.9 27.6 L138.0 25.4 L139.9 23.1 L141.6 20.8 L143.0 18.6 L144.3 16.5 L145.4 14.8 L146.3 13.4 L147.1 12.6 L147.9 12.2 L148.7 12.4\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M172.5 31.8 L175.1 31.4 L177.8 30.5 L180.3 29.1 L182.6 27.4 L184.8 25.3 L186.7 23.1 L188.4 20.7 L189.9 18.4 L191.2 16.3 L192.4 14.5 L193.3 13.0 L194.2 12.0 L195.0 11.5 L195.7 11.5\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M221.7 30.8 L224.3 30.1 L226.9 28.8 L229.3 27.1 L231.5 25.2 L233.5 22.9 L235.3 20.6 L236.8 18.3 L238.2 16.2 L239.3 14.2 L240.3 12.7 L241.2 11.5 L242.0 10.9 L242.8 10.7\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M268.2 30.2 L270.9 29.6 L273.5 28.5 L275.9 26.9 L278.2 25.0 L280.2 22.8 L282.1 20.5 L283.7 18.2 L285.1 16.0 L286.3 14.0 L287.4 12.3 L288.3 11.1 L289.1 10.3 L289.8 10.0\" fill=\"none\" style=\"stroke:color-mix(in srgb,var(--ink) 32%,white)\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M110 98 C 104 66, 136 44, 160 44 S 214 62, 210 98\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M135 98 Q 147 84, 160 98\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M185 98 Q 197 84, 210 98\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M110 152 Q 122 166, 135 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M160 152 Q 172 166, 185 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M86 140 C 96 160, 102 158, 110 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<path d=\"M234 140 C 226 160, 218 158, 210 152\" fill=\"none\" style=\"stroke:var(--indigo)\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".75\"/>\n<polygon points=\"105.0,152 115.0,152 115.0,110.0 119.5,110.0 110,98 100.5,110.0 105.0,110.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"130.0,98 140.0,98 140.0,140.0 144.5,140.0 135,152 125.5,140.0 130.0,140.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"155.0,152 165.0,152 165.0,110.0 169.5,110.0 160,98 150.5,110.0 155.0,110.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"180.0,98 190.0,98 190.0,140.0 194.5,140.0 185,152 175.5,140.0 180.0,140.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<polygon points=\"205.0,152 215.0,152 215.0,110.0 219.5,110.0 210,98 200.5,110.0 205.0,110.0\" style=\"fill:var(--lavender-200);stroke:var(--lavender)\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/>\n<path d=\"M62.9 111.9 L62.8 112.0 L62.7 112.1 L62.6 112.3 L62.4 112.5 L62.2 112.8 L62.0 113.1 L61.8 113.6 L61.5 114.0 L61.2 114.5 L61.0 115.1 L60.7 115.7 L60.4 116.3 L60.1 117.0 L59.8 117.8 L59.6 118.5 L59.3 119.3 L59.1 120.1 L59.0 120.9 L58.8 121.7 L58.7 122.5 L58.6 123.3 L58.6 124.1 L58.6 124.9 L58.6 125.6 L58.7 126.4 L58.9 127.1 L59.1 127.8 L59.3 128.4 L59.6 129.0 L59.9 129.6 L60.3 130.0 L60.8 130.5 L61.3 130.9\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M78.9 124.4 L78.8 124.5 L78.7 124.6 L78.6 124.8 L78.4 125.0 L78.2 125.3 L77.9 125.7 L77.7 126.1 L77.4 126.6 L77.1 127.2 L76.9 127.7 L76.6 128.4 L76.3 129.0 L76.0 129.7 L75.7 130.4 L75.5 131.2 L75.3 132.0 L75.1 132.8 L74.9 133.6 L74.8 134.4 L74.7 135.2 L74.6 136.0 L74.6 136.8 L74.6 137.6 L74.7 138.3 L74.8 139.1 L74.9 139.8 L75.1 140.4 L75.4 141.1 L75.7 141.6 L76.1 142.2 L76.5 142.6 L76.9 143.1 L77.4 143.4\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M45.1 118.3 L45.6 118.7 L46.2 119.0 L46.7 119.2 L47.4 119.4 L48.0 119.5 L48.7 119.6 L49.4 119.6 L50.2 119.5 L50.9 119.4 L51.7 119.2 L52.4 119.0 L53.2 118.8 L54.0 118.5 L54.7 118.2 L55.5 117.8 L56.2 117.4 L56.9 117.0 L57.6 116.6 L58.2 116.2 L58.8 115.7 L59.4 115.3 L60.0 114.9 L60.5 114.5 L60.9 114.0 L61.3 113.7 L61.7 113.3 L62.0 113.0 L62.3 112.7 L62.5 112.4 L62.7 112.2 L62.8 112.1 L62.9 112.0 L62.9 111.9 L62.9 111.9\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M61.3 130.9 L61.8 131.2 L62.3 131.5 L62.9 131.7 L63.6 131.9 L64.3 132.0 L64.9 132.0 L65.7 132.0 L66.4 131.9 L67.2 131.8 L67.9 131.6 L68.7 131.4 L69.4 131.1 L70.2 130.8 L71.0 130.5 L71.7 130.1 L72.4 129.8 L73.1 129.3 L73.8 128.9 L74.4 128.5 L75.0 128.0 L75.6 127.6 L76.1 127.2 L76.6 126.8 L77.1 126.4 L77.5 126.0 L77.8 125.6 L78.1 125.3 L78.4 125.0 L78.6 124.8 L78.7 124.6 L78.8 124.5 L78.9 124.4 L78.9 124.4 L78.9 124.4\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M77.4 143.4 L78.0 143.8 L78.5 144.0 L79.2 144.2 L79.8 144.4 L80.5 144.4 L81.2 144.5 L81.9 144.4 L82.7 144.3 L83.4 144.2 L84.2 144.0 L84.9 143.8 L85.7 143.5 L86.5 143.2 L87.2 142.8 L87.9 142.5 L88.7 142.1\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M266.9 124.5 L266.9 124.4 L266.8 124.3 L266.6 124.1 L266.5 123.9 L266.2 123.7 L265.9 123.4 L265.6 123.0 L265.2 122.7 L264.8 122.3 L264.3 121.9 L263.8 121.4 L263.2 121.0 L262.6 120.6 L262.0 120.1 L261.3 119.7 L260.7 119.3 L259.9 118.9 L259.2 118.5 L258.5 118.2 L257.7 117.8 L256.9 117.6 L256.2 117.3 L255.4 117.1 L254.7 117.0 L253.9 116.9 L253.2 116.9 L252.5 116.9 L251.8 117.0 L251.2 117.1 L250.5 117.3 L250.0 117.6 L249.4 117.9 L248.9 118.3\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M250.9 136.9 L250.8 136.9 L250.7 136.7 L250.6 136.5 L250.4 136.3 L250.1 136.0 L249.8 135.7 L249.5 135.4 L249.1 135.0 L248.6 134.6 L248.1 134.2 L247.6 133.7 L247.0 133.3 L246.4 132.9 L245.8 132.4 L245.1 132.0 L244.4 131.6 L243.7 131.2 L243.0 130.8 L242.2 130.5 L241.4 130.2 L240.7 129.9 L239.9 129.7 L239.2 129.5 L238.4 129.4 L237.7 129.3 L236.9 129.3 L236.3 129.4 L235.6 129.5 L234.9 129.6 L234.3 129.8 L233.8 130.1 L233.3 130.5 L232.8 130.8\" fill=\"none\" style=\"stroke:var(--mint-300)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M265.1 105.7 L264.6 106.1 L264.2 106.6 L263.8 107.1 L263.5 107.6 L263.2 108.2 L263.0 108.9 L262.8 109.6 L262.7 110.3 L262.6 111.1 L262.6 111.8 L262.6 112.6 L262.6 113.4 L262.7 114.2 L262.8 115.0 L263.0 115.8 L263.2 116.6 L263.4 117.4 L263.7 118.2 L263.9 118.9 L264.2 119.6 L264.5 120.3 L264.8 121.0 L265.0 121.5 L265.3 122.1 L265.6 122.6 L265.9 123.0 L266.1 123.4 L266.3 123.8 L266.5 124.0 L266.7 124.2 L266.8 124.4 L266.9 124.5 L266.9 124.5 L266.9 124.5\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M248.9 118.3 L248.5 118.7 L248.1 119.2 L247.7 119.7 L247.4 120.3 L247.1 120.9 L246.9 121.6 L246.8 122.3 L246.7 123.0 L246.6 123.8 L246.6 124.5 L246.6 125.3 L246.7 126.1 L246.8 126.9 L246.9 127.8 L247.1 128.6 L247.3 129.4 L247.5 130.1 L247.7 130.9 L248.0 131.6 L248.3 132.3 L248.6 133.0 L248.9 133.6 L249.1 134.2 L249.4 134.7 L249.7 135.2 L249.9 135.6 L250.2 136.0 L250.4 136.3 L250.6 136.6 L250.7 136.7 L250.8 136.9 L250.9 137.0 L250.9 137.0 L250.9 136.9\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M232.8 130.8 L232.3 131.3 L231.9 131.8 L231.6 132.3 L231.3 132.9 L231.1 133.6 L230.9 134.2 L230.7 134.9 L230.6 135.7 L230.6 136.5 L230.6 137.2 L230.6 138.0 L230.7 138.8 L230.8 139.7 L231.0 140.5 L231.1 141.3 L231.3 142.1\" fill=\"none\" style=\"stroke:var(--mint-600)\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"160\" cy=\"44\" r=\"7.5\" style=\"fill:var(--pink)\" stroke=\"#FFFFFF\" stroke-width=\"2.5\"/>\n<text x=\"160\" y=\"72\" font-size=\"12\" font-weight=\"700\" text-anchor=\"middle\" style=\"fill:var(--ink)\">N501Y</text>\n<text x=\"22\" y=\"52\" font-size=\"9.5\" font-weight=\"600\" style=\"fill:var(--ink-2)\">ACE2 (human cell)</text>\n</svg>";

    var log = document.getElementById("chat-log");
    var chipsBox = document.getElementById("chips");
    var form = document.getElementById("chat-form");
    var input = document.getElementById("chat-q");
    var nbLog = document.getElementById("nb-log");
    var nbFiles = document.getElementById("nb-files");
    var nbSteps = document.querySelectorAll(".nb-step");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var done = {};
    var busy = false;

    var AVATAR = '<figure class="coco coco-xs"><img src="img/coco-avatar.png" alt="" onerror="this.parentNode.classList.add(\'missing\')"><figcaption>Coco</figcaption></figure>';

    /* ---------- the 3 steps ---------- */
    var STEPS = {
        protocol: {
            n: 1,
            label: "My negative control shows Ct 36. Did I ruin my experiment?",
            reply: [
                'Not ruined, but this run <b>isn\'t valid yet</b>. Your protocol says the negative control (water, no RNA) must show <b>no amplification</b>.',
                'A late Ct like 36 usually means a tiny bit of <b>contamination</b>, often from the positive control. For the next run:' +
                '<ul class="tips"><li>Change pipette tips between every well</li><li>Add the positive control <b>last</b></li><li>Wipe the bench with 10% bleach before setup</li></ul>' +
                '<span class="src"><i></i>Source: your protocol, step 7 (controls)</span>'
            ],
            notebook: "Run 1 marked invalid: negative control amplified (Ct 36). Fix planned: change tips, add positive control last, clean bench."
        },
        code: {
            n: 2,
            label: "Classify my samples as positive/negative and plot the Ct values.",
            reply: [
                'Sure! I\'ll use <b>run 2</b> (your negative control is clean there). Samples with Ct below 40 count as positive, as in your protocol. Here\'s the R code:' +
                '<pre class="code"><span class="c"># RT-qPCR result: positive if Ct &lt; 40</span>\n' +
                'd &lt;- <span class="k">read.csv</span>(<span class="s">"ct_values_run2.csv"</span>)\n' +
                'd$result &lt;- <span class="k">ifelse</span>(d$Ct &lt; 40, <span class="s">"Positive"</span>, <span class="s">"Negative"</span>)\n' +
                '<span class="k">barplot</span>(d$Ct, names.arg = d$sample)\n' +
                '<span class="k">abline</span>(h = 40, lty = 2)</pre>' +
                'I won\'t run anything until you say so.'
            ],
            approve: true,
            after: [
                '<span class="ok"><i></i>Approved by you &middot; ran in 0.3 s</span>' +
                '<div class="chart">' + CT_SVG + '</div>' +
                '<b>4 positive, 2 negative.</b> Lower Ct means more viral RNA, so S1 had the most. ' +
                '<b>S4 (Ct 38.5)</b> is a weak positive right next to the cutoff, so your protocol recommends retesting it.'
            ],
            notebook: "Run 2 analyzed: 4 positive, 2 negative. S4 (Ct 38.5) flagged for retest. Code + plot saved."
        },
        protein: {
            n: 3,
            label: "Why did the Alpha variant spread faster?",
            reply: [
                'Let\'s look at the virus\'s <b>spike protein</b>, at the part that grabs our cells: the <b>receptor-binding domain</b>. I predicted its 3D structure with ESMFold:' +
                '<div class="chart rbd">' + RBD_SVG + '</div>' +
                '<div class="legend"><span><i class="lg-helix"></i>α-helix</span><span><i class="lg-sheet"></i>β-sheet</span><span><i class="lg-loop"></i>loop</span><span><i class="lg-mut"></i>mutation</span><span><i class="lg-ace"></i>ACE2</span></div>',
                'In Alpha, position 501 changed from asparagine to tyrosine (<b>N501Y</b>). It sits right where the virus touches the ACE2 receptor, and helps it <b>hold on more tightly</b>. That\'s one reason Alpha spread faster. Omicron carries this mutation too!'
            ],
            notebook: "Structure saved: spike receptor-binding domain, N501Y highlighted at the ACE2 contact.",
            file: "spike_rbd_structure.pdb"
        }
    };
    var ORDER = ["protocol", "code", "protein"];

    /* ---------- helpers ---------- */
    function scrollDown() {
        log.scrollTo({ top: log.scrollHeight, behavior: reduce ? "auto" : "smooth" });
    }

    function addMe(text) {
        var row = document.createElement("div");
        row.className = "row me";
        var b = document.createElement("div");
        b.className = "bubble-me";
        b.textContent = text; /* user text is never inserted as HTML */
        row.appendChild(b);
        log.appendChild(row);
        scrollDown();
    }

    function addCoco(html, extraClass) {
        var row = document.createElement("div");
        row.className = "row coco-row";
        row.innerHTML = AVATAR + '<div class="bubble-coco ' + (extraClass || "") + '">' + html + "</div>";
        log.appendChild(row);
        scrollDown();
        return row;
    }

    function typing() {
        var row = document.createElement("div");
        row.className = "row coco-row typing-row";
        row.innerHTML = AVATAR + '<div class="bubble-coco typing" aria-label="Coco is typing"><span></span><span></span><span></span></div>';
        log.appendChild(row);
        scrollDown();
        return row;
    }

    /* show Coco's messages one by one, with a short "typing" pause before each */
    function say(parts, cls, then) {
        var i = 0;
        function next() {
            if (i >= parts.length) { if (then) then(); return; }
            var t = typing();
            var wait = reduce ? 150 : Math.min(1400, 600 + parts[i].replace(/<[^>]+>/g, "").length * 6);
            setTimeout(function () {
                t.remove();
                addCoco(parts[i], cls);
                i++;
                next();
            }, wait);
        }
        next();
    }

    function saveToNotebook(text, file) {
        var li = document.createElement("li");
        li.className = "nb-new";
        li.textContent = text;
        nbLog.appendChild(li);
        if (file) {
            var f = document.createElement("li");
            f.innerHTML = '<i class="pdb"></i>' + file;
            nbFiles.appendChild(f);
        }
        var saved = document.createElement("div");
        saved.className = "row saved-row";
        saved.innerHTML = '<span class="saved"><i></i>Saved to Experiment 4 notebook</span>';
        log.appendChild(saved);
        scrollDown();
        setTimeout(function () { li.classList.remove("nb-new"); }, 1600);
    }

    function markStep(key) {
        done[key] = true;
        for (var i = 0; i < nbSteps.length; i++) {
            if (nbSteps[i].getAttribute("data-step") === key) nbSteps[i].classList.add("done");
        }
    }

    /* ---------- chips ---------- */
    function renderChips() {
        chipsBox.innerHTML = "";
        var left = ORDER.filter(function (k) { return !done[k]; });
        if (!left.length) {
            var r = document.createElement("button");
            r.type = "button";
            r.className = "chip-q restart";
            r.textContent = "Start the demo over";
            r.addEventListener("click", restart);
            chipsBox.appendChild(r);
            return;
        }
        ORDER.forEach(function (k) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = "chip-q" + (done[k] ? " used" : "");
            b.disabled = !!done[k] || busy;
            b.innerHTML = '<span class="num">' + STEPS[k].n + "</span>";
            b.appendChild(document.createTextNode(STEPS[k].label));
            b.addEventListener("click", function () { run(k); });
            chipsBox.appendChild(b);
        });
    }

    function setBusy(v) {
        busy = v;
        input.disabled = v;
        renderChips();
    }

    /* ---------- running a step ---------- */
    function run(key) {
        if (busy || done[key]) return;
        var s = STEPS[key];
        setBusy(true);
        addMe(s.label);
        say(s.reply, key === "protein" || key === "code" ? "wide" : "", function () {
            if (s.approve) {
                askApproval(key);
            } else {
                finish(key);
            }
        });
    }

    function askApproval(key) {
        var row = document.createElement("div");
        row.className = "row approve-row";
        row.innerHTML = '<button type="button" class="act go">Approve &amp; run</button><button type="button" class="act">Explain line 3 first</button>';
        log.appendChild(row);
        scrollDown();
        var btns = row.querySelectorAll("button");
        btns[0].addEventListener("click", function () {
            row.remove();
            addMe("Approve & run");
            say(STEPS[key].after, "wide", function () { finish(key); });
        });
        btns[1].addEventListener("click", function () {
            btns[1].remove();
            addMe("Explain line 3 first");
            say(['Line 3 checks each sample: if its Ct is <b>below 40</b>, it\'s labeled "Positive", otherwise "Negative". Samples with no amplification have no Ct at all, so they count as negative.'], "", function () {
                log.appendChild(row);
                scrollDown();
            });
        });
    }

    function finish(key) {
        markStep(key);
        saveToNotebook(STEPS[key].notebook, STEPS[key].file);
        busy = false;
        input.disabled = false;
        if (ORDER.every(function (k) { return done[k]; })) {
            setBusy(true);
            say(['That\'s one full experiment: <b>protocol &rarr; data &rarr; protein</b>, all saved in one notebook. Want me in your own lab?' +
                '<a class="btn solid cta-inline" href="index.html#start">Get early access</a>'], "", function () { setBusy(false); });
        } else {
            renderChips();
        }
    }

    function restart() {
        done = {};
        log.innerHTML = "";
        nbLog.innerHTML = '<li>Protocol uploaded &middot; 9 steps</li>';
        var extra = nbFiles.querySelectorAll("li");
        for (var i = 2; i < extra.length; i++) extra[i].remove();
        for (var j = 0; j < nbSteps.length; j++) nbSteps[j].classList.remove("done");
        greet();
    }

    /* ---------- free text ---------- */
    form.addEventListener("submit", function (e) {
        e.preventDefault();
        var q = input.value.trim();
        if (!q || busy) return;
        input.value = "";
        addMe(q);
        setBusy(true);
        say(['Good question! In this demo I can only answer the example questions below. Once early access opens, the real Coco will answer anything about <b>your own</b> experiment.'], "", function () { setBusy(false); });
    });

    /* ---------- start ---------- */
    function greet() {
        setBusy(true);
        say([
            'Hi, I\'m <b>Coco</b>! Today we\'re running an <b>RT-qPCR lab practice</b> that detects SARS-CoV-2 RNA, the virus behind COVID-19. It uses synthetic control samples, no real patient samples.',
            'I\'ve already read your protocol and your data. Pick a question below to see how I help at each step.'
        ], "", function () { setBusy(false); });
    }
    greet();
})();
