/* إنجاز — تطبيق الموقع (بدون سيرفر، بدون مكتبات) */
(function () {
  "use strict";
  var D = window.ENJAZ;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $("#app");
  var LS = "enjaz:";

  /* ---------- مشاركة الموقع ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
  }
  function siteUrl() { return location.origin + location.pathname; }
  function legacyCopy(url) {
    try {
      var t = document.createElement("textarea");
      t.value = url;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.top = "-1000px";
      document.body.appendChild(t);
      t.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(t);
      return ok;
    } catch (e) { return false; }
  }
  function copyLink() {
    var url = siteUrl();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(url).then(function () { return true; }, function () { return legacyCopy(url); });
    }
    return Promise.resolve(legacyCopy(url));
  }
  function shareSite(btn) {
    var url = siteUrl();
    var data = {
      title: (D.meta && D.meta.name ? D.meta.name : "إنجاز") + " — دليل الإجراءات الحكومية",
      text: "دليل الإجراءات الحكومية في مصر: الورق والرسوم والمكتب والوقت.",
      url: url
    };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
      return;
    }
    copyLink().then(function (ok) {
      if (ok) {
        toast("اتنسخ الرابط ✓");
        if (btn) {
          btn.classList.add("done");
          setTimeout(function () { btn.classList.remove("done"); }, 1800);
        }
      } else {
        toast("الرابط: " + url);
      }
    });
  }

  /* ---------- أدوات نص عربي ---------- */
  var DIAC = /[\u064B-\u0652\u0670\u0640]/g;
  function norm(s) {
    return (s || "")
      .toString()
      .replace(DIAC, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }
  var SYN = {
    "كارنيه": "بطاقه رقم قومي هويه",
    "باسبور": "جواز سفر",
    "باسبورت": "جواز سفر",
    "سواقه": "رخصه قياده",
    "جيش": "تجنيد موقف",
    "فيش": "صحيفه حاله جنائيه تشغيل",
    "تشبيه": "صحيفه حاله جنائيه",
    "وكاله": "توكيل توثيق",
    "شقه": "عقار شهر عقاري تسجيل",
    "عقار": "شهر عقاري تسجيل ملكيه",
    "شركه": "سجل تجاري منشاه",
    "علاج": "تامين صحي بطاقه",
    "ميلاد": "شهاده ميلاد",
    "قومي": "رقم قومي بطاقه",
    "جواز": "جواز سفر",
    "رخصه": "رخصه قياده مرور",
    "تجنيد": "موقف تجنيد جيش",
    "مستخرج": "مستخرج سجل تجاري شهاده",
    "توثيق": "توكيل شهر عقاري",
    "اقامه": "عنوان اقامه بطاقه",
    "تجديد": "تجديد"
  };
  function expand(q) {
    var n = norm(q), out = [n];
    Object.keys(SYN).forEach(function (k) {
      if (n.indexOf(k) > -1) out.push(SYN[k]);
    });
    return out.join(" ");
  }

  function esc(s) {
    return (s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- فهرس البحث ---------- */
  var INDEX = D.procedures.map(function (p) {
    var key = [p.title, p.short, (p.keywords || []).join(" "), p.variants.map(function (v) { return v.label; }).join(" ")].join(" ");
    var body = [];
    p.variants.forEach(function (v) {
      (v.docs || []).forEach(function (d) { body.push(d); });
      (v.where || []).forEach(function (w) { body.push(w); });
    });
    (p.faq || []).forEach(function (f) { body.push(f.q + " " + f.a); });
    return { p: p, key: norm(key), body: norm(body.join(" ")) };
  });

  function search(q) {
    var terms = expand(q).split(" ").filter(function (t) { return t.length > 1; });
    if (!terms.length) return [];
    var res = [];
    INDEX.forEach(function (row) {
      var keyHits = 0, bodyHits = 0;
      terms.forEach(function (t) {
        if (row.key.indexOf(t) > -1) keyHits++;
        else if (row.body.indexOf(t) > -1) bodyHits++;
      });
      var score = keyHits * 5 + bodyHits;
      if (keyHits > 0 || bodyHits >= 2) res.push({ p: row.p, score: score });
    });
    return res.sort(function (a, b) { return b.score - a.score; });
  }

  /* ---------- تخزين الشيك ليست ---------- */
  function chkKey(pid, vid) { return LS + "chk:" + pid + ":" + vid; }
  function getChk(pid, vid) {
    try { return JSON.parse(localStorage.getItem(chkKey(pid, vid)) || "[]"); } catch (e) { return []; }
  }
  function setChk(pid, vid, arr) {
    try { localStorage.setItem(chkKey(pid, vid), JSON.stringify(arr)); } catch (e) {}
  }

  /* ---------- بناء الصفحات ---------- */
  function head(title, sub) {
    return '<div class="pagehead"><h1>' + title + "</h1>" + (sub ? '<p class="sub">' + sub + "</p>" : "") + "</div>";
  }

  function feeTable(v) {
    if (v.fee && v.fee.length) {
      var rows = v.fee.map(function (f) {
        return "<tr><td>" + esc(f.t) + '</td><td class="amt">' + esc(f.a) + "</td><td>" + esc(f.n || "") + "</td></tr>";
      }).join("");
      return '<div class="tablewrap"><table class="fees"><thead><tr><th>البند</th><th>المبلغ</th><th>ملاحظة</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
    }
    return '<div class="warn"><strong>الرسوم غير معلنة رسميًا.</strong> ' + esc(v.feeNote || "اسأل الجهة قبل ما تروح.") + "</div>";
  }

  function checklist(pid, v) {
    var saved = getChk(pid, v.id);
    var items = (v.docs || []).map(function (d, i) {
      var on = saved.indexOf(i) > -1;
      return '<li><label class="chk"><input type="checkbox" data-i="' + i + '"' + (on ? " checked" : "") + '><span>' + esc(d) + "</span></label></li>";
    }).join("");
    var total = (v.docs || []).length;
    return (
      '<section class="block"><div class="blockhead"><h2>الورق المطلوب</h2><span class="count" id="cnt">' +
      "تم " + saved.length + " من " + total + '</span></div>' +
      '<ul class="checklist" id="docs">' + items + "</ul>" +
      '<div class="progress"><i id="bar" style="width:' + (total ? (saved.length / total) * 100 : 0) + '%"></i></div>' +
      '<div class="actions"><button class="btn" id="printBtn">طباعة</button>' +
      '<button class="btn ghost" id="waBtn">ابعت الورق على واتس</button>' +
      '<button class="btn ghost" id="resetBtn">مسح العلامات</button></div></section>'
    );
  }

  function feedbackBlock(p, v) {
    var msg = "فيه معلومة غلط في إنجاز:\n" + p.title + " — " + v.label + "\n" + siteUrl() + "#/p/" + p.id + "/" + v.id + "\n\nالمعلومة الغلط: ";
    return '<section class="block fb"><div class="blockhead"><h2>فيه معلومة غلط؟</h2>' +
      '<a class="btn ghost" href="' + waLink(msg) + '" target="_blank" rel="noopener">قولّي على واتس</a></div>' +
      '<p class="tiny">لو لقيت رقم أو مستند اتغير، ابعتلي اسم الإجراء واللينك بيتحطوا لوحدهم في الرسالة.</p></section>';
  }

  function sourcesBlock(p) {
    var s = (p.sources || []).map(function (x) {
      return '<li><a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + "</a></li>";
    }).join("");
    var flags = (p.flags || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("");
    return (
      '<section class="block src"><h2>المصادر</h2>' +
      '<p class="tiny">اتأكدنا من الأرقام والمستندات من المصادر الرسمية دي بتاريخ ' + esc(p.checked || D.meta.review) + ".</p>" +
      '<ul class="links">' + s + "</ul>" +
      (flags ? '<div class="flagbox"><strong>خد بالك:</strong><ul>' + flags + "</ul></div>" : "") +
      "</section>"
    );
  }

  function faqBlock(p) {
    if (!p.faq || !p.faq.length) return "";
    return (
      '<section class="block"><h2>أسئلة بتتكرر</h2>' +
      p.faq.map(function (f) {
        return '<details class="qa"><summary>' + esc(f.q) + "</summary><p>" + esc(f.a) + "</p></details>";
      }).join("") + "</section>"
    );
  }

  /* ---------- زرار الإعجاب (بيتسجل كحدث في العدّاد، من غير رقم ظاهر) ---------- */
  function likeIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.3 4.9 13a4.6 4.6 0 0 1 6.5-6.5l.6.6.6-.6A4.6 4.6 0 0 1 19.1 13z"/></svg>';
  }
  function likeDone(key) {
    try { return localStorage.getItem("enjaz:like:" + key) === "1"; } catch (e) { return false; }
  }
  function likeBlock(key, label) {
    var done = likeDone(key);
    return '<div class="likebar">' +
      '<button class="likebtn" type="button" data-like="' + esc(key) + '"' + (done ? " disabled" : "") + ">" +
      likeIcon() + '<span class="lbl">' + (done ? "تمام، شكرًا" : esc(label)) + "</span></button>" +
      (done ? '<span class="likenote">وصلنا إنه فادك</span>' : "") +
      '<span class="likecount" data-like-count="' + esc(key) + '" hidden></span>' + "</div>";
  }
  /* عدد الإعجابات: بيتقرأ من عدّاد GoatCounter العام لو الحساب متظبط وسمح بالعرض.
     لو مفيش حساب أو الطلب فشل، مفيش رقم بيظهر خالص. */
  function paintLikeCounts() {
    if (!GA) return;
    [].slice.call(document.querySelectorAll("[data-like-count]")).forEach(function (el) {
      var key = el.getAttribute("data-like-count");
      var url = "https://" + GA + ".goatcounter.com/counter/like%2F" + encodeURIComponent(key) + ".json";
      fetch(url, { mode: "cors" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var n = j && j.count ? parseInt(String(j.count).replace(/[^0-9]/g, ""), 10) : null;
        if (n && n > 0) {
          el.textContent = n + (n === 1 ? " شخص قال إنه فادك" : " أشخاص قالوا إنه فادك");
          el.hidden = false;
        }
      }).catch(function () {});
    });
  }
  function wireLikes() {
    document.addEventListener("click", function (e) {
      var t = e.target, b = (t && t.closest) ? t.closest("[data-like]") : null;
      if (!b || b.disabled) return;
      var key = b.getAttribute("data-like");
      try { localStorage.setItem("enjaz:like:" + key, "1"); } catch (err) {}
      b.disabled = true;
      var lbl = b.querySelector(".lbl");
      if (lbl) lbl.textContent = "تمام، شكرًا";
      var bar = b.parentNode;
      if (bar && !bar.querySelector(".likenote")) {
        var n = document.createElement("span");
        n.className = "likenote";
        n.textContent = "وصلنا إنه فادك";
        bar.appendChild(n);
      }
      gaSend({ path: "like/" + key, title: "إعجاب: " + key, event: true, no_session: true });
      toast("شكرًا — سجلنا إنه فادك");
    });
  }

  function renderProcedure(pid, vid) {
    var p = D.procedures.filter(function (x) { return x.id === pid; })[0];
    if (!p) return renderHome();
    var v = (p.variants.filter(function (x) { return x.id === vid; })[0]) || p.variants[0];
    var tabs = p.variants.map(function (x) {
      return '<a class="tab' + (x.id === v.id ? " on" : "") + '" href="#/p/' + p.id + "/" + x.id + '">' + esc(x.label) + "</a>";
    }).join("");
    var where = (v.where || []).map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("");
    var mis = (v.mistakes || []).map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("");
    app.innerHTML =
      '<a class="back" href="#/">→ كل الإجراءات</a>' +
      head('<span class="ico big">' + p.icon + "</span>" + esc(p.title), esc(p.intro)) +
      '<div class="tabs">' + tabs + "</div>" +
      '<p class="tiny checkedline">آخر مراجعة للصفحة: ' + esc(p.checked || D.meta.review) +
        (D.meta.build ? " · آخر تحديث للموقع: " + esc(D.meta.build) : "") + "</p>" +
      checklist(p.id, v) +
      '<section class="block"><h2>الرسوم</h2>' + feeTable(v) + "</section>" +
      '<section class="block"><h2>فين تروح</h2><ul class="bullets">' + where + "</ul>" +
      (v.time ? '<p class="time"><strong>المدة:</strong> ' + esc(v.time) + "</p>" : "") + "</section>" +
      (mis ? '<section class="block"><h2>أخطاء بترجّع الناس من غير ما يخلصوا</h2><ul class="bullets bad">' + mis + "</ul></section>" : "") +
      faqBlock(p) + sourcesBlock(p) +
      reminderBlock(p, v) +
      '<section class="block"><h2>الشرح ده فادك؟</h2>' + likeBlock(p.id, "أيوه، فادني") + "</section>" +
      feedbackBlock(p, v);
    wireChecklist(p.id, v);
    document.title = p.title + " — " + D.meta.name;
  }

  function wireChecklist(pid, v) {
    var box = $("#docs");
    if (!box) return;
    var total = (v.docs || []).length;
    function refresh() {
      var on = [].slice.call(box.querySelectorAll("input:checked")).map(function (i) { return +i.dataset.i; });
      setChk(pid, v.id, on);
      $("#cnt").textContent = "تم " + on.length + " من " + total;
      $("#bar").style.width = (total ? (on.length / total) * 100 : 0) + "%";
    }
    box.addEventListener("change", refresh);
    $("#printBtn").addEventListener("click", function () {
      window.open("print.html?p=" + encodeURIComponent(pid) + "&v=" + encodeURIComponent(v.id), "_blank");
    });
    $("#resetBtn").addEventListener("click", function () {
      [].slice.call(box.querySelectorAll("input")).forEach(function (i) { i.checked = false; });
      refresh();
    });
    var remBtn = $("#remBtn");
    if (remBtn) remBtn.addEventListener("click", function () {
      var pr = D.procedures.filter(function (x) { return x.id === pid; })[0];
      if (!pr) return;
      var inp = $("#remDate");
      var day = (inp && inp.value) ? inp.value : isoDay(new Date());
      downloadIcs(pr, v, day);
    });
    $("#waBtn").addEventListener("click", function () {
      var lines = ["ورق " + v.label + " — " + document.querySelector(".pagehead h1").textContent.trim()];
      (v.docs || []).forEach(function (d, i) {
        var cb = box.querySelector('input[data-i="' + i + '"]');
        lines.push((cb && cb.checked ? "✅ " : "▫️ ") + d);
      });
      lines.push("من دليل إنجاز");
      var url = "https://wa.me/?text=" + encodeURIComponent(lines.join("\n"));
      window.open(url, "_blank");
    });
  }

  /* ---------- تذكير على التقويم (.ics) ---------- */
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function isoDay(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function icsDay(d) { return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function icsEsc(t) { return String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  function buildIcs(p, v, dayStr) {
    var d = new Date(dayStr + "T09:00:00");
    var next = new Date(d.getTime() + 86400000);
    var now = new Date();
    var stamp = now.getUTCFullYear() + pad2(now.getUTCMonth() + 1) + pad2(now.getUTCDate()) + "T" +
      pad2(now.getUTCHours()) + pad2(now.getUTCMinutes()) + pad2(now.getUTCSeconds()) + "Z";
    var url = siteUrl() + "#/p/" + p.id + "/" + v.id;
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Enjaz//Guide AR//AR",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + p.id + "-" + v.id + "-" + icsDay(d) + "@enjaz",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + icsDay(d),
      "DTEND;VALUE=DATE:" + icsDay(next),
      "SUMMARY:" + icsEsc("إنجاز: " + p.title + " — " + v.label),
      "DESCRIPTION:" + icsEsc("تذكير بخطوات " + p.title + " (" + v.label + "). الورق والرسوم: " + url),
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + icsEsc("بكرة موعد " + p.title),
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ];
    return lines.map(foldIcs).join("\r\n") + "\r\n";
  }
  /* تقصير السطور على 73 بايت من غير ما يقطع حرف عربي (RFC 5545) */
  function foldIcs(line) {
    var out = [], cur = "", bytes = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i), c = line.charCodeAt(i);
      var len = c < 128 ? 1 : (c < 2048 ? 2 : 3);
      if (bytes + len > 73) { out.push(cur); cur = " " + ch; bytes = 1 + len; }
      else { cur += ch; bytes += len; }
    }
    out.push(cur);
    return out.join("\r\n");
  }
  function reminderBlock(p, v) {
    var d = new Date(); d.setDate(d.getDate() + 30);
    return '<section class="block rem"><div class="blockhead"><h2>تذكير على التقويم</h2></div>' +
      '<p class="tiny">اختار اليوم اللي تحب تفتكر فيه، وهننزّل ملف تقويم (.ics) بيفتح في تقويم الموبايل — من غير حساب ومن غير نت.</p>' +
      '<div class="remrow"><label for="remDate">يوم التذكير</label>' +
      '<input id="remDate" type="date" value="' + isoDay(d) + '" min="' + isoDay(new Date()) + '">' +
      '<button class="btn" id="remBtn" type="button" data-ics="' + esc(p.id) + "|" + esc(v.id) + '">نزّل التذكير</button></div>' +
      "</section>";
  }
  function downloadIcs(p, v, dayStr) {
    var txt = buildIcs(p, v, dayStr);
    var blob = new Blob([txt], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "enjaz-" + p.id + ".ics";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
    toast("التذكير اتنزّل — افتحه من ملفاتك وأضفه للتقويم");
  }

  function cardHtml(p) {
    return '<a class="card" href="#/p/' + p.id + "/" + p.variants[0].id + '">' +
      '<span class="ico">' + p.icon + "</span>" +
      "<h3>" + esc(p.title) + "</h3><p>" + esc(p.short) + "</p></a>";
  }

  function resultsHtml(q) {
    var v = (q || "").trim();
    if (!v) return "";
    var hits = search(v);
    return '<div class="block"><h2>نتيجة البحث عن «' + esc(v) + '»</h2>' +
      (hits.length
        ? '<div class="grid">' + hits.map(function (h) { return cardHtml(h.p); }).join("") + "</div>"
        : '<p class="empty">مفيش نتيجة. جرّب كلمة تانية زي «بطاقة» أو «فيش» أو «توكيل».</p>') +
      "</div>";
  }

  function sectOf(p) { return p.section || "papers"; }

  function sectionsHtml() {
    return (D.sections || []).map(function (s) {
      var ps = D.procedures.filter(function (p) { return sectOf(p) === s.id; });
      if (!ps.length) return "";
      var chk = ps[0].checked || D.meta.review;
      return '<section class="block sect" id="sec-' + s.id + '">' +
        '<div class="blockhead"><h2>' + esc(s.t) + ' <span class="pillcount">' + ps.length + "</span></h2>" +
        '<span class="tiny">آخر مراجعة ' + esc(chk) + "</span></div>" +
        (s.d ? '<p class="secd">' + esc(s.d) + "</p>" : "") +
        '<div class="grid">' + ps.map(cardHtml).join("") + "</div></section>";
    }).join("");
  }

  function sectionChips() {
    return '<div class="seclist">' + (D.sections || []).map(function (s) {
      return '<button type="button" class="secchip" data-go="sec-' + s.id + '">' + esc(s.t) + "</button>";
    }).join("") + "</div>";
  }

  /* ---------- ناقصك إيه؟ ---------- */
  function savedRows() {
    var rows = [];
    D.procedures.forEach(function (p) {
      p.variants.forEach(function (v) {
        var saved = getChk(p.id, v.id);
        if (!saved.length) return;
        var docs = v.docs || [];
        var missing = docs.filter(function (d, i) { return saved.indexOf(i) === -1; });
        rows.push({ p: p, v: v, have: saved.length, total: docs.length, missing: missing });
      });
    });
    return rows;
  }

  function missingText(r) {
    var t = "ناقصني في " + r.p.title + " (" + r.v.label + "):\n";
    if (!r.missing.length) return t + "- مفيش، الورق كله تمام.";
    return t + r.missing.map(function (m) { return "- " + m; }).join("\n");
  }

  function renderReady() {
    var rows = savedRows();
    if (!rows.length) {
      app.innerHTML = '<a class="back" href="#/">→ كل الإجراءات</a>' +
        head("ناقصك إيه؟", "افتح أي إجراء وعلّم على الورق اللي معاك، وهنا هنقولك الناقص بالظبط.") +
        '<div class="cta"><strong>مفيش علامات لسه</strong><span>اختار إجراء، وعلّم على اللي معاك من قائمة الورق.</span></div>' +
        '<section class="block"><div class="grid">' +
        D.procedures.slice(0, 6).map(cardHtml).join("") + "</div></section>";
      document.title = "ناقصك إيه؟ — " + D.meta.name;
      return;
    }
    var jrows = [];
    (D.journeys || []).forEach(function (j) {
      var k = journeyKey(j), saved = getChk(k.pid, k.vid);
      if (!saved.length) return;
      var docs = journeyDocs(j);
      jrows.push({ j: j, missing: docs.filter(function (d, i) { return saved.indexOf(i) === -1; }), total: docs.length, have: saved.length });
    });
    var done = rows.filter(function (r) { return !r.missing.length; }).length;
    var html = '<a class="back" href="#/">→ كل الإجراءات</a>' +
      head("ناقصك إيه؟", "دي الإجراءات اللي علّمت فيها. الناقص بس هو اللي تحت.") +
      '<p class="readycount"><strong>' + rows.length + "</strong> إجراء بدأته · <strong>" + done + "</strong> ورقهم كامل</p>" +
      (jrows.length ? '<div class="jrow">' + jrows.map(function (r) {
        return '<a class="cta" href="#/j/' + r.j.id + '"><strong>مسار ' + esc(r.j.t) + "</strong><span>ناقصك " +
          r.missing.length + " من " + r.total + " →</span></a>";
      }).join("") + "</div>" : "");
    html += rows.map(function (r, idx) {
      var body = r.missing.length
        ? '<ul class="bullets bad">' + r.missing.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul>"
        : '<p class="allgood">الورق كله تمام ✓</p>';
      return '<section class="block readycard" data-idx="' + idx + '">' +
        '<div class="blockhead"><h2><a href="#/p/' + r.p.id + "/" + r.v.id + '">' + esc(r.p.title) + "</a></h2>" +
        '<span class="count">' + (r.total - r.missing.length) + " من " + r.total + "</span></div>" +
        '<p class="tiny">' + esc(r.v.label) + "</p>" + body +
        '<div class="actions"><button class="btn ghost" data-copy="' + idx + '" type="button">انسخ الناقص</button>' +
        '<a class="btn ghost" href="' + waLink(missingText(r)) + '" target="_blank" rel="noopener">ابعته على واتس</a></div>' +
        "</section>";
    }).join("");
    html += '<div class="actions"><button class="btn" id="printReady" type="button">اطبع الصفحة</button></div>';
    app.innerHTML = html;
    [].slice.call(app.querySelectorAll("[data-copy]")).forEach(function (b) {
      b.addEventListener("click", function () {
        var r = rows[Number(b.getAttribute("data-copy"))];
        var txt = missingText(r);
        var done = function (ok) { toast(ok ? "اتنسخ ✓" : "مقدرتش أنسخ — حدد النص بإيدك"); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(legacyCopy(txt)); });
        } else done(legacyCopy(txt));
      });
    });
    var pr = $("#printReady");
    if (pr) pr.addEventListener("click", function () { window.print(); });
    document.title = "ناقصك إيه؟ — " + D.meta.name;
  }

  function waLink(text) { return "https://wa.me/201016741457?text=" + encodeURIComponent(text); }

  /* ---------- المسارات ---------- */
  function journeyDocs(j) {
    var list = [];
    j.steps.forEach(function (s, si) {
      if (!s.p) return;
      var pr = D.procedures.filter(function (x) { return x.id === s.p; })[0];
      if (!pr) return;
      var vv = pr.variants.filter(function (x) { return x.id === s.v; })[0] || pr.variants[0];
      (vv.docs || []).forEach(function (d) {
        if (list.indexOf(d) === -1) list.push(d);
      });
    });
    return list;
  }

  function journeyKey(j) { return { pid: "journey-" + j.id, vid: "all" }; }

  function renderJourney(jid) {
    var j = (D.journeys || []).filter(function (x) { return x.id === jid; })[0];
    if (!j) return renderHome();
    var k = journeyKey(j), saved = getChk(k.pid, k.vid);
    var steps = j.steps.map(function (s, i) {
      var n = '<span class="jnum">' + (i + 1) + "</span>";
      if (s.p) {
        var pr = D.procedures.filter(function (x) { return x.id === s.p; })[0];
        var vv = pr.variants.filter(function (x) { return x.id === s.v; })[0] || pr.variants[0];
        return '<li class="jstep">' + n + '<a class="jbody" href="#/p/' + pr.id + "/" + vv.id + '">' +
          "<b>" + esc(pr.title) + "</b><i>" + esc(vv.label) + "</i><em>" + esc(s.why) + "</em></a></li>";
      }
      return '<li class="jstep soon">' + n + '<div class="jbody"><b>' + esc(s.court) +
        "</b><i>مش مغطى بصفحة لسه</i><em>" + esc(s.why) + "</em></div></li>";
    }).join("");

    var docs = journeyDocs(j);
    var items = docs.map(function (d, i) {
      var on = saved.indexOf(i) > -1;
      return '<li><label class="chk"><input type="checkbox" data-i="' + i + '"' + (on ? " checked" : "") + "><span>" + esc(d) + "</span></label></li>";
    }).join("");
    var txt = "ورق مسار " + j.t + ":\n" + docs.map(function (d, i) {
      return (saved.indexOf(i) > -1 ? "[✓] " : "[ ] ") + d;
    }).join("\n");

    app.innerHTML = '<a class="back" href="#/">→ كل الإجراءات</a>' +
      head("مسار " + esc(j.t), esc(j.d)) +
      '<ol class="jsteps">' + steps + "</ol>" +
      '<section class="block"><div class="blockhead"><h2>ورق المسار كله</h2>' +
      '<span class="count" id="cnt">تم ' + saved.length + " من " + docs.length + "</span></div>" +
      '<ul class="checklist" id="docs">' + items + "</ul>" +
      '<div class="progress"><i id="bar" style="width:' + (docs.length ? (saved.length / docs.length) * 100 : 0) + '%"></i></div>' +
      '<div class="actions"><button class="btn" id="printBtn" type="button">اطبع</button>' +
      '<a class="btn ghost" href="' + waLink(txt) + '" target="_blank" rel="noopener">ابعته على واتس</a>' +
      '<button class="btn ghost" id="resetBtn" type="button">مسح العلامات</button></div></section>' +
      '<p class="tiny">كل خطوة ليها صفحة بالمستندات والرسوم. المسار بيجمعهم بس، ومش بيضيف معلومة جديدة.</p>';

    var box = $("#docs"), cnt = $("#cnt"), bar = $("#bar");
    function paint() {
      var arr = getChk(k.pid, k.vid);
      if (cnt) cnt.textContent = "تم " + arr.length + " من " + docs.length;
      if (bar) bar.style.width = (docs.length ? (arr.length / docs.length) * 100 : 0) + "%";
    }
    [].slice.call(box.querySelectorAll("input")).forEach(function (inp) {
      inp.addEventListener("change", function () {
        var i = Number(inp.getAttribute("data-i"));
        var arr = getChk(k.pid, k.vid);
        var at = arr.indexOf(i);
        if (inp.checked && at === -1) arr.push(i);
        if (!inp.checked && at > -1) arr.splice(at, 1);
        setChk(k.pid, k.vid, arr);
        paint();
      });
    });
    $("#printBtn").addEventListener("click", function () { window.print(); });
    $("#resetBtn").addEventListener("click", function () {
      setChk(k.pid, k.vid, []);
      [].slice.call(box.querySelectorAll("input")).forEach(function (i) { i.checked = false; });
      paint();
    });
    document.title = "مسار " + j.t + " — " + D.meta.name;
  }

  function journeysHtml() {
    return '<section class="block"><div class="blockhead"><h2>مسارات</h2><span class="tiny">إجراءات ورا بعض بالترتيب</span></div>' +
      '<div class="grid">' + (D.journeys || []).map(function (j) {
        return '<a class="card jcard" href="#/j/' + j.id + '"><h3>مسار ' + esc(j.t) + "</h3><p>" + esc(j.d) + "</p>" +
          '<span class="jmeta">' + j.steps.length + " خطوات</span></a>";
      }).join("") + "</div></section>";
  }

  /* ---------- المحافظات ---------- */
  function govBadge(t) {
    return t ? '<span class="gtag">' + esc(t) + "</span>" : "";
  }
  function renderGovernorates() {
    var govs = D.govs || [];
    var withCenters = govs.filter(function (g) { return g.centers.length; }).length;
    var cards = govs.map(function (g) {
      var n = g.centers.length;
      return '<a class="card gcard" href="#/gov/' + g.id + '"><h3>' + esc(g.name) + "</h3><p>" +
        (n ? n + (n === 1 ? " مركز خدمات مصر" : " مراكز خدمات مصر") : "مفيش مركز معلن") + "</p></a>";
    }).join("");
    app.innerHTML = '<a class="back" href="#/">→ كل الإجراءات</a>' +
      head("المحافظات", "أقرب مركز خدمات مصر ومواعيد العمل، حسب الصفحة الرسمية للمراكز.") +
      '<p class="tiny">مراكز معلنة في ' + withCenters + " محافظة من " + govs.length +
      " — آخر مراجعة " + esc(D.govsChecked || "") + " والمحافظات اللي مكتوب عليها «مفيش مركز معلن» الخدمات فيها بتقدم من المكاتب التابعة، والأرقام موجودة في صفحة الأرقام</p>" +
      '<div class="grid">' + cards + "</div>" +
      '<div class="warn"><strong>الرسوم بتختلف من محافظة للتانية.</strong> الأرقام اللي على الموقع من نماذج خدمة معلنة، والتنفيذ عندك في محافظتك. اسأل مكتبك قبل ما تدفع.</div>';
    document.title = "المحافظات — " + D.meta.name;
  }

  function renderGovernorate(gid) {
    var g = (D.govs || []).filter(function (x) { return x.id === gid; })[0];
    if (!g) return renderGovernorates();
    var body;
    if (g.centers.length) {
      body = '<div class="grid">' + g.centers.map(function (c) {
        return '<div class="card gcard"><h3>' + esc(c.n) + "</h3>" + govBadge(c.t) +
          (c.h ? '<p class="ghours"><b>المواعيد:</b> ' + esc(c.h) + "</p>" : "") +
          (c.a ? '<p><b>العنوان:</b> ' + esc(c.a) + "</p>" : "") + "</div>";
      }).join("") + "</div>";
    } else {
      body = '<div class="warn"><strong>مفيش مركز خدمات مصر معلن في المحافظة دي.</strong> الصفحة الرسمية للمراكز مش ناشرة فرع هنا لحد ' +
        esc(D.govsChecked || "") + ". الخدمات القضائية والمدنية بتقدم من المكاتب التابعة في محافظتك، والأرقام والبوابات موجودة في صفحة الأرقام.</div>" +
        '<div class="actions"><a class="btn" href="#/numbers">الأرقام والبوابات</a></div>';
    }
    app.innerHTML = '<a class="back" href="#/gov">→ كل المحافظات</a>' +
      head(esc(g.name), g.centers.length ? (g.centers.length === 1 ? "مركز خدمات مصر معلن" : g.centers.length + " مراكز خدمات مصر معلنة") : "مفيش مراكز معلنة") +
      body +
      '<p class="tiny">المصدر: الصفحة الرسمية لمراكز خدمات مصر على khadamatmisr.gov.eg — آخر مراجعة ' + esc(D.govsChecked || "") +
      ' والمواعيد والعناوين بتتغير، فاتصل قبل ما تروح</p>' +
      '<div class="warn"><strong>الرسوم بتختلف من محافظة للتانية.</strong> الأرقام اللي على صفحات الإجراءات من نماذج خدمة معلنة، والتنفيذ عندك في محافظتك.</div>';
    document.title = g.name + " — مراكز الخدمة — " + D.meta.name;
  }

  function renderHome(q) {
    var cards = D.procedures.map(cardHtml).join("");
    app.innerHTML =
      '<section class="hero">' +
      "<h1>إيه اللي محتاجه النهاردة؟</h1>" +
      '<p class="lead">الورق والرسوم والمكتب والوقت — من المصادر الرسمية، ومكتوب بالعامية اللي تفهمها.</p>' +
      '<form class="searchbox" id="sform" role="search" action="#/">' +
      '<input id="q" type="search" name="q" inputmode="search" enterkeyhint="search" autocomplete="off" ' +
      'placeholder="اكتب: بطاقة، جواز، فيش، توكيل، تجنيد…" value="' + esc(q || "") + '" aria-label="ابحث في الإجراءات">' +
      '<button type="submit" id="go">ابحث</button></form>' +
      '<div id="results">' + resultsHtml(q) + "</div>" +
      '<a class="cta" href="#/assistant"><strong>مش عارف تبدأ منين؟</strong><span>جاوب سؤالين وهنقولك الورق بالظبط →</span></a>' +
      '<a class="cta cta2" href="#/ready"><strong>ناقصك إيه؟</strong><span>علّم على اللي معاك، ونقولك الناقص بالظبط →</span></a>' +
      '<a class="cta cta3" href="#/gov"><strong>محافظتك</strong><span>أقرب مركز خدمات مصر ومواعيد العمل →</span></a>' +
      '<div class="meta"><span>آخر مراجعة ' + esc(D.meta.review) + " · " + D.procedures.length + ' إجراء · بيشتغل من غير نت</span><button class="share" id="shareBtn" type="button">شارك الموقع</button></div>' +
      '<div class="likewrap">' + likeBlock("home", "عجبك الموقع؟") + "</div>" +
      "</section>" +
      '<section class="block"><div class="blockhead"><h2>الإجراءات</h2><span class="tiny">' + (D.sections || []).length + ' قسم</span></div>' +
      sectionChips() +
      sectionsHtml() + "</section>" +
      journeysHtml() +
      '<section class="block"><div class="blockhead"><h2>أرقام مهمة</h2><a class="more" href="#/numbers">كل الأرقام والبوابات →</a></div>' +
      '<div class="nums">' + D.hotlines.slice(0, 6).map(function (h) {
        return '<a class="num" href="tel:' + esc(h.n) + '"><b>' + esc(h.n) + "</b><span>" + esc(h.t) + "</span></a>";
      }).join("") + "</div></section>" +
      '<p class="tiny center">الموقع ده دليل مساعد، مش جهة حكومية. الأرقام والمستندات ممكن تتغير — راجع المصدر الرسمي المذكور في كل صفحة.</p>';

    /* البحث: بنحدّث النتائج بس، من غير ما نلمس خانة الكتابة (عشان الكيبورد ما يقفلش على الموبايل) */
    var form = $("#sform"), input = $("#q"), box = $("#results"), timer;
    function paint() {
      if (!box) return;
      box.innerHTML = resultsHtml(input ? input.value : "");
    }
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      paint();
      if (input) input.blur();
    });
    if (input) {
      input.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(paint, 140);
      });
      input.addEventListener("search", function () { clearTimeout(timer); paint(); });
    }

    var sh = $("#shareBtn");
    if (sh) sh.addEventListener("click", function () { shareSite(sh); });

    [].slice.call(document.querySelectorAll("[data-go]")).forEach(function (b) {
      b.addEventListener("click", function () {
        var t = document.getElementById(b.getAttribute("data-go"));
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    document.title = D.meta.name + " — دليل الإجراءات الحكومية";
  }

  /* ---------- المساعد ---------- */
  var asst = { intent: null, place: "inside", speed: "normal" };

  function renderAssistant(step) {
    if (step === "result") return renderAssistantResult();
    if (step === "questions" || (asst.intent && step !== "list")) return renderAssistantQuestions();
    var groups = {};
    D.intents.forEach(function (it) { (groups[it.g] = groups[it.g] || []).push(it); });
    var html = Object.keys(groups).map(function (g) {
      return '<div class="agroup"><h3>' + esc(g) + "</h3><div class=\"pills\">" +
        groups[g].map(function (it) {
          return '<button class="pill" data-intent="' + esc(it.id) + '">' + esc(it.t) + "</button>";
        }).join("") + "</div></div>";
    }).join("");
    app.innerHTML =
      '<a class="back" href="#/">→ الرئيسية</a>' +
      head("المساعد", "اختار اللي يشبه حالتك، وبعدين سؤالين، وهتطلعلك قائمة الورق بالظبط.") +
      '<div class="steps"><span class="on">1. حالتك</span><span>2. سؤالين</span><span>3. النتيجة</span></div>' +
      html;
    app.querySelectorAll("[data-intent]").forEach(function (b) {
      b.addEventListener("click", function () {
        asst.intent = D.intents.filter(function (x) { return x.id === b.dataset.intent; })[0];
        if (location.hash === "#/assistant/" + asst.intent.id) renderAssistantQuestions();
        else location.hash = "#/assistant/" + asst.intent.id;
      });
    });
  }

  function intentNeedsPlace(p) {
    return ["passport", "birth-cert", "poa", "conscription"].indexOf(p) > -1;
  }

  function renderAssistantQuestions() {
    var it = asst.intent;
    var p = D.procedures.filter(function (x) { return x.id === it.p; })[0];
    var asks = "";
    if (intentNeedsPlace(it.p)) {
      asks += '<div class="ask"><p>إنت دلوقتي فين؟</p><div class="pills">' +
        '<button class="pill' + (asst.place === "inside" ? " sel" : "") + '" data-place="inside">جوه مصر</button>' +
        '<button class="pill' + (asst.place === "abroad" ? " sel" : "") + '" data-place="abroad">بره مصر</button></div></div>';
    }
    if (["national-id", "passport", "criminal-record"].indexOf(it.p) > -1) {
      asks += '<div class="ask"><p>مهم عندك أكتر: السرعة ولا السعر؟</p><div class="pills">' +
        '<button class="pill' + (asst.speed === "normal" ? " sel" : "") + '" data-speed="normal">الأرخص</button>' +
        '<button class="pill' + (asst.speed === "fast" ? " sel" : "") + '" data-speed="fast">الأسرع</button></div></div>';
    }
    if (!asks) return renderAssistantResult();
    app.innerHTML =
      '<a class="back" href="#/assistant">→ رجع للاختيار</a>' +
      head("سؤالين سريعين", "اخترت: " + esc(it.t)) +
      '<div class="steps"><span>1. حالتك</span><span class="on">2. سؤالين</span><span>3. النتيجة</span></div>' +
      asks +
      '<div class="actions"><button class="btn" id="fin">وريني الورق</button></div>';
    app.querySelectorAll("[data-place]").forEach(function (b) {
      b.addEventListener("click", function () { asst.place = b.dataset.place; renderAssistantQuestions(); });
    });
    app.querySelectorAll("[data-speed]").forEach(function (b) {
      b.addEventListener("click", function () { asst.speed = b.dataset.speed; renderAssistantQuestions(); });
    });
    $("#fin").addEventListener("click", function () {
      var target = "#/assistant/" + it.id + "/result";
      if (location.hash === target) renderAssistantResult();
      else location.hash = target;
    });
  }

  function renderAssistantResult() {
    var it = asst.intent;
    var p = D.procedures.filter(function (x) { return x.id === it.p; })[0];
    var v = p.variants.filter(function (x) { return x.id === it.v; })[0] || p.variants[0];
    var notes = [];
    if (asst.place === "abroad") {
      notes.push("إنت بره مصر: أغلب الخدمات دي بتتم من القنصلية أو السفارة المصرية في بلدك، وبعضها بيحتاج توكيل من حد في مصر.");
      if (it.p === "passport") notes.push("الجواز من الخارج بيتقدم في القنصلية المصرية.");
      if (it.p === "birth-cert") notes.push("شهادات الميلاد للمصريين بالخارج بتتطلب عن طريق السفارة وترجعلك تاني.");
    }
    var feeHtml = feeTable(v);
    if (asst.speed === "fast" && v.fee && v.fee.length > 1) {
      feeHtml = '<div class="note">طلبت الأسرع: خد أعلى خانة في الجدول.</div>' + feeHtml;
    }
    if (asst.speed === "normal" && v.fee && v.fee.length > 1) {
      feeHtml = '<div class="note">طلبت الأرخص: خد أقل خانة في الجدول.</div>' + feeHtml;
    }
    app.innerHTML =
      '<a class="back" href="#/assistant">→ رجع للاختيار</a>' +
      head("نتيجتك: " + esc(p.title), esc(v.label)) +
      '<div class="steps"><span>1. حالتك</span><span>2. سؤالين</span><span class="on">3. النتيجة</span></div>' +
      (notes.length ? '<div class="warn">' + notes.map(esc).join("<br>") + "</div>" : "") +
      checklist(p.id, v) +
      '<section class="block"><h2>الرسوم</h2>' + feeHtml + "</section>" +
      '<section class="block"><h2>فين تروح</h2><ul class="bullets">' +
      (v.where || []).map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>" +
      (v.time ? '<p class="time"><strong>المدة:</strong> ' + esc(v.time) + "</p>" : "") + "</section>" +
      '<section class="block"><h2>أخطاء شائعة</h2><ul class="bullets bad">' +
      (v.mistakes || []).map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul></section>" +
      '<section class="block"><a class="btn wide" href="#/p/' + p.id + "/" + v.id + '">افتح الصفحة الكاملة (أسئلة ومصادر)</a></section>';
    wireChecklist(p.id, v);
  }

  function renderNumbers() {
    app.innerHTML =
      '<a class="back" href="#/">→ الرئيسية</a>' +
      head("أرقام وبوابات", "الأرقام الرسمية اللي بتوصل لحل، والبوابات اللي بتخلص الخدمة من البيت.") +
      '<section class="block"><h2>أرقام</h2><div class="nums big">' +
      D.hotlines.map(function (h) {
        return '<a class="num" href="tel:' + esc(h.n) + '"><b>' + esc(h.n) + "</b><span>" + esc(h.t) + "</span><i>" + esc(h.s) + "</i></a>";
      }).join("") + "</div></section>" +
      '<section class="block"><h2>مواعيد مؤكدة رسميًا</h2><div class="tablewrap"><table class="fees"><tbody>' +
      '<tr><td>أقسام المرور</td><td>يوميًا 8 صباحًا – 8 مساءً، والخميس لـ 2 مساءً</td></tr>' +
      '<tr><td>السجل المدني والأحوال المدنية</td><td>مواعيد المكاتب بتختلف من محافظة لمحافظة — اتصل بـ 15340 قبل ما تروح</td></tr>' +
      '<tr><td>خدمة العملاء — الأحوال المدنية</td><td>15340 و15341 و16582 لحد الساعة 9 مساءً</td></tr>' +
      "</tbody></table></div></section>" +
      '<section class="block"><h2>بوابات رسمية</h2><ul class="links">' +
      D.portals.map(function (p) {
        return '<li><a href="' + esc(p.u) + '" target="_blank" rel="noopener"><strong>' + esc(p.t) + "</strong><br><span>" + esc(p.d) + "</span></a></li>";
      }).join("") + "</ul></section>" +
      '<p class="tiny">الأرقام دي متأكدين منها من المواقع الرسمية بتاريخ ' + esc(D.meta.review) + ". لو رقم مش بيرد، جرّب البوابة الإلكترونية أو 16528 للشكاوى.</p>";
  }

  function renderAbout() {
    var count = D.procedures.length;
    app.innerHTML =
      '<a class="back" href="#/">→ الرئيسية</a>' +
      head("عن الموقع", "") +
      '<section class="block prose">' +
      "<p>إنجاز دليل بسيط بيجمع الإجراءات الحكومية اللي بتضيع فيها أيام: الورق المطلوب، الرسوم، المكان، الوقت، والأخطاء اللي بترجّع الناس من أول الشباك.</p>" +
      "<p>فيه " + count + " إجراء و" + D.procedures.reduce(function (a, p) { return a + p.variants.length; }, 0) + " حالة مختلفة، وكل رقم أو مستند مأخوذ من مصدر رسمي مذكور في آخر كل صفحة، مع تاريخ المراجعة. لو حاجة مش مؤكدة رسميًا، مكتوب عليها كده صريح — مش بنخترع أرقام.</p>" +
      "<p>الموقع ساكن: مفيش سيرفر، مفيش حساب، مفيش كوكيز. بيشتغل من غير نت بعد أول زيارة، وعلامات الشيك ليست بتتحفظ على جهازك بس.</p>" +
      '<p class="tiny">آخر تحديث للموقع: ' + esc(D.meta.build || D.meta.review) + " — نسخة " + esc(D.meta.version || "") + "</p>" +
      "<p>العدّاد الوحيد اللي على الموقع بيجمع أرقام مجمّعة عن الزيارات (صفحة اتفتحت، والتطبيق اتثبّت) من غير كوكيز ومن غير أي حاجة تعرّفهم بمين انت.</p>" +
      "<p class=\"tiny\">الموقع مساعد للمعلومات ومش بديل عن الجهة الرسمية. التحديث بيتم يدويًا، فلو لقيت رقم اتغير، راجع المصدر الرسمي أو اتصل بـ16528.</p>" +
      "</section>" +
      '<p class="credit"><img src="assets/sn.svg" alt="" width="18" height="18"> Designed &amp; built by Eng Saber</p>';
  }

  /* ---------- عدّاد الزيارات والتثبيت (مجهول، بدون كوكيز) ---------- */
  var GA = (D.meta.analytics || {}).goatcounter || "";
  var gaReady = false, gaQueue = [];

  function gaSend(vars) {
    if (!GA) return;
    if (gaReady && window.goatcounter && window.goatcounter.count) {
      try { window.goatcounter.count(vars); } catch (e) {}
    } else {
      gaQueue.push(vars);
    }
  }
  function gaFlush() {
    if (!window.goatcounter || !window.goatcounter.count) return false;
    gaReady = true;
    while (gaQueue.length) {
      try { window.goatcounter.count(gaQueue.shift()); } catch (e) {}
    }
    return true;
  }
  function gaPath() {
    var h = location.hash.replace(/^#\/?/, "");
    return h ? "/" + h.split("/").slice(0, 2).join("/") : "/";
  }
  function initAnalytics() {
    if (!GA) return;
    window.goatcounter = { no_onload: true, allow_local: false, allow_frame: false };
    var sc = document.createElement("script");
    sc.async = true;
    sc.src = "https://gc.zgo.at/count.js";
    sc.setAttribute("data-goatcounter", "https://" + GA + ".goatcounter.com/count");
    sc.setAttribute("data-goatcounter-settings", '{"no_onload":true,"allow_local":false,"allow_frame":false}');
    document.head.appendChild(sc);
    var tries = 0, iv = setInterval(function () {
      if (gaFlush() || ++tries > 40) clearInterval(iv);
    }, 250);
    gaSend({ path: gaPath(), title: document.title });
    window.addEventListener("hashchange", function () {
      setTimeout(function () { gaSend({ path: gaPath(), title: document.title }); }, 120);
    });
  }
  function gaInstalled(how) {
    if (!GA) return;
    try {
      if (localStorage.getItem("enjaz:installCounted")) return;
      localStorage.setItem("enjaz:installCounted", "1");
    } catch (e) {}
    gaSend({ path: "install", title: "تثبيت التطبيق (" + how + ")", event: true, no_session: true });
  }

  /* ---------- الراوتر ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    window.scrollTo(0, 0);
    if (!parts.length) return renderHome("");
    if (parts[0] === "p" && parts[1]) return renderProcedure(parts[1], parts[2]);
    if (parts[0] === "assistant") {
      if (parts[1]) {
        var it = D.intents.filter(function (x) { return x.id === parts[1]; })[0];
        if (it) asst.intent = it;
        if (parts[2] === "result") return renderAssistantResult();
        return renderAssistantQuestions();
      }
      asst.intent = null;
      return renderAssistant("list");
    }
    if (parts[0] === "ready") return renderReady();
    if (parts[0] === "j" && parts[1]) return renderJourney(parts[1]);
    if (parts[0] === "gov") return parts[1] ? renderGovernorate(parts[1]) : renderGovernorates();
    if (parts[0] === "numbers") return renderNumbers();
    if (parts[0] === "about") return renderAbout();
    if (parts[0] === "search" && parts[1]) return renderHome(decodeURIComponent(parts[1]));
    renderHome("");
  }
  function routeAndCount() { route(); paintLikeCounts(); }

  window.addEventListener("beforeprint", function () {
    [].slice.call(document.querySelectorAll("details")).forEach(function (d) { d.open = true; });
  });
  window.addEventListener("hashchange", routeAndCount);
  route();
  initAnalytics();
  wireLikes();
  paintLikeCounts();

  var shareTop = $("#shareTop");
  if (shareTop) shareTop.addEventListener("click", function () { shareSite(shareTop); });

  /* ---------- تثبيت التطبيق ---------- */
  var installBox = $("#install"), installBtn = $("#installBtn"),
      installHint = $("#installHint"), installClose = $("#installClose"), deferredPrompt = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  }
  function recentlyDismissed() {
    try { return Date.now() - Number(localStorage.getItem("enjaz:installDismissed") || 0) < 7 * 86400000; } catch (e) { return false; }
  }
  function showInstall() {
    if (!installBox || isStandalone() || recentlyDismissed()) return;
    installBox.hidden = false;
    document.body.classList.add("has-install");
  }
  function hideInstall() {
    if (!installBox) return;
    installBox.hidden = true;
    document.body.classList.remove("has-install");
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.textContent = "تثبيت";
    showInstall();
  });
  window.addEventListener("appinstalled", function () { deferredPrompt = null; hideInstall(); gaInstalled("appinstalled"); });

  if (installBtn) installBtn.addEventListener("click", function () {
    if (!deferredPrompt) return;
    var pr = deferredPrompt.prompt();
    try {
      if (pr && pr.then) {
        pr.then(function () { return deferredPrompt.userChoice; })
          .then(function (c) { if (c && c.outcome === "accepted") gaInstalled("prompt"); })
          .catch(function () {});
      } else {
        deferredPrompt.userChoice.then(function (c) { if (c && c.outcome === "accepted") gaInstalled("prompt"); });
      }
    } catch (e) {}
    var p = deferredPrompt;
    deferredPrompt = null;
    p.userChoice.then(function () { hideInstall(); }).catch(function () { hideInstall(); });
  });
  if (installClose) installClose.addEventListener("click", function () {
    hideInstall();
    try { localStorage.setItem("enjaz:installDismissed", String(Date.now())); } catch (e) {}
  });

  /* آيفون: مفيش beforeinstallprompt، فبنقول الخطوات */
  var ua = navigator.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS && !isStandalone()) {
    if (installBtn) installBtn.hidden = true;
    if (installHint) installHint.innerHTML = "اضغط زر المشاركة في سفاري ثم «إضافة إلى الشاشة الرئيسية».";
    showInstall();
  }

  /* ---------- أوفلاين + تحديث بإيد الشخص ---------- */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    var updBar = $("#updbar"), updBtn = $("#updBtn"), updClose = $("#updClose");
    var waitingWorker = null, applying = false, updDismissed = false;

    function showUpd() {
      if (!updBar || updDismissed) return;
      updBar.hidden = false;
      document.body.classList.add("has-update");
    }
    function hideUpd() {
      if (updBar) updBar.hidden = true;
      document.body.classList.remove("has-update");
    }
    if (updClose) updClose.addEventListener("click", function () { updDismissed = true; hideUpd(); });
    if (updBtn) updBtn.addEventListener("click", function () {
      if (!waitingWorker) return;
      applying = true;
      try {
        sessionStorage.setItem("enjaz:updated", "1");
        sessionStorage.setItem("enjaz:scroll", String(window.scrollY || 0));
      } catch (e) {}
      hideUpd();
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
    });

    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (applying) { applying = false; location.reload(); }
    });

    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      function adopt(worker) {
        if (!worker || !navigator.serviceWorker.controller) return;
        waitingWorker = worker;
        showUpd();
      }
      if (reg.waiting) adopt(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var nw = reg.installing;
        if (!nw) return;
        nw.addEventListener("statechange", function () {
          if (nw.state === "installed") adopt(nw);
        });
      });
      function check() { try { reg.update(); } catch (e) {} }
      check();
      setInterval(check, 3600000);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") check();
      });
      window.addEventListener("focus", check);
      window.addEventListener("online", check);
    }).catch(function () {});

    try {
      if (sessionStorage.getItem("enjaz:updated") === "1") {
        sessionStorage.removeItem("enjaz:updated");
        var back = parseInt(sessionStorage.getItem("enjaz:scroll") || "", 10);
        sessionStorage.removeItem("enjaz:scroll");
        if (!isNaN(back) && back > 0) setTimeout(function () { window.scrollTo(0, back); }, 60);
        setTimeout(function () { toast("الموقع اتحدّث للنسخة الجديدة"); }, 1100);
      }
    } catch (e) {}
  }
})();
