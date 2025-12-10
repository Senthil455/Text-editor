(function () {
  "use strict";
  const STORAGE_KEY = "texteditor_content";
  const THEME_KEY = "texteditor_theme";
  const editor = document.getElementById("editorContent");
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
  function saveContent() {
    try {
      localStorage.setItem(STORAGE_KEY, editor.innerHTML);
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
    const range = document.createRange();
    const walker = document.createTreeWalker(
      editor,
      NodeFilter.SHOW_TEXT,
      null,
      false,
    );
    let node;
    let off = 0;
    while ((node = walker.nextNode())) {
      const nl = node.textContent.length;
      if (off + nl > start) {
        const o = start - off;
        range.setStart(node, o);
        range.setEnd(node, Math.min(o + len, nl));
        break;
      }
      off += nl;
    }
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  function replaceCurrent(query, replacement) {
    if (!query || query.length === 0) return;
    const sel = window.getSelection();
    if (sel.rangeCount > 0) {
      const r = sel.getRangeAt(0);
      if (r.toString() === query) {
        r.deleteContents();
        r.insertNode(document.createTextNode(replacement));
        lastFindIndex += replacement.length - query.length;
        saveContent();
      }
    }
  }
  function replaceAll(query, replacement) {
    if (!query || query.length === 0) return;
    const text = editor.innerText || "";
    if (text.indexOf(query) === -1) return;
    const r = text.split(query).join(replacement);
    editor.innerHTML = "<p>" + r.split("\\n").join("</p><p>") + "</p>";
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
