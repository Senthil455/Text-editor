(function () {
  'use strict';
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
  function execCommand(cmd, value) {
    document.execCommand(cmd, false, value || null);
    editor.focus();
    updateCounts();
  }
  document.addEventListener('DOMContentLoaded', function () {
    const toolbar = document.getElementById('toolbar');
    toolbar.addEventListener('click', function (e) {
      const btn = e.target.closest('button');
      if (!btn) return;
      execCommand(btn.dataset.cmd, btn.dataset.value);
    });
    toolbar.addEventListener('change', function (e) {
      const el = e.target;
      if (el.id === 'fontSize') execCommand('fontSize', el.value);
    });
    editor.addEventListener('input', updateCounts);
    updateCounts();
  });
})();
