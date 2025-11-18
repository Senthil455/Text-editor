(function () {
  'use strict';
  const STORAGE_KEY = 'texteditor_content';
  const editor = document.getElementById('editorContent');
  const wordCountEl = document.getElementById('wordCount');
  const charCountEl = document.getElementById('charCount');
  function updateCounts() {
    const text = editor.innerText || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    wordCountEl.textContent = 'Words: ' + words;
    charCountEl.textContent = 'Chars: ' + chars;
  }
  function saveContent() {
    try { localStorage.setItem(STORAGE_KEY, editor.innerHTML); }
    catch (e) { console.warn('Auto-save failed:', e); }
  }
  function loadContent() {
    try { const saved = localStorage.getItem(STORAGE_KEY); if (saved) editor.innerHTML = saved; }
    catch (e) { console.warn('Failed to load content:', e); }
  }
  function execCommand(cmd, value) {
    document.execCommand(cmd, false, value || null);
    editor.focus(); updateCounts(); saveContent();
  }
  document.addEventListener('DOMContentLoaded', function () {
    loadContent();
    const toolbar = document.getElementById('toolbar');
    toolbar.addEventListener('click', function (e) {
      const btn = e.target.closest('button'); if (!btn) return;
      execCommand(btn.dataset.cmd, btn.dataset.value);
    });
    toolbar.addEventListener('change', function (e) {
      const el = e.target;
      if (el.id === 'fontSize') execCommand('fontSize', el.value);
    });
    editor.addEventListener('input', function () { updateCounts(); saveContent(); });
    updateCounts();
  });
})();
