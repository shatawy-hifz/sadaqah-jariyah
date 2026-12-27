/* تلقين القرآن — مصحف كامل بخط KFGQPC V4 مع تلقين آية بآية */
(function () {
  'use strict';

  var PAGES = null, AM = null, META = null;
  var W2A = {}, A2W = {};
  var S = {
    page: 1, sel: null, repeats: 3, done: {}, reciter: 'hudhaify', surRec: 'hudhaify', zoom: 1, mode: 'mushaf', mrec: '9',
    talqeen: false, tqKey: null, tqRep: 0, tqTimer: null, retry: 0
  };
  var STORE = 'talqeen_state_v1';
  var AUD = null, UNLOCKED = false;
  var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
  var CDN = 'https://everyayah.com/data/';
  var RECITERS = [
    { id: 'hudhaify', name: 'علي الحذيفي',    dir: 'Hudhaify_32kbps' },
    { id: 'maher',    name: 'ماهر المعيقلي',  dir: 'Maher_AlMuaiqly_64kbps' },
    { id: 'minshawy', name: 'محمد صديق المنشاوي', dir: 'Minshawy_Murattal_128kbps' },
    { id: 'husary',   name: 'محمود خليل الحصري',  dir: 'Husary_128kbps' },
    { id: 'basit',    name: 'عبدالباسط عبدالصمد', dir: 'Abdul_Basit_Murattal_192kbps' },
    { id: 'sudais',   name: 'عبدالرحمن السديس',   dir: 'Abdurrahmaan_As-Sudais_192kbps' },
    { id: 'banna',    name: 'محمود علي البنا',    dir: 'mahmoud_ali_al_banna_32kbps' },
    { id: 'dussary',  name: 'ياسر الدوسري',       dir: 'Yasser_Ad-Dussary_128kbps' },
    { id: 'husary_muallim', name: 'محمود خليل الحصري (المعلّم)', dir: 'Husary_Muallim_128kbps' },
    { id: 'minshawy_teacher', name: 'محمد صديق المنشاوي (المعلّم/التكرار)', dir: 'Minshawy_Teacher_128kbps' }
  ];
  function reciterDir() {
    for (var i = 0; i < RECITERS.length; i++) if (RECITERS[i].id === S.reciter) return RECITERS[i].dir;
    return RECITERS[0].dir;
  }
  function reciterName() {
    for (var i = 0; i < RECITERS.length; i++) if (RECITERS[i].id === S.reciter) return RECITERS[i].name;
    return RECITERS[0].name;
  }

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function p3(n) { n = '' + n; while (n.length < 3) n = '0' + n; return n; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.className = 'toast on';
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'toast'; }, 2600);
  }
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        page: S.page, repeats: S.repeats, done: S.done, reciter: S.reciter, surRec: S.surRec, zoom: S.zoom, mode: S.mode, mrec: S.mrec
      }));
    } catch (e) {}
  }
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE) || '{}');
      if (v.page) S.page = v.page;
      if (v.repeats) S.repeats = v.repeats;
      if (v.done) S.done = v.done;
      if (v.reciter) S.reciter = v.reciter;
      if (v.surRec) S.surRec = v.surRec;
      if (v.zoom) S.zoom = v.zoom;
      if (v.mode) S.mode = v.mode;
      if (v.mrec) S.mrec = v.mrec;
    } catch (e) {}
  }

  /* ---------- audio ---------- */
  function aud() {
    if (!AUD) {
      AUD = $('audio');
      AUD.addEventListener('ended', function () { paintPlayBtn(); onEnded(); });
      AUD.addEventListener('play', paintPlayBtn);
      AUD.addEventListener('pause', paintPlayBtn);
      AUD.addEventListener('error', function () { if (S.talqeen) tqFail(); });
    }
    return AUD;
  }
  var AUD2 = null;
  function aud2() {
    if (!AUD2) {
      AUD2 = $('audio2');
      if (!AUD2) return null;
      AUD2.addEventListener('ended', onSurahEnded);
      AUD2.addEventListener('timeupdate', mushafTick);
      AUD2.addEventListener('play', function () { if (M.on) showSbar(); });
      AUD2.addEventListener('pause', function () { if (M.on) showSbar(); });
      AUD2.addEventListener('error', function () { if (M.on) toast('الصوت مش راضي يشتغل — اتأكد من النت'); });
    }
    return AUD2;
  }
  function unlock() {
    if (UNLOCKED) return;
    UNLOCKED = true;
    [ 'audio', 'audio2' ].forEach(function (id) {
      try {
        var a = $(id);
        if (!a || a.src) return;
        a.src = SILENT;
        var p = a.play();
        if (p && p.then) p.then(function () {
          if (a.getAttribute('src') === SILENT) {
            try { a.pause(); a.currentTime = 0; a.removeAttribute('src'); } catch (e) {}
          }
        }).catch(function () {});
      } catch (e) {}
    });
  }
  function ayahSrc(key) {
    var p = key.split(':');
    return CDN + reciterDir() + '/' + p3(p[0]) + p3(p[1]) + '.mp3';
  }
  function playAyah(key, cb) {
    var a = aud();
    a.src = ayahSrc(key);
    var pr = a.play();
    if (pr && pr.catch) pr.catch(function (e) {
      var nm = e && e.name;
      if (nm === 'NotAllowedError' || nm === 'SecurityError') {
        try { a.pause(); } catch (e2) {}
        toast('المس الشاشة عشان يشتغل الصوت');
        waitGesture(function () { playAyah(key, cb); });
      } else if (nm === 'AbortError') {
        /* مقاطعة من تغيير المصدر — مش خطأ */
      } else { toast('مش قادر يشغّل الصوت — اتأكد من النت'); if (cb) cb(); }
    });
    return pr;
  }

  /* ---------- render ---------- */
  var FONT_DIR = "fonts/";
  var FONT_CACHE = {};
  function pageFontUrl(n) { return FONT_DIR + 'p' + n + '.woff2'; }
  function loadPageFont(n) {
    var url = pageFontUrl(n);
    if (FONT_CACHE[n]) return FONT_CACHE[n];
    if (!window.FontFace) { FONT_CACHE[n] = Promise.resolve(null); return FONT_CACHE[n]; }
    FONT_CACHE[n] = new Promise(function (resolve) {
      var done = false;
      var finish = function (v) { if (!done) { done = true; resolve(v); } };
      /* لو الخط اتأخر أو فشل: ما نستناش أكتر من ١.٥ ثانية والنص يبان بخط بديل */
      setTimeout(function () { finish(null); }, 1500);
      try {
        var ff = new FontFace('PGF' + n, "url('" + url + "') format('woff2')");
        ff.load().then(function (f) {
          try { document.fonts.add(f); } catch (e) {}
          finish(f);
        }).catch(function () { finish(null); });
      } catch (e) { finish(null); }
    });
    return FONT_CACHE[n];
  }
  /* خط لكل صفحة باسم عائلة مستقل: الصفحة ما ترسمش بخط بديل ثم تتبدّل */
  var FACE_DONE = {};
  function pageFace(n) {
    var fam = 'PGF' + n;
    if (FACE_DONE[fam]) return fam;
    var st = document.createElement('style');
    st.textContent = "@font-face{font-family:'" + fam + "';src:url('" + pageFontUrl(n) + "') format('woff2');font-display:swap}";
    document.head.appendChild(st);
    FACE_DONE[fam] = 1;
    return fam;
  }
  /* ---------- رسم الصفحة بطبقتين (double buffer) ---------- */
  var LAYER = 0;                 /* 0 = #pgA ظاهرة، 1 = #pgB */
  function layerEl(i) { return document.getElementById(i ? 'pgB' : 'pgA'); }
  function activeEl() { return layerEl(LAYER); }

  function render() {
    var n = S.page, page = PAGES[n - 1];
    if (!page) return;
    var fam = pageFace(n);
    var tgt = layerEl(LAYER ? 0 : 1), src = layerEl(LAYER);
    var first = !src || !src.childNodes.length;
    /* بنرسم فورًا بخط بديل لو الخط لسه ما وصلش، والخط بيتبدّل لوحده لما يوصل.
       مفيش أي انتظار قبل الرسم — عشان ما تبقاش فيه صفحة فاضية أبدًا. */
    buildLines(tgt, n, page, fam);
    var commit = function () {
      if (S.page !== n) return;
      tgt.className = 'mpg';
      src.className = 'mpg hide';
      LAYER = LAYER ? 0 : 1;
      try { void tgt.offsetHeight; } catch (e) {}
      afterPaint(n, page);
      setTimeout(function () { if (layerEl(LAYER ? 0 : 1) === src) src.innerHTML = ''; }, 400);
    };
    if (first) commit();
    else requestAnimationFrame(function () { requestAnimationFrame(commit); });
    loadPageFont(n);
  }

  function buildLines(box, n, page, fam) {
    box.style.fontFamily = "'" + fam + "'";
    box.innerHTML = '';
    page.lines.forEach(function (l) {
      var d = document.createElement('div');
      if (l.line_type === 'surah_name') {
        d.className = 'line line-surah';
        var im = document.createElement('img');
        im.src = 'hdr/s' + l.surah_number + '.png';
        im.alt = 'سورة ' + (META.names[l.surah_number - 1] || '');
        d.appendChild(im);
        box.appendChild(d); return;
      }
      if (l.line_type === 'basmallah') {
        d.className = 'line line-basmala';
        d.textContent = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
        box.appendChild(d); return;
      }
      d.className = 'line line-ayah ' + (l.is_centered ? 'centered' : 'justified');
      var words = l.content.split(' ').filter(Boolean);
      var id = l.first_word_id;
      words.forEach(function (g) {
        var s = document.createElement('span');
        s.className = 'word';
        s.textContent = g;
        var key = W2A[id] || '';
        s.dataset.a = key;
        s.dataset.w = id;
        if (key && S.done[key]) s.className = 'word done';
        if (key && S.sel === key) s.className += ' sel';
        if (S.talqeen && key && S.tqKey === key) s.className += ' cur';
        d.appendChild(s);
        id++;
      });
      box.appendChild(d);
    });
    box.style.justifyContent = page.lines.length >= 15 ? 'space-between' : 'flex-start';
  }

  function afterPaint(n, page) {
    $('pageSub').textContent = 'صفحة ' + ar(n);
    $('pgInfo').textContent = ar(n) + ' / ٦٠٤';
    var sn = page.lines.filter(function (l) { return l.line_type === 'surah_name'; })[0];
    var surahNo = sn ? sn.surah_number : 0;
    if (!surahNo) {
      for (var i = 0; i < page.lines.length; i++) {
        var l0 = page.lines[i];
        if (l0.first_word_id) {
          var k0 = W2A[l0.first_word_id];
          if (k0) { surahNo = +k0.split(':')[0]; break; }
        }
      }
    }
    $('pageTitle').textContent = surahNo ? ('سورة ' + (META.names[surahNo - 1] || '')) : 'المصحف';
    $('stage').scrollTop = 0;
    if (M.on && M.curVerse) hlVerse(M.curVerse, M.curWord);
    if (S.sel) { try { selectAyah(S.sel); } catch (e) {} }
  }

  function paintWords() {
    var ws = document.querySelectorAll('.word');
    for (var i = 0; i < ws.length; i++) {
      var k = ws[i].dataset.a;
      var c = 'word';
      if (k && S.done[k]) c += ' done';
      if (k && S.sel === k) c += ' sel';
      if (S.talqeen && k && S.tqKey === k) c += ' cur';
      ws[i].className = c;
    }
  }

  /* ---------- تكبير الصفحة (نسبة واحدة للصفحة كلها) ---------- */
  var ZOOMS = [1, 1.15, 1.3, 1.5];
  function applyZoom() {
    var m = $('mushaf'), st = $('stage');
    if (!m || !st) return;
    /* العرض CSS ثابت بعرض الشاشة، والـ zoom بيكبّر الشكل كله (بما فيه العرض)
       فالصفحة بتكبر بنفس النسبة والسطور ما بتتغيرش، و#stage بيتحرك أفقي */
    var base = Math.min(st.clientWidth || 430, 560);
    m.style.maxWidth = 'none';
    m.style.width = Math.round(base) + 'px';
    m.style.zoom = S.zoom;
    m.style.webkitTextSizeAdjust = '100%';
    var lbl = $('zoomLbl');
    if (lbl) lbl.textContent = ar(Math.round(S.zoom * 100)) + '٪';
    var bar = $('sbar'); if (bar && !bar.hidden) sbarTop();
  }
  function setZoomLive(z) {
    z = Math.max(0.8, Math.min(2.2, z));
    S.zoom = Math.round(z * 100) / 100;
    applyZoom();
  }
  function zoomStep(dir) {
    var i = ZOOMS.indexOf(S.zoom);
    if (i < 0) {
      i = 0;
      for (var j = 0; j < ZOOMS.length; j++) if (ZOOMS[j] <= S.zoom) i = j;
    }
    i = Math.max(0, Math.min(ZOOMS.length - 1, i + dir));
    S.zoom = ZOOMS[i]; save(); applyZoom();
    toast('حجم الصفحة: ' + ar(Math.round(S.zoom * 100)) + '٪');
    settingsSheet();
  }

  /* ---------- selection ---------- */
  function selectAyah(key, autoplay) {
    if (!key) return;
    S.sel = key;
    paintWords();
    var p = key.split(':');
    $('abarRef').textContent = 'الآية ' + ar(p[1]) + ' من سورة ' + (META.names[+p[0] - 1] || '');
    $('abar').classList.add('on');
    $('abar').setAttribute('aria-hidden', 'false');
    $('btnMark').textContent = S.done[key] ? '✓ محفوظة' : '✓ حفظتها';
    if (autoplay) {
      if (S.talqeen) tqStop();
      if (M.on) mushafStop();
      playAyah(key);           /* جوه نفس اللمسة — مطلوب لسفاري */
      paintPlayBtn();
    }
  }
  function paintPlayBtn() {
    var b = $('btnPlay'); if (!b) return;
    var playing = AUD && !AUD.paused && !AUD.ended && !!S.sel;
    b.textContent = playing ? 'وقّف' : 'شغّل الآية';
  }
  function hideBar() {
    $('abar').classList.remove('on');
    $('abar').setAttribute('aria-hidden', 'true');
    S.sel = null; paintWords();
  }

  /* ---------- talqeen ---------- */
  function tqStart(key) {
    if (!key) return;
    if (M.on) mushafStop();
    S.talqeen = true; S.tqKey = key; S.tqRep = 0; S.retry = 0;
    $('btnTalqeen').textContent = 'وقّف التلقين';
    $('btnTalqeen').classList.add('rec');
    tqPlay();
    paintWords();
  }
  function tqPlay(isRetry) {
    if (!S.talqeen) return;
    if (!isRetry) S.tqRep++;
    playAyah(S.tqKey, function () { tqNext(); });
    paintWords();
  }
  function onEnded() {
    if (!S.talqeen) return;
    var dur = (AUD.duration && isFinite(AUD.duration)) ? AUD.duration * 1000 : 3000;
    clearTimeout(S.tqTimer);
    S.tqTimer = setTimeout(function () {
      if (!S.talqeen) return;
      if (S.tqRep < S.repeats) { tqPlay(); }
      else { tqNext(); }
    }, Math.max(1000, dur));
  }
  function tqNext() {
    if (!S.talqeen) return;
    var key = S.tqKey, p = key.split(':'), s = +p[0], a = +p[1];
    var row = A2W[key];
    var nextKey = A2W[s + ':' + (a + 1)];
    if (!nextKey) { tqStop(); toast('خلصت السورة — بارك الله فيك'); return; }
    S.tqKey = nextKey; S.tqRep = 0;
    var pg = pageOfAyah(nextKey);
    if (pg !== S.page) { S.page = pg; save(); render(); }
    paintWords();
    clearTimeout(S.tqTimer);
    S.tqTimer = setTimeout(function () { if (S.talqeen) tqPlay(); }, 600);
  }
  function tqStop() {
    S.talqeen = false; S.tqKey = null; clearTimeout(S.tqTimer); S.tqTimer = null;
    try { if (AUD) AUD.pause(); } catch (e) {}
    $('btnTalqeen').textContent = 'تلقين';
    $('btnTalqeen').classList.remove('rec');
    paintWords(); paintPlayBtn();
  }
  function tqFail() {
    if (!S.talqeen) return;
    S.retry++;
    if (S.retry > 4) { tqStop(); toast('الصوت مش راضي يشتغل — اتأكد من النت'); return; }
    clearTimeout(S.tqTimer);
    S.tqTimer = setTimeout(function () { if (S.talqeen) tqPlay(true); }, 700);
  }
  function waitGesture(fn) {
    var done = false;
    function go() {
      if (done) return; done = true;
      ['pointerdown', 'touchstart', 'click'].forEach(function (ev) {
        document.removeEventListener(ev, go, true);
      });
      fn();
    }
    ['pointerdown', 'touchstart', 'click'].forEach(function (ev) {
      document.addEventListener(ev, go, true);
    });
  }

  /* ---------- navigation ---------- */
  function pageOfAyah(key) {
    var row = A2W[key]; if (!row) return S.page;
    for (var i = 0; i < PAGES.length; i++) {
      var ls = PAGES[i].lines;
      for (var j = 0; j < ls.length; j++) {
        var l = ls[j];
        if (l.first_word_id && row[2] >= l.first_word_id && row[2] <= l.last_word_id) return PAGES[i].page_number;
      }
    }
    return S.page;
  }
  function goPage(n) {
    n = Math.max(1, Math.min(604, n | 0));
    S.page = n; M.turnAyah = null; M.turnAt = 0; save(); render(); paintWords();
    if (S.sel) selectAyah(S.sel);
  }
  function openSheet(title, html) {
    $('sheetTitle').textContent = title;
    $('sheetBody').innerHTML = html;
    $('sheet').classList.add('on');
    $('sheet').setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    $('sheet').classList.remove('on');
    $('sheet').setAttribute('aria-hidden', 'true');
  }
  function surahSheet() {
    var h = '', play = (S.mode === 'mushaf');
    for (var i = 1; i <= 114; i++) {
      h += '<div class="srow" data-page="' + META.surahPage[i - 1] + '"><span>' + META.names[i - 1] +
           '</span><span class="n">' + ar(i) + '</span>' +
           (play ? '<button class="splay" data-surah="' + i + '" aria-label="اسمع السورة">▶</button>' : '') +
           '</div>';
    }
    openSheet(play ? ('فهرس السور — ▶ يسمعك السورة كاملة (' + qdcRec().name + ')') : 'فهرس السور', h);
  }
  function settingsSheet() {
    var h = '<div class="slabel">عدد مرات التكرار في التلقين</div><div class="chips">';
    [1, 3, 5].forEach(function (n) {
      h += '<button class="chip' + (S.repeats === n ? ' on' : '') + '" data-rep="' + n + '">' + ar(n) + '</button>';
    });
    h += '</div><div class="slabel">انتقال إلى صفحة</div>';
    h += '<div class="chips"><input id="jump" inputmode="numeric" placeholder="رقم الصفحة" style="flex:1;padding:10px;border:1px solid #e6dcc4;border-radius:10px;font-family:inherit"><button class="chip" id="jumpGo">اذهب</button></div>';
    h += '<div class="slabel">القارئ (التلاوة والتلقين)</div><div class="chips">';
    RECITERS.forEach(function (r) {
      h += '<button class="chip' + (S.reciter === r.id ? ' on' : '') + '" data-rec="' + r.id + '">الشيخ ' + r.name + '</button>';
    });
    h += '</div>';
    h += '<div class="slabel">الإصدار ' + APP_VER + '</div>';
    h += '<div class="chips"><button class="chip" id="goAbout">حول التطبيق</button></div>';
    openSheet('الإعدادات', h);
  }

  /* ---------- events ---------- */
  document.addEventListener('pointerdown', unlock, { once: true, passive: true });
  document.addEventListener('touchstart', unlock, { once: true, passive: true });
  document.addEventListener('touchend', unlock, { once: true, passive: true });
  document.addEventListener('click', unlock, { once: true });

  document.addEventListener('click', function (e) {
    var t = e.target;
    var w = t.closest ? t.closest('.word') : null;
    if (w && w.dataset.a) {
      if (S.mode === 'mushaf') { mushafSeek(w.dataset.a); return; }
      selectAyah(w.dataset.a, true); return;
    }
    var row = t.closest ? t.closest('.srow') : null;
    var sp = t.closest ? t.closest('[data-surah]') : null;
    if (sp && sp.dataset.surah) { closeSheet(); mushafPlay(+sp.dataset.surah); return; }
    if (row && row.dataset.page) { closeSheet(); goPage(+row.dataset.page); return; }
    var chip = t.closest ? t.closest('[data-rep]') : null;
    if (chip) {
      S.repeats = +chip.dataset.rep; save(); settingsSheet();
      toast('التكرار: ' + ar(S.repeats));
      return;
    }
    var mr = t.closest ? t.closest('[data-mrec]') : null;
    if (mr) {
      var wasOn = M.on, atVerse = M.curVerse, atSurah = M.surah;
      S.mrec = mr.dataset.mrec; save(); closeSheet(); renderSectbar();
      toast('القارئ: ' + qdcRec().name);
      if (qdcRec().nosync) toast('خالد الجليل: تلاوة كاملة بدون تظليل — مفيش توقيت متاح له');
      if (wasOn) mushafPlay(atSurah, atVerse);
      return;
    }
    var rc = t.closest ? t.closest('[data-rec]') : null;
    if (rc) {
      S.reciter = rc.dataset.rec; save(); closeSheet(); renderSectbar();
      toast('القارئ: الشيخ ' + reciterName());
      if (S.talqeen && S.tqKey) { try { if (AUD) AUD.pause(); } catch (e) {} tqPlay(); }
      return;
    }
  });

  $('btnPrev').onclick = function () { goPage(S.page - 1); };
  $('btnNext').onclick = function () { goPage(S.page + 1); };
  $('btnPlay').onclick = function () {
    if (!S.sel) return;
    if (M.on) mushafStop();
    if (AUD && !AUD.paused && !AUD.ended) { AUD.pause(); paintPlayBtn(); return; }
    playAyah(S.sel); paintPlayBtn();
  };
  $('btnTalqeen').onclick = function () {
    if (S.talqeen) { tqStop(); return; }
    if (!S.sel) { toast('اختار آية الأول'); return; }
    tqStart(S.sel);
  };
  $('btnMark').onclick = function () {
    if (!S.sel) return;
    if (S.done[S.sel]) { delete S.done[S.sel]; } else { S.done[S.sel] = 1; }
    save(); paintWords(); selectAyah(S.sel);
  };
  $('btnIndex').onclick = surahSheet;
  if ($('sbarToggle')) $('sbarToggle').onclick = mushafToggle;
  if ($('sbarStop')) $('sbarStop').onclick = mushafStop;
  if ($('tabMushaf')) $('tabMushaf').onclick = function () { setMode('mushaf'); };
  if ($('tabTalqeen')) $('tabTalqeen').onclick = function () { setMode('talqeen'); };
  $('btnSet').onclick = settingsSheet;
  $('sheetClose').onclick = closeSheet;
  $('sheet').addEventListener('click', function (e) {
    if (e.target === $('sheet')) closeSheet();
    if (e.target && e.target.id === 'jumpGo') {
      var v = +($('jump') || {}).value;
      if (v >= 1 && v <= 604) { closeSheet(); goPage(v); }
    }
    if (e.target && e.target.id === 'goSurahMode') { closeSheet(); surahSheet(); }
    if (e.target && e.target.id === 'goAbout') { aboutSheet(); }
    if (e.target && e.target.id === 'zoomIn') { zoomStep(1); }
    if (e.target && e.target.id === 'zoomOut') { zoomStep(-1); }
  });

  /* ---------- تحميل التطبيق (ويب فقط) ---------- */
  var APK_URL = 'https://github.com/shatawy-hifz/sadaqah-jariyah/raw/main/talqeen.apk';
  var APK_VER = '3.2', APK_MB = '53.5';
  var BUILD = '3.2';
  var APP_VER = '2.7';
  function isAppBuild() { return location.protocol === 'file:'; }
  function isIOS() {
    return /iPad|iPhone|iPod/i.test(navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function setupDlBar() {
    var bar = $('dlbar');
    if (!bar) return;
    if (isAppBuild()) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML =
      '<a class="dl-a" href="' + APK_URL + '" target="_blank" rel="noopener">' +
        '<span class="dl-ic">⬇</span>' +
        '<span class="dl-t"><b>حمّل تطبيق الأندرويد (APK)</b>' +
        '<span>نسخة ' + APK_VER + ' • ' + APK_MB + ' ميجا • يشتغل أوفلاين</span></span>' +
      '</a>' +
      '<button class="dl-ios" id="dlIos">على الآيفون: إزاي تضيفه على الشاشة الرئيسية؟</button>';
    $('dlIos').onclick = function () {
      openSheet('على الآيفون (سفاري)',
        '<div class="ios-steps">' +
        '<div class="ios-step"><span class="n">١</span><span>افتح الصفحة دي من متصفح سفاري (مش من جوه فيسبوك أو إنستجرام).</span></div>' +
        '<div class="ios-step"><span class="n">٢</span><span>اضغط زرار المشاركة (المربع اللي فيه سهم لفوق) تحت في الشاشة.</span></div>' +
        '<div class="ios-step"><span class="n">٣</span><span>اختار «إضافة إلى الشاشة الرئيسية»، وبعدين «إضافة».</span></div>' +
        '<div class="ios-step"><span class="n">٤</span><span>هتلاقي أيقونة «تلقين» على الشاشة، وافتحها زي أي تطبيق — الصفحات والتلقين بيشتغلوا.</span></div>' +
        (isIOS() ? '<div class="ios-step"><span class="n">✓</span><span>إنت على آيفون دلوقتي، فالخطوات دي بالظبط ليك.</span></div>' : '') +
        '</div>');
    };
  }

  /* ---------- قسم «المصحف»: تشغيل السورة كاملة بتزامن كلمة-كلمة ---------- */
  var QDC = 'https://api.qurancdn.com/api/qdc/audio/reciters/';
  /* القراء اللي quran.com بيوفّر لهم توقيت كلمة-كلمة (اتأكدت لكل واحد) */
  var QDC_RECS = [
    { id: '9',   name: 'محمد صديق المنشاوي' },
    { id: '6',   name: 'محمود خليل الحصري' },
    { id: '3',   name: 'عبدالرحمن السديس' },
    { id: '2',   name: 'عبدالباسط عبدالصمد (مرتل)' },
    { id: '1',   name: 'عبدالباسط عبدالصمد (مجوّد)' },
    { id: '10',  name: 'سعود الشريم' },
    { id: '4',   name: 'أبو بكر الشاطري' },
    { id: '5',   name: 'هاني الرفاعي' },
    { id: '7',   name: 'مشاري العفاسي' },
    { id: '173', name: 'مشاري العفاسي (نسخة ثانية)' },
    { id: '97',  name: 'ياسر الدوسري' },
    { id: '161', name: 'خليفة الطنيجي' },
    { id: 'jaleel', name: 'خالد الجليل — تلاوة كاملة بدون تظليل', nosync: true,
      base: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/' },
    { id: 'maher_ns', name: 'ماهر المعيقلي — تلاوة كاملة بدون تظليل', nosync: true,
      base: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/' },
    { id: 'banna_ns', name: 'محمود علي البنا — تلاوة كاملة بدون تظليل', nosync: true,
      base: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r1/' }
  ];
  function qdcRec() {
    for (var i = 0; i < QDC_RECS.length; i++) if (QDC_RECS[i].id === S.mrec) return QDC_RECS[i];
    return QDC_RECS[0];
  }
  var M = { on: false, surah: 0, timings: null, cache: {}, curVerse: null, curWord: -1, busy: false, watch: null };

  function clearHl() {
    var ws = document.querySelectorAll('.word.hl, .word.hl-cur');
    for (var i = 0; i < ws.length; i++) ws[i].classList.remove('hl', 'hl-cur');
  }
  function hlVerse(key, wordIdx) {
    clearHl();
    var row = A2W[key];
    if (!row) return;
    var first = row[2], last = row[3];
    for (var w = first; w <= last; w++) {
      var el = document.querySelector('.word[data-w="' + w + '"]');
      if (!el) continue;
      el.classList.add('hl');
      if (wordIdx && (w - first + 1) === wordIdx) el.classList.add('hl-cur');
    }
  }
  function fetchTimings(surah) {
    var ck = qdcRec().id + ':' + surah;
    if (M.cache[ck]) return Promise.resolve(M.cache[ck]);
    var url = QDC + qdcRec().id + '/audio_files?chapter=' + surah + '&segments=true';
    return fetch(url).then(function (r) { return r.json(); }).then(function (d) {
      var f = (d.audio_files || [])[0];
      if (!f) throw new Error('no audio');
      M.cache[ck] = f;
      return f;
    });
  }
  function mushafPlay(surah, startVerse) {
    if (!META) return;
    if (S.talqeen) tqStop();
    M.busy = true;
    var rec = qdcRec();
    if (rec.nosync) {
      var a0 = aud2();
      M.on = true; M.surah = surah; M.timings = null;
      M.curVerse = null; M.curWord = -1; M.busy = false;
      clearHl();
      a0.src = rec.base + p3(surah) + '.mp3';
      var p0 = a0.play();
      if (p0 && p0.catch) p0.catch(function (e) {
        var nm0 = e && e.name;
        if (nm0 === 'NotAllowedError' || nm0 === 'SecurityError') {
          toast('المس الشاشة عشان يشتغل الصوت');
          waitGesture(function () { mushafPlay(surah, startVerse); });
        } else if (nm0 !== 'AbortError') { toast('مش قادر يشغّل الصوت — اتأكد من النت'); }
      });
      showSbar();
      goPage(META.surahPage[surah - 1]);
      startWatch();
      return;
    }
    toast('بجيب التلاوة…');
    fetchTimings(surah).then(function (f) {
      var a = aud2();
      M.on = true; M.surah = surah; M.timings = f.verse_timings || [];
      M.curVerse = null; M.curWord = -1; M.busy = false;
      a.src = f.audio_url;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function (e) {
        var nm = e && e.name;
        if (nm === 'NotAllowedError' || nm === 'SecurityError') {
          toast('المس الشاشة عشان يشتغل الصوت');
          waitGesture(function () { mushafPlay(surah); });
        } else if (nm !== 'AbortError') { toast('مش قادر يشغّل الصوت — اتأكد من النت'); }
      });
      showSbar();
      goPage(META.surahPage[surah - 1]);
      if (startVerse) setTimeout(function () { mushafSeek(startVerse); }, 700);
      startWatch();
    }).catch(function (err) {
      M.busy = false;
      try { console.error('mushafPlay', err && (err.stack || err.message || err)); } catch (e) {}
      toast('مش قادر أجيب التلاوة — اتأكد من النت');
    });
  }
  function startWatch() {
    stopWatch();
    M.watch = setInterval(function () { if (M.on) { try { mushafTick(); } catch (e) {} } }, 900);
  }
  function stopWatch() {
    if (M.watch) { clearInterval(M.watch); M.watch = null; }
  }
  function mushafStop() {
    stopWatch();
    M.on = false;
    try { if (AUD2) AUD2.pause(); } catch (e) {}
    clearHl();
    var bar = $('sbar'); if (bar) bar.hidden = true;
    document.body.classList.remove('sbar-on');
  }
  function showSbar() {
    var bar = $('sbar'); if (!bar) return;
    var nm = qdcRec().name;
    $('sbarTitle').textContent = 'سورة ' + (META.names[M.surah - 1] || '') + ' — ' + nm;
    $('sbarToggle').textContent = (AUD2 && !AUD2.paused) ? '⏸' : '▶';
    bar.hidden = false;
    document.body.classList.add('sbar-on');
    sbarTop();
  }
  function sbarTop() {
    var bar = $('sbar');
    if (!bar) return;
    var y = 0;
    ['.top', '.tabs', '#sectbar'].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (el) y += el.getBoundingClientRect().height;
    });
    bar.style.top = Math.round(y) + 'px';
    document.body.style.setProperty('--sbarh', Math.round(bar.getBoundingClientRect().height) + 'px');
  }
  function mushafTick() {
    if (!M.on || !M.timings) return;
    var a = aud2();
    var t = a.currentTime * 1000;
    var v = null;
    for (var i = 0; i < M.timings.length; i++) {
      var vt = M.timings[i];
      if (t >= vt.timestamp_from && t < vt.timestamp_to) { v = vt; break; }
    }
    if (!v) return;
    var wIdx = 0;
    var segs = v.segments || [];
    for (var j = 0; j < segs.length; j++) {
      var sg = segs[j];
      if (sg && sg.length >= 3 && t >= sg[1] && t < sg[2]) { wIdx = sg[0]; break; }
    }
    if (M.curVerse === v.verse_key && M.curWord === wIdx) return;
    M.curVerse = v.verse_key; M.curWord = wIdx;
    var pg = pageOfAyah(v.verse_key);
    /* التقليب: مرة واحدة لكل آية، وللأمام بس، وبقفل زمني */
    if (pg && pg !== S.page && pg > S.page && M.turnAyah !== v.verse_key) {
      var now = Date.now();
      if (!M.turnAt || now - M.turnAt > 350) {
        M.turnAyah = v.verse_key; M.turnPage = pg; M.turnAt = now;
        S.page = pg; save(); render();
      }
    }
    hlVerse(v.verse_key, wIdx);
  }
  function mushafSeek(key) {
    if (!M.on || !M.timings) { toast('شغّل السورة الأول من الفهرس'); return; }
    var vt = null;
    for (var i = 0; i < M.timings.length; i++) if (M.timings[i].verse_key === key) { vt = M.timings[i]; break; }
    if (!vt) return;
    var a = aud2();
    try { a.currentTime = vt.timestamp_from / 1000; } catch (e) {}
    M.curVerse = null; M.curWord = -1; M.turnAyah = null; M.turnAt = 0;
    mushafTick();
  }
  function onSurahEnded() {
    if (!M.on) return;
    if (M.surah < 114) mushafPlay(M.surah + 1);
    else { mushafStop(); toast('خلص المصحف — تقبّل الله'); }
  }
  function surahOfPage(pg) {
    var n = 1;
    for (var i = 0; i < META.surahPage.length; i++) if (META.surahPage[i] <= pg) n = i + 1;
    return n;
  }
  function mushafPlayHere() {
    if (M.on) { mushafToggle(); return; }
    var n = surahOfPage(S.page);
    mushafPlay(n);
  }
  function mushafToggle() {
    if (!M.on) return;
    var a = aud2();
    if (a.paused) { a.play().catch(function () {}); } else { a.pause(); }
    setTimeout(showSbar, 60);
  }

  /* ---------- الأقسام: المصحف / التلقين ---------- */
  function setMode(m) {
    if (m === 'mushaf') { if (S.talqeen) tqStop(); }
    else { if (M.on) mushafStop(); }
    S.mode = m; save();
    document.body.classList.remove('mode-mushaf', 'mode-talqeen');
    document.body.classList.add('mode-' + m);
    $('tabMushaf').className = 'tab' + (m === 'mushaf' ? ' on' : '');
    $('tabTalqeen').className = 'tab' + (m === 'talqeen' ? ' on' : '');
    if (m === 'talqeen') hideBar();
    renderSectbar();
    applyZoom();
  }
  function renderSectbar() {
    var bar = $('sectbar');
    if (!bar) return;
    var recName = (S.mode === 'mushaf') ? qdcRec().name : ('الشيخ ' + reciterName());
    bar.innerHTML =
      (S.mode === 'mushaf' ? '<button class="sb sb-play" id="sbPlay">▶ شغّل</button>' : '') +
      '<button class="sb sb-rec" id="sbRec">القارئ: ' + recName + ' ▾</button>' +
      '<div class="sb-z"><button class="sb" id="sbZoomOut">−</button>' +
      '<span id="zoomLbl">' + ar(Math.round(S.zoom * 100)) + '٪</span>' +
      '<button class="sb" id="sbZoomIn">+</button></div>';
    $('sbRec').onclick = reciterSheet;
    if ($('sbPlay')) $('sbPlay').onclick = function () { mushafPlayHere(); };
    $('sbZoomIn').onclick = function () { zoomStep(1); };
    $('sbZoomOut').onclick = function () { zoomStep(-1); };
    sbarTop();
  }
  function aboutSheet() {
    var h =
      '<div class="about">' +
        '<img class="about-card" src="images/sadaqah-card.jpg" alt="صدقة جارية على روح المرحوم الحاج محمود عبده أحمد الشطوى">' +
        '<div class="about-ded">صدقة جارية على روح المرحوم الحاج محمود عبده أحمد الشطوى</div>' +
        '<div class="about-dua">اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسّع مدخله، واغسله بالماء والثلج والبرد، ونقّه من الخطايا كما يُنقّى الثوب الأبيض من الدنس، وأبدله دارًا خيرًا من داره، وأهلًا خيرًا من أهله، وأدخله الجنة، وأعذه من عذاب القبر ومن عذاب النار.</div>' +
        '<div class="about-fatiha">أسألكم الفاتحة</div>' +
        '<div class="about-app">تطبيق تلقين القرآن — الإصدار ' + APP_VER + '</div>' +
      '</div>';
    openSheet('حول التطبيق', h);
  }
  function reciterSheet() {
    var h = '';
    if (S.mode === 'mushaf') {
      h += '<div class="slabel">قراء السورة الكاملة (تزامن كلمة-كلمة)</div><div class="chips">';
      QDC_RECS.forEach(function (r) {
        h += '<button class="chip' + (S.mrec === r.id ? ' on' : '') + '" data-mrec="' + r.id + '">' + r.name + '</button>';
      });
      h += '</div>';
    } else {
      h += '<div class="slabel">قراء التلقين (آية آية)</div><div class="chips">';
      RECITERS.forEach(function (r) {
        h += '<button class="chip' + (S.reciter === r.id ? ' on' : '') + '" data-rec="' + r.id + '">الشيخ ' + r.name + '</button>';
      });
      h += '</div>';
    }
    openSheet('اختيار القارئ', h);
  }

  /* splash — صدقة جارية */
  function closeSplash() {
    var sp = $('splash');
    if (!sp) return;
    sp.className = 'hide';
    sp.setAttribute('aria-hidden', 'true');
    setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 400);
  }
  if ($('spGo')) $('spGo').onclick = closeSplash;
  if ($('splash')) $('splash').addEventListener('click', function (e) {
    if (e.target === $('splash')) closeSplash();
  });

  /* ---------- pinch zoom (سفاري آيفون + أندرويد) ---------- */
  var PINCH = { on: false, d0: 0, z0: 1 };
  function tdist(t) {
    var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY;
    return Math.sqrt(dx * dx + dy * dy) || 1;
  }
  var stageEl = $('stage');
  stageEl.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length === 2) {
      PINCH.on = true; PINCH.d0 = tdist(e.touches); PINCH.z0 = S.zoom;
      e.preventDefault();
    }
  }, { passive: false });
  stageEl.addEventListener('touchmove', function (e) {
    if (PINCH.on && e.touches && e.touches.length === 2) {
      setZoomLive(PINCH.z0 * (tdist(e.touches) / PINCH.d0));
      e.preventDefault();
    }
  }, { passive: false });
  stageEl.addEventListener('touchend', function (e) {
    if (PINCH.on && (!e.touches || e.touches.length < 2)) {
      PINCH.on = false; save();
      toast('حجم الصفحة: ' + ar(Math.round(S.zoom * 100)) + '٪');
    }
  });
  /* منع تكبير سفاري للصفحة نفسها — التكبير بقى جوّه المصحف */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('gesturechange', function (e) { e.preventDefault(); });
  document.addEventListener('gestureend', function (e) { e.preventDefault(); });

  /* swipe */
  var sx = 0, sy = 0;
  document.addEventListener('touchstart', function (e) {
    if (!e.touches || !e.touches[0]) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (PINCH.on || S.zoom > 1.02) return;   /* مكبّر؟ السحب بيحرّك الصفحة مش بيقلّب */
    var ct = e.changedTouches && e.changedTouches[0];
    if (!ct) return;
    var dx = ct.clientX - sx, dy = ct.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 50) {
      goPage(dx > 0 ? S.page - 1 : S.page + 1);
    }
  }, { passive: true });

  /* ---------- boot ---------- */
  /* ---------- تحديث تلقائي ---------- */
  function registerSW() {
    try {
      if (!('serviceWorker' in navigator)) return;
      if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
      navigator.serviceWorker.register('sw.js').catch(function () {});
    } catch (e) {}
  }
  function checkVersion() {
    try {
      fetch('version.json?ts=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j || !j.v || j.v === BUILD) return;
          var seen = '';
          try { seen = sessionStorage.getItem('tq_reload') || ''; } catch (e) {}
          if (seen === j.v) return;               /* ريلود مرة واحدة بس — مفيش لوب */
          try { sessionStorage.setItem('tq_reload', j.v); } catch (e) {}
          location.replace(location.pathname + '?v=' + encodeURIComponent(j.v));
        }).catch(function () {});
    } catch (e) {}
  }
  function startUpdateWatch() {
    registerSW();
    setTimeout(checkVersion, 1500);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) checkVersion();
    });
  }

  function boot() {
    load();
    var src;
    if (window.TQ_DATA && window.TQ_DATA.pages && window.TQ_DATA.ayahmap && window.TQ_DATA.meta) {
      /* البيانات جوّه الملف نفسه — مفيش أي طلب شبكة ولا XHR */
      src = Promise.resolve([window.TQ_DATA.pages, window.TQ_DATA.ayahmap, window.TQ_DATA.meta]);
    } else {
      src = Promise.all([
        fetch('data/pages.json').then(function (r) { return r.json(); }),
        fetch('data/ayahmap.json').then(function (r) { return r.json(); }),
        fetch('data/meta.json').then(function (r) { return r.json(); })
      ]);
    }
    src.then(function (res) {
      PAGES = res[0]; AM = res[1]; META = res[2];
      AM.forEach(function (a) {
        var k = a[0] + ':' + a[1];
        A2W[k] = a;
        for (var w = a[2]; w <= a[3]; w++) W2A[w] = k;
      });
      render();
      applyZoom();
      window.addEventListener('resize', applyZoom);
      var m = (location.hash || '').match(/^#(\d+):(\d+)$/);
      if (m) {
        var key = (+m[1]) + ':' + (+m[2]);
        if (A2W[key]) { goPage(pageOfAyah(key)); selectAyah(key); }
      }
    }).catch(function (err) { try { console.error('boot', err); } catch (e) {} toast('مش قادر أفتح المصحف'); });
  }
  boot();
  startUpdateWatch();
  setupDlBar();
  setMode(S.mode || 'mushaf');
})();
