/* =====================================================================
   track.js: small event log for the class experiment (landing + notebook)

   Every event becomes one row in the Google Sheet tab "events":
     visitor_id | session_id | time | page | event | detail | device | utm | group

   - visitor_id = the same 6-letter "user" cookie the landing page uses
   - session_id = new for each browser tab (sessionStorage)
   - group      = A/B test: "greet" (Coco speaks first) or "quiet" (no greeting),
                  picked from the visitor ID, so a visitor always stays in one group
   - We NEVER log what people type. "detail" is only a short label we choose.
   - No tracking when presenter mode is on (?presenter), when the page is opened
     from a file, on localhost, or on Netlify preview links (dev--...).
     Add ?tracktest to a localhost or preview link to test it; those rows get utm = "test".
   ===================================================================== */
(function () {
    /* same Apps Script /exec URL as ADDR_SCRIPT in js/copilab.js */
    var TRACK_URL = "https://script.google.com/macros/s/AKfycbzvkrxDJt4FnqHQ9vWYrqw24y0rm9rTe4t6iQ5BNFWmmfpB6TrDVezuLoDyhjjEjFs/exec";
    var PRESENTER_KEY = "copilab.presenter";

    function get(store, k) { try { return window[store].getItem(k); } catch (e) { return null; } }
    function set(store, k, v) { try { window[store].setItem(k, v); } catch (e) { } }

    /* presenter mode: ?presenter turns it on, ?visitor turns it off (same as the notebook) */
    var qs = location.search;
    if (/[?&]presenter\b/.test(qs)) set("localStorage", PRESENTER_KEY, "1");
    if (/[?&]visitor\b/.test(qs)) { try { localStorage.removeItem(PRESENTER_KEY); } catch (e) { } }
    if (/[?&]tracktest\b/.test(qs)) set("sessionStorage", "copilab.tracktest", "1");
    var testing = get("sessionStorage", "copilab.tracktest") === "1";

    /* ---------- who / where ---------- */
    function cookie(name) {
        var parts = ("; " + document.cookie).split("; " + name + "=");
        return parts.length === 2 ? parts.pop().split(";").shift() : null;
    }
    function visitorId() {   /* same cookie + format as copilab.js, so both pages agree */
        var id = cookie("user");
        if (id) return id;
        id = Math.random().toString(36).substring(2, 8).toUpperCase();
        document.cookie = "user=" + id + "; expires=" + new Date(Date.now() + 180 * 864e5).toUTCString() + "; path=/";
        return id;
    }
    function sessionId() {
        var s = get("sessionStorage", "copilab.session");
        if (!s) { s = Math.random().toString(36).substring(2, 10); set("sessionStorage", "copilab.session", s); }
        return s;
    }
    /* keep the ?utm=... from the landing link for the whole visit, so notebook events carry it too */
    function utm() {
        if (testing) return "test";
        var u = new URLSearchParams(qs).get("utm");
        if (u) { u = u.slice(0, 40); set("sessionStorage", "copilab.utm", u); return u; }
        return get("sessionStorage", "copilab.utm") || "";
    }
    /* A/B: add up the letters of the visitor ID; even = greet, odd = quiet */
    function groupOf(id) {
        var sum = 0;
        for (var i = 0; i < id.length; i++) sum += id.charCodeAt(i);
        return sum % 2 === 0 ? "greet" : "quiet";
    }
    function stamp() {
        var d = new Date();
        function p(n) { return n < 10 ? "0" + n : n; }
        return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " +
            p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
    }

    var VID = visitorId();
    var GROUP = groupOf(VID);
    var PAGE = /notebook/.test(location.pathname) ? "notebook" : (/demo/.test(location.pathname) ? "demo" : "landing");
    var DEVICE = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ? "mobile" : "desktop";

    function presenter() { return get("localStorage", PRESENTER_KEY) === "1"; }
    function allowed() {
        if (presenter()) return false;
        if (location.protocol === "file:") return false;
        var h = location.hostname;
        if ((h === "localhost" || h === "127.0.0.1") && !testing) return false;
        if (h.indexOf("--") !== -1 && !testing) return false;   /* Netlify preview / branch links */
        return true;
    }

    /* ---------- send one event (fire and forget, never blocks the page) ---------- */
    function track(event, detail) {
        if (!allowed()) return;
        var row = {
            visitor_id: VID, session_id: sessionId(), time: stamp(), page: PAGE,
            event: String(event).slice(0, 40), detail: detail == null ? "" : String(detail).slice(0, 60),
            device: DEVICE, utm: utm(), group: GROUP
        };
        var url = TRACK_URL + "?action=event&data=" + encodeURIComponent(JSON.stringify(row));
        try {
            if (navigator.sendBeacon && navigator.sendBeacon(url)) return;
        } catch (e) { }
        try { fetch(url, { method: "POST", mode: "no-cors", keepalive: true }); } catch (e) { }
    }

    /* ---------- time on page: seconds the page was actually visible ---------- */
    var shownAt = document.visibilityState === "hidden" ? null : Date.now();
    function flushTime() {
        if (shownAt === null) return;
        var sec = Math.round((Date.now() - shownAt) / 1000);
        shownAt = null;
        if (sec >= 1) track("time_on_page", sec);
    }
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") flushTime();
        else if (shownAt === null) shownAt = Date.now();
    });
    window.addEventListener("pagehide", flushTime);

    /* ---------- landing page buttons and links: <a data-cta="hero_button"> ---------- */
    document.addEventListener("click", function (e) {
        var el = e.target.closest ? e.target.closest("[data-cta]") : null;
        if (el) track("cta_click", el.getAttribute("data-cta"));
    }, true);

    window.CopilabTrack = { track: track, group: GROUP, visitorId: VID, presenter: presenter };
})();

/* page-open events */
if (window.CopilabTrack) {
    window.CopilabTrack.track(/notebook/.test(location.pathname) ? "notebook_open" : (/demo/.test(location.pathname) ? "demo_open" : "landing_view"));
}
