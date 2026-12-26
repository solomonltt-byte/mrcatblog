/* ============================================================
   小猫先生的博客 · 站点交互
   纯原生 JS，无需构建工具
   ============================================================ */

(function () {
  "use strict";

  var POSTS = window.MRCAT_POSTS || [];
  var NOTES = window.MRCAT_NOTES || [];
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var state = { category: "全部", query: "", noteTag: "全部" };
  var VIEWS = ["home", "posts", "post", "notes", "about"];

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function inline(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }
  function dateCN(d) {
    var p = String(d).split("-");
    return p.length === 3 ? p[0] + "年" + Number(p[1]) + "月" + Number(p[2]) + "日" : d;
  }
  function dateShort(d) {
    var p = String(d).split("-");
    return p.length === 3 ? p[0] + "." + p[1] + "." + p[2] : d;
  }
  function yearOf(d) { return String(d).slice(0, 4); }
  function findPost(id) {
    for (var i = 0; i < POSTS.length; i++) if (POSTS[i].id === id) return POSTS[i];
    return null;
  }
  function categories() {
    var out = ["全部"];
    POSTS.forEach(function (p) { if (out.indexOf(p.category) < 0) out.push(p.category); });
    return out;
  }
  function noteTags() {
    var out = ["全部"];
    NOTES.forEach(function (n) { if (out.indexOf(n.tag) < 0) out.push(n.tag); });
    return out;
  }
  function cardHTML(p) {
    return '<article class="post-card">' +
      '<div class="card-meta"><span class="cat">' + esc(p.category) + '</span><span>·</span><time datetime="' + esc(p.date) + '">' + dateShort(p.date) + '</time><span>·</span><span>' + esc(p.readTime) + '</span></div>' +
      '<h3 class="card-title"><a href="#/post/' + esc(p.id) + '">' + esc(p.title) + '</a></h3>' +
      '<p class="card-excerpt">' + esc(p.excerpt) + '</p>' +
      '<div class="card-foot"><span class="tags">' + (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join("") + '</span><a class="more-link" href="#/post/' + esc(p.id) + '">读下去 <span aria-hidden="true">→</span></a></div>' +
      '</article>';
  }
  function noteItemHTML(n) {
    return '<div class="note-item"><div class="note-date">' + dateShort(n.date) + '</div><div class="note-body"><p>' + esc(n.text) + '</p><span class="note-tag">#' + esc(n.tag) + '</span></div></div>';
  }
  function sideCardHTML() {
    return '<h3>给路过的人</h3>' +
      '<p>这里不放提醒，也不攒未读。偶尔想起时来翻一页，看见一两句合心意的，就算没白来。</p>' +
      '<p style="margin-bottom:0">想说点什么，可以写信给小猫先生。</p>' +
      '<div class="side-stat"><div><b>' + POSTS.length + '</b>篇文章</div><div><b>' + NOTES.length + '</b>句碎碎念</div></div>';
  }

  /* ---------- 首页 ---------- */
  function renderHome() {
    var latestNote = NOTES[0];
    if (latestNote) {
      $("#quoteBand").innerHTML =
        '<span class="quote-mark" aria-hidden="true">“</span>' +
        '<p class="quote-text">' + esc(latestNote.text) + '</p>' +
        '<div class="quote-by">— ' + dateCN(latestNote.date) + ' · 碎碎念</div>';
    }
    var featured = POSTS.filter(function (p) { return p.featured; }).slice(0, 3);
    if (!featured.length) featured = POSTS.slice(0, 3);
    $("#featuredGrid").innerHTML = featured.map(cardHTML).join("");

    $("#homeNoteList").innerHTML = NOTES.slice(0, 5).map(noteItemHTML).join("");
    $("#homeSide").innerHTML = sideCardHTML();
    $("#heroMeta").innerHTML =
      '<span>MRCATBLOG.CV</span><span class="dot"></span>' +
      '<span>' + POSTS.length + ' 篇文字</span><span class="dot"></span>' +
      '<span>' + NOTES.length + ' 句碎碎念</span><span class="dot"></span>' +
      '<span>缓慢更新中</span>';
  }

  /* ---------- 文章列表 ---------- */
  function renderFilters() {
    $("#postFilters").innerHTML = categories().map(function (c) {
      return '<button type="button" class="filter-btn' + (state.category === c ? " active" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join("");
  }
  function renderPosts() {
    renderFilters();
    var q = state.query.trim().toLowerCase();
    var list = POSTS.filter(function (p) {
      var catOk = state.category === "全部" || p.category === state.category;
      var qOk = !q || (p.title + " " + p.excerpt + " " + p.category + " " + (p.tags || []).join(" ") + " " +
        p.body.map(function (b) { return b.text || ""; }).join(" ")).toLowerCase().indexOf(q) >= 0;
      return catOk && qOk;
    });
    if (!list.length) {
      $("#postArchive").innerHTML = '<p class="empty">这一页暂时空着，换个词试试，或者去窗边坐一会儿。</p>';
      return;
    }
    var groups = {};
    list.forEach(function (p) {
      var y = yearOf(p.date);
      if (!groups[y]) groups[y] = [];
      groups[y].push(p);
    });
    $("#postArchive").innerHTML = Object.keys(groups).sort(function (a, b) { return b - a; }).map(function (y) {
      return '<div class="year-group"><h2 class="year-label">' + y + '</h2><div class="row-list">' +
        groups[y].map(function (p) {
          return '<div class="row-item"><time class="row-date" datetime="' + esc(p.date) + '">' + dateShort(p.date) + '</time>' +
            '<a class="row-title" href="#/post/' + esc(p.id) + '">' + esc(p.title) + '</a>' +
            '<span class="row-cat">' + esc(p.category) + ' · ' + esc(p.readTime) + '</span></div>';
        }).join("") + '</div></div>';
    }).join("");
  }

  /* ---------- 单篇文章 ---------- */
  function renderPost(id) {
    var p = findPost(id) || POSTS[0];
    if (!p) { location.hash = "#/posts"; return; }
    document.title = p.title + " · 小猫先生的博客";
    $("#artCat").textContent = p.category;
    $("#artTitle").textContent = p.title;
    $("#artMeta").innerHTML =
      '<time datetime="' + esc(p.date) + '">' + dateCN(p.date) + '</time><span class="dot"></span>' +
      '<span>' + esc(p.category) + '</span><span class="dot"></span><span>' + esc(p.readTime) + '</span>';
    $("#artLead").textContent = p.excerpt;
    $("#artBody").innerHTML = (p.body || []).map(function (b) {
      if (b.type === "h2") return "<h2>" + inline(b.text) + "</h2>";
      if (b.type === "quote") return "<blockquote>" + inline(b.text) + "</blockquote>";
      if (b.type === "hr") return "<hr>";
      return "<p>" + inline(b.text) + "</p>";
    }).join("");
    $("#artTags").innerHTML = (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join("  ");
    $("#artDateEnd").textContent = dateCN(p.date);

    var idx = POSTS.indexOf(p);
    var prev = POSTS[idx + 1], next = POSTS[idx - 1];
    var nav = "";
    if (prev) nav += '<a class="prev" href="#/post/' + esc(prev.id) + '"><span>← 再往前一篇</span><b>' + esc(prev.title) + '</b></a>';
    if (next) nav += '<a class="next" href="#/post/' + esc(next.id) + '"><span>更新的一篇 →</span><b>' + esc(next.title) + '</b></a>';
    $("#artNav").innerHTML = nav;
    if (!prev && !next) $("#artNav").hidden = true;
    else $("#artNav").hidden = false;
  }

  /* ---------- 碎碎念 ---------- */
  function renderNoteFilters() {
    $("#noteFilters").innerHTML = noteTags().map(function (t) {
      return '<button type="button" class="filter-btn' + (state.noteTag === t ? " active" : "") + '" data-tag="' + esc(t) + '">' + esc(t) + '</button>';
    }).join("");
  }
  function renderNotes() {
    renderNoteFilters();
    var list = NOTES.filter(function (n) { return state.noteTag === "全部" || n.tag === state.noteTag; });
    $("#allNoteList").innerHTML = list.map(noteItemHTML).join("") || '<p class="empty">这个标签下还没有句子。</p>';
    $("#noteCount").textContent = "共 " + list.length + " 句";
    $("#notesSide").innerHTML = sideCardHTML();
  }

  /* ---------- 路由 ---------- */
  function route() {
    var hash = location.hash.replace(/^#\/?/, "");
    var parts = hash.split("/").filter(Boolean);
    var name = parts[0] || "home";
    if (name === "post" && parts[1]) name = "post";
    else if (VIEWS.indexOf(name) < 0) name = "home";

    VIEWS.forEach(function (v) {
      $("#view-" + v).hidden = (v !== name);
    });
    $$("#nav a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-route") === (name === "post" ? "posts" : name));
    });
    if (name === "home") { document.title = "小猫先生的博客 · 慢一点，像猫一样经过人间"; renderHome(); }
    if (name === "posts") { document.title = "全部文章 · 小猫先生的博客"; renderPosts(); }
    if (name === "post") renderPost(parts[1]);
    if (name === "notes") { document.title = "碎碎念 · 小猫先生的博客"; renderNotes(); }
    if (name === "about") document.title = "关于小猫先生 · 小猫先生的博客";

    closeSearch();
    window.scrollTo(0, 0);
    updateScroll();
  }

  /* ---------- 搜索浮层 ---------- */
  function openSearch() {
    $("#searchOverlay").hidden = false;
    $("#overlayInput").value = "";
    renderSearch("");
    setTimeout(function () { $("#overlayInput").focus(); }, 30);
  }
  function closeSearch() { $("#searchOverlay").hidden = true; }
  function renderSearch(q) {
    q = q.trim().toLowerCase();
    var box = $("#searchResults");
    if (!q) {
      box.innerHTML = '<div class="search-hint">试试搜「窗台」「猫」「命名」，或按 ESC 关闭。</div>';
      return;
    }
    var hits = POSTS.filter(function (p) {
      return (p.title + " " + p.excerpt + " " + p.category + " " + (p.tags || []).join(" ") + " " +
        p.body.map(function (b) { return b.text || ""; }).join(" ")).toLowerCase().indexOf(q) >= 0;
    });
    box.innerHTML = hits.length
      ? hits.map(function (p) {
          return '<a class="search-result" href="#/post/' + esc(p.id) + '"><b>' + esc(p.title) + '</b><small>' + dateShort(p.date) + ' · ' + esc(p.category) + '</small></a>';
        }).join("")
      : '<div class="search-hint">没有找到相关的文章。</div>';
  }

  /* ---------- 滚动与主题 ---------- */
  function updateScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    $("#head").classList.toggle("scrolled", y > 12);
    $("#toTop").classList.toggle("show", y > 420);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    $("#progress").style.width = (h > 0 ? Math.min(100, y / h * 100) : 0) + "%";
  }
  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "night" ? "#1c1a18" : "#faf6ee");
    try { localStorage.setItem("mrcat-theme", t); } catch (e) {}
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem("mrcat-theme"); } catch (e) {}
    if (saved === "night" || saved === "paper") setTheme(saved);
  }

  /* ---------- 事件 ---------- */
  document.addEventListener("click", function (e) {
    var catBtn = e.target.closest("[data-cat]");
    if (catBtn) { state.category = catBtn.getAttribute("data-cat"); renderPosts(); return; }
    var tagBtn = e.target.closest("[data-tag]");
    if (tagBtn) { state.noteTag = tagBtn.getAttribute("data-tag"); renderNotes(); return; }
    if (e.target.closest("#searchBtn")) { openSearch(); return; }
    if (e.target.closest("#closeSearch") || e.target.id === "searchOverlay") { closeSearch(); return; }
    if (e.target.closest("#themeBtn")) {
      setTheme(document.documentElement.getAttribute("data-theme") === "night" ? "paper" : "night");
      return;
    }
    if (e.target.closest("#toTop")) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSearch();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
  });
  $("#inlineSearch").addEventListener("input", function (e) { state.query = e.target.value; renderPosts(); });
  $("#overlayInput").addEventListener("input", function (e) { renderSearch(e.target.value); });
  window.addEventListener("hashchange", route);
  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", updateScroll);

  initTheme();
  route();
})();
