(function () {
  const PREFIX_KEY = 'tf_docs_prefix';
  const ALLOWED = ['!', ',', '.', '/'];
  const subscribers = new Set();

  function getPrefix() {
    try {
      const stored = localStorage.getItem(PREFIX_KEY);
      if (stored && ALLOWED.includes(stored)) return stored;
    } catch {}
    return '!';
  }

  function setPrefix(next) {
    if (!ALLOWED.includes(next)) return;
    try { localStorage.setItem(PREFIX_KEY, next); } catch {}
    document.querySelectorAll('.prefix-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.prefix === next);
    });
    subscribers.forEach((fn) => fn(next));
  }

  function onPrefixChange(fn) {
    subscribers.add(fn);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightUsage(usage) {
    if (!usage) return '';
    return escapeHtml(usage)
      .replace(/(--[a-z0-9_-]+)/gi, '<span class="tok-flag">$1</span>')
      .replace(/(&lt;[^&]+&gt;)/g, '<span class="tok-req">$1</span>')
      .replace(/(\[[^\]]+\])/g, '<span class="tok-opt">$1</span>')
      .replace(/(\|)/g, '<span class="tok-sep">$1</span>');
  }

  function renderSyntaxHtml(prefix, cmdName, usage, subName) {
    const subPart = subName ? ` <span class="tok-sub">${escapeHtml(subName)}</span>` : '';
    const usagePart = usage ? ` ${highlightUsage(usage)}` : '';
    return `<span class="tok-prefix">${escapeHtml(prefix)}</span><span class="tok-cmd">${escapeHtml(cmdName)}</span>${subPart}${usagePart}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    let el = document.getElementById('tf-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tf-toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
  }

  async function copyText(text, btn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
    }
    showToast(`Copied: ${text.slice(0, 40)}${text.length > 40 ? '...' : ''}`);
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = 'Copied!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove('copied');
      }, 1200);
    }
  }

  function logoSvg() {
    return `<svg width="26" height="20" viewBox="0 0 26 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="2" width="9" height="3" fill="#FFFFFF"/>
      <rect x="8" y="5" width="3" height="4" fill="#FFFFFF"/>
      <rect x="2" y="9" width="9" height="3" fill="#FFFFFF"/>
      <rect x="2" y="12" width="3" height="3" fill="#FFFFFF"/>
      <rect x="2" y="15" width="9" height="3" fill="#FFFFFF"/>
      <rect x="15" y="2" width="9" height="3" fill="#FFFFFF"/>
      <rect x="15" y="5" width="3" height="4" fill="#FFFFFF"/>
      <rect x="15" y="9" width="9" height="3" fill="#38BDF8"/>
      <rect x="21" y="12" width="3" height="3" fill="#FFFFFF"/>
      <rect x="15" y="15" width="9" height="3" fill="#FFFFFF"/>
    </svg>`;
  }

  function renderTopbar(activePage) {
    const meta = window.TWENTYFIVE_DOCS?.meta || {};
    const curPrefix = getPrefix();
    const prefixButtons = ALLOWED.map(
      (p) => `<button class="prefix-btn${p === curPrefix ? ' active' : ''}" data-prefix="${escapeHtml(p)}" title="Preview with prefix ${escapeHtml(p)}">${escapeHtml(p)}</button>`
    ).join('');

    const header = document.createElement('header');
    header.className = 'topbar';
    header.innerHTML = `
      <div class="topbar-inner">
        <div style="display:flex;align-items:center;gap:12px;">
          <button class="menu-toggle" id="sidebar-toggle" aria-label="Toggle navigation">☰</button>
          <a href="./index.html" class="brand">
            <span class="brand-mark">${logoSvg()}</span>
            <span>twentyFive</span>
            <span class="brand-tag">DOCS</span>
          </a>
          <nav class="nav-links" aria-label="Primary">
            <a href="./index.html" class="nav-link${activePage === 'overview' ? ' active' : ''}">Overview</a>
            <a href="./guide.html" class="nav-link${activePage === 'guide' ? ' active' : ''}">Dummy Guide</a>
            <a href="./commands.html" class="nav-link${activePage === 'commands' ? ' active' : ''}">Commands</a>
            <a href="./terms.html" class="nav-link${activePage === 'terms' ? ' active' : ''}">Terms</a>
            <a href="./privacy.html" class="nav-link${activePage === 'privacy' ? ' active' : ''}">Privacy</a>
          </nav>
        </div>
        <div class="nav-actions">
          <div class="prefix-switcher" role="group" aria-label="Command prefix preview">
            <span class="prefix-label">Prefix</span>
            ${prefixButtons}
          </div>
          <a class="btn btn-gh" href="${escapeHtml(meta.repoUrl || 'https://github.com/Jerated/twentyFive-docs')}" target="_blank" rel="noopener">GitHub</a>
          <a class="btn btn-primary" href="${escapeHtml(meta.inviteUrl || '#')}" target="_blank" rel="noopener">Invite Bot</a>
        </div>
      </div>
    `;
    document.body.prepend(header);

    header.querySelectorAll('.prefix-btn').forEach((btn) => {
      btn.addEventListener('click', () => setPrefix(btn.dataset.prefix));
    });

    const toggle = document.getElementById('sidebar-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        document.querySelector('.sidebar')?.classList.toggle('open');
      });
    }
  }

  function formatInlineCode(text) {
    return escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  window.TFDocs = {
    getPrefix,
    setPrefix,
    onPrefixChange,
    escapeHtml,
    formatInlineCode,
    highlightUsage,
    renderSyntaxHtml,
    copyText,
    showToast,
    renderTopbar,
  };
})();
