/* 罗店资讯：把 #newsList 的列表项渲染为卡片 + 分类筛选 + 分页
   静态 HTML 保持 <ul><li> 结构，无 JS 时仍是可读的完整列表。 */
(function () {
  "use strict";

  var ul = document.getElementById("newsList");
  if (!ul) return;

  var PAGE_SIZE = 9;
  var CAT_ORDER = ["区域动态", "便民服务", "游玩攻略", "历史文化", "美食住宿", "交通出行", "厂房租赁"];
  var items = [].slice.call(ul.getElementsByTagName("li"));

  function pad(n) { return n.length < 2 ? "0" + n : n; }

  function parseItem(li) {
    var a = li.querySelector("a");
    if (!a) return null;
    var title = (a.textContent || "").replace(/\s+/g, " ").trim();
    var raw = (li.textContent || "").replace(/\s+/g, " ").trim();
    var rest = raw.slice(raw.indexOf(title) + title.length).trim();
    rest = rest.replace(/^[—–\-]{2,}\s*/, "");
    var date = "";
    var m = rest.match(/（(\d{4})年(\d{1,2})月(?:(\d{1,2})日)?更新）/);
    if (m) {
      date = m[1] + "." + pad(m[2]) + (m[3] ? "." + pad(m[3]) : "");
      rest = rest.replace(m[0], "");
    }
    rest = rest.replace(/^[。，,；;\s]+|[。，,；;\s]+$/g, "");
    return {
      href: a.getAttribute("href"),
      title: title,
      desc: rest,
      date: date,
      cat: li.getAttribute("data-cat") || "资讯"
    };
  }

  var all = items.map(parseItem).filter(Boolean);
  if (all.length <= PAGE_SIZE) return; // 不足一页就不做分页

  var state = { cat: "all", page: 1 };

  /* ---------- 容器 ---------- */
  var toolbar = document.createElement("div");
  toolbar.className = "news-toolbar";

  var chips = document.createElement("div");
  chips.className = "news-chips";

  var meta = document.createElement("p");
  meta.className = "news-meta-line";

  var grid = document.createElement("div");
  grid.className = "news-grid";
  grid.id = "newsGrid";

  var pager = document.createElement("nav");
  pager.className = "news-pager";
  pager.setAttribute("aria-label", "资讯分页");

  toolbar.appendChild(chips);
  toolbar.appendChild(meta);

  var anchor = ul.parentNode;
  anchor.insertBefore(toolbar, ul.nextSibling);
  anchor.insertBefore(grid, toolbar.nextSibling);
  anchor.insertBefore(pager, grid.nextSibling);
  ul.style.display = "none";

  /* ---------- 分类筛选 ---------- */
  var counts = { all: all.length };
  all.forEach(function (it) { counts[it.cat] = (counts[it.cat] || 0) + 1; });

  var catList = ["all"].concat(CAT_ORDER.filter(function (c) { return counts[c]; }));
  Object.keys(counts).forEach(function (c) {
    if (c !== "all" && CAT_ORDER.indexOf(c) === -1) catList.push(c);
  });

  catList.forEach(function (cat) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "news-chip" + (cat === "all" ? " active" : "");
    b.setAttribute("data-cat", cat);
    b.setAttribute("aria-pressed", cat === "all" ? "true" : "false");
    b.textContent = cat === "all" ? "全部" : cat;
    var n = document.createElement("span");
    n.className = "n";
    n.textContent = counts[cat];
    b.appendChild(n);
    b.addEventListener("click", function () {
      state.cat = cat;
      state.page = 1;
      [].forEach.call(chips.children, function (c) {
        var on = c === b;
        c.classList.toggle("active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      render();
    });
    chips.appendChild(b);
  });

  /* ---------- 卡片 ---------- */
  function makeCard(it) {
    var a = document.createElement("a");
    a.className = "news-card";
    a.href = it.href;

    var cat = document.createElement("span");
    cat.className = "news-card-cat";
    cat.textContent = it.cat;

    var h3 = document.createElement("h3");
    h3.className = "news-card-title";
    h3.textContent = it.title;

    var p = document.createElement("p");
    p.className = "news-card-desc";
    p.textContent = it.desc;

    var foot = document.createElement("span");
    foot.className = "news-card-foot";

    var t = document.createElement("time");
    if (it.date) {
      t.textContent = "更新 " + it.date;
      t.setAttribute("datetime", it.date.replace(/\./g, "-"));
    } else {
      t.textContent = "罗店资讯";
    }

    var more = document.createElement("span");
    more.className = "news-card-more";
    more.textContent = "阅读全文 →";

    foot.appendChild(t);
    foot.appendChild(more);
    a.appendChild(cat);
    a.appendChild(h3);
    a.appendChild(p);
    a.appendChild(foot);
    return a;
  }

  function pagerBtn(label, disabled, onClick, isCurrent) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    if (disabled) b.disabled = true;
    if (isCurrent) {
      b.className = "active";
      b.setAttribute("aria-current", "page");
    }
    b.addEventListener("click", onClick);
    return b;
  }

  function scrollToGrid() {
    var top = grid.getBoundingClientRect().top + window.pageYOffset - 88;
    window.scrollTo({ top: top < 0 ? 0 : top, behavior: "smooth" });
  }

  /* ---------- 渲染 ---------- */
  function render() {
    var list = state.cat === "all" ? all : all.filter(function (it) { return it.cat === state.cat; });
    var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.page > pages) state.page = pages;

    grid.innerHTML = "";
    list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE).forEach(function (it) {
      grid.appendChild(makeCard(it));
    });

    meta.textContent = "共 " + list.length + " 篇 · 第 " + state.page + " / " + pages + " 页";

    pager.innerHTML = "";
    if (pages <= 1) return;

    pager.appendChild(pagerBtn("上一页", state.page === 1, function () {
      state.page--; render(); scrollToGrid();
    }));

    for (var i = 1; i <= pages; i++) {
      (function (n) {
        pager.appendChild(pagerBtn(String(n), false, function () {
          state.page = n; render(); scrollToGrid();
        }, n === state.page));
      })(i);
    }

    pager.appendChild(pagerBtn("下一页", state.page === pages, function () {
      state.page++; render(); scrollToGrid();
    }));
  }

  render();
})();