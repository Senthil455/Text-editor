(function () {
  "use strict";
  const STORAGE_KEY = "texteditor_content";
  const THEME_KEY = "texteditor_theme";
  const TABS_KEY = "texteditor_tabs";
  const editor = document.getElementById("editorContent");
  const tabBar = document.getElementById("tabBar");
  const newTabBtn = document.getElementById("newTabBtn");
  let documents = [{ name: "Untitled-1", content: "" }];
  let activeIndex = 0;
  let saveTimeout = null;
  function debounce(fn, delay) {
    return function () {
      const ctx = this;
      const a = arguments;
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(function () {
        fn.apply(ctx, a);
      }, delay);
    };
  }
  const wordCountEl = document.getElementById("wordCount");
  const charCountEl = document.getElementById("charCount");
  function updateCounts() {
    const t = editor.innerText || "";
    wordCountEl.textContent =
      "Words: " + (t.trim() ? t.trim().split(/\s+/).length : 0);
    charCountEl.textContent = "Chars: " + t.length;
  }
  function saveDocuments() {
    try {
      localStorage.setItem(TABS_KEY, JSON.stringify(documents));
    } catch (e) {}
  }
  function switchTab(index) {
    documents[activeIndex].content = editor.innerHTML;
    activeIndex = index;
    editor.innerHTML = documents[index].content || "<p></p>";
    renderTabs();
    updateCounts();
  }
  function addTab() {
    documents.push({
      name: "Untitled-" + (documents.length + 1),
      content: "<p></p>",
    });
    switchTab(documents.length - 1);
  }
  function renderTabs() {
    var h = "";
    for (var i = 0; i < documents.length; i++) {
      h +=
        '<div class="tab' +
        (i === activeIndex ? " active" : "") +
        '" data-index="' +
        i +
        '">' +
        documents[i].name +
        "</div>";
    }
    var et = tabBar.querySelectorAll(".tab");
    et.forEach(function (t) {
      t.remove();
    });
    var tmp = document.createElement("div");
    tmp.innerHTML = h;
    while (tmp.firstChild) {
      tabBar.insertBefore(tmp.firstChild, newTabBtn);
    }
  }
  function saveContent() {
    documents[activeIndex].content = editor.innerHTML;
    try {
      localStorage.setItem(STORAGE_KEY, editor.innerHTML);
      saveDocuments();
    } catch (e) {
      console.warn("Auto-save failed:", e);
    }
  }
  function loadContent() {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) editor.innerHTML = s;
    } catch (e) {
      console.warn("Failed to load content:", e);
    }
  }
  function setTheme(d) {
    if (d) {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem(THEME_KEY, "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem(THEME_KEY, "light");
    }
  }
  function loadTheme() {
    const s = localStorage.getItem(THEME_KEY);
    if (s === "dark") setTheme(true);
  }
  function exportAsText() {
    const t = editor.innerText || "";
    const f =
      (t.split("\\n")[0] || "doc")
        .substring(0, 30)
        .replace(/[^a-zA-Z0-9 _-]/g, "")
        .trim() || "doc";
    const b = new Blob([t], { type: "text/plain" });
    const u = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = u;
    a.download = f + ".txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(u);
  }
  function execCommand(c, v) {
    document.execCommand(c, false, v || null);
    editor.focus();
    updateCounts();
    saveContent();
  }
  const shortcuts = {
    b: "bold",
    i: "italic",
    u: "underline",
    s: "strikeThrough",
    1: { cmd: "heading", value: "h1" },
    2: { cmd: "heading", value: "h2" },
    3: { cmd: "heading", value: "h3" },
  };
  function handleShortcut(e) {
    if (!e.ctrlKey && !e.metaKey) return;
    if (e.key.toLowerCase() === "f") {
      e.preventDefault();
      toggleFindReplace();
      return;
    }
    const k = e.key.toLowerCase();
    const a = shortcuts[k];
    if (!a) return;
    e.preventDefault();
    if (typeof a === "object") execCommand(a.cmd, a.value);
    else execCommand(a);
  }
  let lastFindIndex = -1;
  function findText(query, forward) {
    if (!query || query.length === 0) return;
    const text = editor.innerText || "";
    if (forward) {
      const idx = text.indexOf(query, lastFindIndex + 1);
      if (idx !== -1) {
        lastFindIndex = idx;
        selectText(idx, query.length);
      } else {
        lastFindIndex = text.indexOf(query);
        if (lastFindIndex !== -1) selectText(lastFindIndex, query.length);
      }
    } else {
      const idx = text.lastIndexOf(query, lastFindIndex - 1);
      if (idx !== -1) {
        lastFindIndex = idx;
        selectText(idx, query.length);
      } else {
        lastFindIndex = text.lastIndexOf(query);
        if (lastFindIndex !== -1) selectText(lastFindIndex, query.length);
      }
    }
  }
  function selectText(start, len) {
    const r = document.createRange();
    const w = document.createTreeWalker(
      editor,
      NodeFilter.SHOW_TEXT,
      null,
      false,
    );
    let n;
    let o = 0;
    while ((n = w.nextNode())) {
      const nl = n.textContent.length;
      if (o + nl > start) {
        const s = start - o;
        r.setStart(n, s);
        r.setEnd(n, Math.min(s + len, nl));
        break;
      }
      o += nl;
    }
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }
  function replaceCurrent(q, r) {
    if (!q || q.length === 0) return;
    const sel = window.getSelection();
    if (sel.rangeCount > 0) {
      const rn = sel.getRangeAt(0);
      if (rn.toString() === q) {
        rn.deleteContents();
        rn.insertNode(document.createTextNode(r));
        lastFindIndex += r.length - q.length;
        saveContent();
      }
    }
  }
  function replaceAll(q, r) {
    if (!q || q.length === 0) return;
    const text = editor.innerText || "";
    if (text.indexOf(q) === -1) return;
    editor.innerHTML =
      "<p>" + text.split(q).join(r).split("\\n").join("</p><p>") + "</p>";
    saveContent();
    updateCounts();
  }
  function toggleFindReplace() {
    const p = document.getElementById("findReplacePanel");
    p.classList.toggle("hidden");
    if (!p.classList.contains("hidden")) {
      document.getElementById("findInput").focus();
      document.getElementById("findInput").select();
    }
  }
  function initFindReplace() {
    const fi = document.getElementById("findInput");
    const ri = document.getElementById("replaceInput");
    document
      .getElementById("findReplaceBtn")
      .addEventListener("click", toggleFindReplace);
    document
      .getElementById("findReplaceClose")
      .addEventListener("click", toggleFindReplace);
    document
      .getElementById("findNextBtn")
      .addEventListener("click", function () {
        findText(fi.value, true);
      });
    document
      .getElementById("findPrevBtn")
      .addEventListener("click", function () {
        findText(fi.value, false);
      });
    document
      .getElementById("replaceBtn")
      .addEventListener("click", function () {
        replaceCurrent(fi.value, ri.value);
      });
    document
      .getElementById("replaceAllBtn")
      .addEventListener("click", function () {
        replaceAll(fi.value, ri.value);
      });
    fi.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        findText(fi.value, true);
      }
    });
  }
  function initTabs() {
    tabBar.addEventListener("click", function (e) {
      const tab = e.target.closest(".tab");
      if (tab) {
        const idx = parseInt(tab.dataset.index);
        if (idx !== activeIndex) switchTab(idx);
      }
    });
    newTabBtn.addEventListener("click", addTab);
  }
  function initToolbar() {
    const t = document.getElementById("toolbar");
    t.addEventListener("click", function (e) {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.id === "darkModeToggle") {
        setTheme(
          document.documentElement.getAttribute("data-theme") !== "dark",
        );
        return;
      }
      if (b.id === "exportBtn") {
        exportAsText();
        return;
      }
      execCommand(b.dataset.cmd, b.dataset.value);
    });
    t.addEventListener("change", function (e) {
      const el = e.target;
      if (el.id === "fontSize") execCommand("fontSize", el.value);
      else if (el.id === "fontName") execCommand("fontName", el.value);
      else if (el.id === "textColor") execCommand("foreColor", el.value);
      else if (el.id === "bgColor") execCommand("hiliteColor", el.value);
    });
  }
  document.addEventListener("DOMContentLoaded", function () {
    loadTheme();
    loadContent();
    initTabs();
    initToolbar();
    initFindReplace();
    const ds = debounce(function () {
      updateCounts();
      saveContent();
    }, 500);
    editor.addEventListener("input", ds);
    editor.addEventListener("keydown", handleShortcut);
    updateCounts();
  });
})();
