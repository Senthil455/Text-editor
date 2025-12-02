(function () {
  'use strict';
  const STORAGE_KEY = 'texteditor_content';
  const THEME_KEY = 'texteditor_theme';
  const editor = document.getElementById('editorContent');
  const wordCountEl = document.getElementById('wordCount');
  const charCountEl = document.getElementById('charCount');
  function updateCounts() { const text = editor.innerText || ''; const words = text.trim() ? text.trim().split(/\s+/).length : 0; const chars = text.length; wordCountEl.textContent = 'Words: ' + words; charCountEl.textContent = 'Chars: ' + chars; }
  function saveContent() { try { localStorage.setItem(STORAGE_KEY, editor.innerHTML); } catch (e) { console.warn('Auto-save failed:', e); } }
  function loadContent() { try { const saved = localStorage.getItem(STORAGE_KEY); if (saved) editor.innerHTML = saved; } catch (e) { console.warn('Failed to load content:', e); } }
  function setTheme(dark) { if (dark) { document.documentElement.setAttribute('data-theme', 'dark'); localStorage.setItem(THEME_KEY, 'dark'); } else { document.documentElement.removeAttribute('data-theme'); localStorage.setItem(THEME_KEY, 'light'); } }
  function exportAsText() { const text = editor.innerText || ''; const firstLine = text.split('\n')[0] || 'document'; const safeName = firstLine.substring(0, 30).replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'document'; const blob = new Blob([text], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = safeName + '.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); }
  function execCommand(cmd, value) { document.execCommand(cmd, false, value || null); editor.focus(); updateCounts(); saveContent(); }
  document.addEventListener('DOMContentLoaded', function () {
    loadContent();
    const toolbar = document.getElementById('toolbar');
    toolbar.addEventListener('click', function (e) {
      const btn = e.target.closest('button'); if (!btn) return;
      if (btn.id === 'darkModeToggle') { setTheme(document.documentElement.getAttribute('data-theme') !== 'dark'); return; }
      if (btn.id === 'exportBtn') { exportAsText(); return; }
      execCommand(btn.dataset.cmd, btn.dataset.value);
    });
    toolbar.addEventListener('change', function (e) { const el = e.target; if (el.id === 'fontSize') execCommand('fontSize', el.value); else if (el.id === 'fontName') execCommand('fontName', el.value); else if (el.id === 'textColor') execCommand('foreColor', el.value); else if (el.id === 'bgColor') execCommand('hiliteColor', el.value); });
    editor.addEventListener('input', function () { updateCounts(); saveContent(); });
    updateCounts();
  });
})();
