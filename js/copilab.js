/* Google Apps Script web app (/exec URL) that writes rows into the Google Sheet.
   To use your own Sheet, paste your /exec URL here AND in js/track.js (see README.md). */
var ADDR_SCRIPT = "https://script.google.com/macros/s/AKfycbzvkrxDJt4FnqHQ9vWYrqw24y0rm9rTe4t6iQ5BNFWmmfpB6TrDVezuLoDyhjjEjFs/exec";

/* Local runs (netlify dev, localhost) don't write to the Sheet, so testing never mixes with real
   visitors. Add ?sheet to the address (e.g. http://localhost:8888/?sheet) to send rows anyway. */
if ((location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) &&
    !/[?&]sheet\b/.test(location.search)) {
    ADDR_SCRIPT = "";
}


/* ---------- device (mobile or desktop) ---------- */
var mobile = "desktop";
if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
    mobile = "mobile";
}

/* ---------- utm: add ?utm=insta (or kakao, everytime...) to the link you post ---------- */
var urlParams = new URLSearchParams(location.search);
var utm = urlParams.get("utm");

/* ---------- time stamp: 2026-11-03 13:05:09 ---------- */
function padValue(value) {
    return (value < 10) ? "0" + value : value;
}

function getTimeStamp() {
    var date = new Date();
    return date.getFullYear() + "-" + padValue(date.getMonth() + 1) + "-" + padValue(date.getDate()) +
        " " + padValue(date.getHours()) + ":" + padValue(date.getMinutes()) + ":" + padValue(date.getSeconds());
}

/* ---------- cookie id: the same browser keeps the same 6-letter id for 6 months ---------- */
function getCookieValue(name) {
    var value = "; " + document.cookie;
    var parts = value.split("; " + name + "=");
    if (parts.length === 2) {
        return parts.pop().split(";").shift();
    }
}

function setCookieValue(name, value, days) {
    var expires = "";
    if (days) {
        var date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        expires = "; expires=" + date.toUTCString();
    }
    document.cookie = name + "=" + (value || "") + expires + "; path=/";
}

function getUVfromCookie() {
    var existingHash = getCookieValue("user");
    if (existingHash) {
        return existingHash;
    }
    var hash = Math.random().toString(36).substring(2, 8).toUpperCase();
    setCookieValue("user", hash, 180);
    return hash;
}

/* ---------- send one row to a sheet tab ---------- */
function insertRow(table, obj) {
    var url = ADDR_SCRIPT + "?action=insert&table=" + table +
        "&data=" + encodeURIComponent(JSON.stringify(obj));
    return axios.get(url);
}

/* =============================================================
   2. ON PAGE LOAD: log this visit to the "visitors" tab
   ============================================================= */
$(document).ready(function () {

    if (!ADDR_SCRIPT) {
        console.warn("Copilab: ADDR_SCRIPT is empty, so nothing is being saved. Paste your Apps Script /exec URL at the top of copilab.js.");
        return;
    }

    insertRow("visitors", {
        "id": getUVfromCookie(),
        "landingUrl": window.location.href,
        "ip": ip,
        "referer": document.referrer,
        "time_stamp": getTimeStamp(),
        "utm": utm,
        "device": mobile
    })
        .then(function (response) {
            console.log("visit saved", response.status);
        })
        .catch(function (error) {
            console.log("visit not saved", error);
        });
});

/* =============================================================
   3. ON BUTTON CLICK: save email + advice to the "tab_final" tab
      Both "Start for free" and "Request a demo" use this.
   ============================================================= */
function validateEmail(email) {
    var re = /^([\w-]+(?:\.[\w-]+)*)@((?:[\w-]+\.)*\w[\w-]{0,66})\.([a-z]{2,6}(?:\.[a-z]{2})?)$/i;
    return re.test(email);
}

$(".cta-submit").on("click", function () {
    var email = $.trim($("#submit-email").val());
    var advice = $.trim($("#submit-advice").val());
    var request = $(this).data("request");   /* "free" or "demo" */

    if (email === "" || !validateEmail(email)) {
        alert("Please enter a valid email so we can reach you.");
        return;
    }

    if (!ADDR_SCRIPT) {
        alert("Demo mode: the Apps Script URL is not set yet, so this was not saved.");
        return;
    }

    /* "request" is only stored if you add a 4th header named request in tab_final.
       Without that header it is simply ignored, so it is safe either way. */
    var finalData = {
        "id": getUVfromCookie(),
        "email": email,
        "advice": advice,
        "request": request
    };

    $.busyLoadFull("show");

    insertRow("tab_final", finalData)
        .then(function (response) {
            console.log("signup saved", response.status);
            $("#submit-email").val("");
            $("#submit-advice").val("");
            $.busyLoadFull("hide");
            $.fn.simplePopup({ type: "html", htmlSelector: "#popup" });
        })
        .catch(function (error) {
            console.log("signup not saved", error);
            $.busyLoadFull("hide");
            alert("Something went wrong. Please try again in a moment.");
        });
});
