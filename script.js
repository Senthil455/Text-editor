(function () {
  "use strict";
  const STORAGE_KEY = "texteditor_content";
  const THEME_KEY = "texteditor_theme";
  const editor = document.getElementById("editorContent");
  let saveTimeout = null;
  function debounce(fn, delay) {
    return function () {
      const context = this;
      const args = arguments;
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(function () {
        fn.apply(context, args);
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
      (t.split("\n")[0] || "doc")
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
    const k = e.key.toLowerCase();
    const a = shortcuts[k];
    if (!a) return;
    e.preventDefault();
    if (typeof a === "object") execCommand(a.cmd, a.value);
    else execCommand(a);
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
    const debouncedSave = debounce(function () {
      updateCounts();
      saveContent();
    }, 500);
    editor.addEventListener("input", debouncedSave);
    editor.addEventListener("keydown", handleShortcut);
    updateCounts();
  });
})();
