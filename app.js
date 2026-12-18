(function () {
  'use strict';

  var STORAGE_KEY = 'theme-preference';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var state = {
    items: [],
    status: 'all',
    org: 'all',
    language: 'all',
    query: ''
  };

  var elements = {
    statMerged: document.getElementById('stat-merged'),
    statOpen: document.getElementById('stat-open'),
    statIssues: document.getElementById('stat-issues'),
    statOrgs: document.getElementById('stat-orgs'),
    orgFilter: document.getElementById('org-filter'),
    langFilter: document.getElementById('lang-filter'),
    searchInput: document.getElementById('search-input'),
    resultsCount: document.getElementById('results-count'),
    resetFilters: document.getElementById('reset-filters'),
    root: document.getElementById('contributions-root'),
    themeToggle: document.getElementById('theme-toggle'),
    themeToggleLabel: document.getElementById('theme-toggle-label'),
    tabButtons: Array.prototype.slice.call(document.querySelectorAll('.tab-btn'))
  };

  function getSystemScheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function getEffectiveScheme() {
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta && (meta.content === 'dark' || meta.content === 'light')) {
      return meta.content;
    }
    return getSystemScheme();
  }

  function applyTheme(scheme, persist) {
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = scheme;
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, scheme);
      } catch (_) {
        // Ignore storage errors.
      }
    }
    syncThemeButton(scheme);
  }

  function syncThemeButton(scheme) {
    var isDark = scheme === 'dark';
    elements.themeToggle.setAttribute('aria-pressed', String(isDark));
    elements.themeToggleLabel.textContent = isDark ? 'Light' : 'Dark';
  }

  function initThemeControls() {
    syncThemeButton(getEffectiveScheme());

    elements.themeToggle.addEventListener('click', function () {
      var next = getEffectiveScheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
    });

    window.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === 'light' || event.newValue === 'dark') {
        applyTheme(event.newValue, false);
      } else if (event.newValue === null) {
        var meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.content = 'light dark';
        syncThemeButton(getSystemScheme());
      }
    });

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', function () {
        var saved = null;
        try {
          saved = localStorage.getItem(STORAGE_KEY);
        } catch (_) {
          saved = null;
        }
        if (saved !== 'light' && saved !== 'dark') {
          syncThemeButton(getSystemScheme());
        }
      });
    }
  }

  function isSafeGitHubUrl(rawUrl) {
    try {
      var parsed = new URL(rawUrl);
      return parsed.protocol === 'https:' && parsed.hostname === 'github.com';
    } catch (_) {
      return false;
    }
  }

  function createStatusIcon(status) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'status-icon status-icon--' + status);

    var path = document.createElementNS(SVG_NS, 'path');
    if (status === 'merged') {
      path.setAttribute(
        'd',
        'M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z'
      );
    } else if (status === 'open') {
      path.setAttribute(
        'd',
        'M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z'
      );
    } else {
      path.setAttribute(
        'd',
        'M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z'
      );
    }

    svg.appendChild(path);
    return svg;
  }

  function formatStatusLabel(status) {
    if (status === 'merged') return 'Merged';
    if (status === 'open') return 'Open PR';
    return 'Assigned';
  }

  function renderStats(items) {
    var merged = 0;
    var open = 0;
    var issues = 0;
    var orgSet = {};

    items.forEach(function (item) {
      if (item.status === 'merged') merged += 1;
      else if (item.status === 'open') open += 1;
      else if (item.status === 'issue') issues += 1;
      orgSet[item.org] = true;
    });

    elements.statMerged.textContent = String(merged);
    elements.statOpen.textContent = String(open);
    elements.statIssues.textContent = String(issues);
    elements.statOrgs.textContent = String(Object.keys(orgSet).length);
  }

  function populateSelectOptions(items) {
    var orgCounts = {};
    var langCounts = {};

    items.forEach(function (item) {
      orgCounts[item.org] = (orgCounts[item.org] || 0) + 1;
      langCounts[item.language] = (langCounts[item.language] || 0) + 1;
    });

    Object.keys(orgCounts)
      .sort()
      .forEach(function (org) {
        var opt = document.createElement('option');
        opt.value = org;
        opt.textContent = org + ' (' + orgCounts[org] + ')';
        elements.orgFilter.appendChild(opt);
      });

    Object.keys(langCounts)
      .sort()
      .forEach(function (lang) {
        var opt = document.createElement('option');
        opt.value = lang;
        opt.textContent = lang + ' (' + langCounts[lang] + ')';
        elements.langFilter.appendChild(opt);
      });
  }

  function matchesFilters(item) {
    if (state.status !== 'all' && item.status !== state.status) return false;
    if (state.org !== 'all' && item.org !== state.org) return false;
    if (state.language !== 'all' && item.language !== state.language) return false;

    if (state.query) {
      var haystack = [
        item.org,
        item.repo,
        String(item.number),
        item.title,
        item.summary,
        item.language,
        item.category
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.indexOf(state.query) === -1) return false;
    }

    return true;
  }

  function createItemNode(item) {
    var article = document.createElement('article');
    article.className = 'pr-item';

    var top = document.createElement('div');
    top.className = 'pr-top';

    var heading = document.createElement('div');
    heading.className = 'pr-heading';
    heading.appendChild(createStatusIcon(item.status));

    var link = document.createElement('a');
    link.className = 'pr-link';
    if (isSafeGitHubUrl(item.url)) {
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    } else {
      link.href = '#';
    }

    var ref = document.createElement('span');
    ref.className = 'pr-ref';
    ref.textContent = item.repo + '#' + item.number;

    var title = document.createElement('span');
    title.className = 'pr-title';
    title.textContent = item.title;

    link.appendChild(ref);
    link.appendChild(title);
    heading.appendChild(link);

    var badge = document.createElement('span');
    badge.className = 'status-badge status-badge--' + item.status;
    badge.textContent = formatStatusLabel(item.status);

    top.appendChild(heading);
    top.appendChild(badge);
    article.appendChild(top);

    if (item.summary) {
      var summary = document.createElement('p');
      summary.className = 'pr-summary';
      summary.textContent = item.summary;
      article.appendChild(summary);
    }

    var meta = document.createElement('div');
    meta.className = 'pr-meta';

    [item.language, item.category].forEach(function (label) {
      if (!label) return;
      var tag = document.createElement('span');
      tag.className = 'meta-tag';
      tag.textContent = label;
      meta.appendChild(tag);
    });

    article.appendChild(meta);
    return article;
  }

  function renderList() {
    var filtered = state.items.filter(matchesFilters);
    var hasActiveFilter =
      state.status !== 'all' ||
      state.org !== 'all' ||
      state.language !== 'all' ||
      state.query !== '';

    elements.resetFilters.hidden = !hasActiveFilter;
    elements.resultsCount.textContent =
      'Showing ' + filtered.length + ' of ' + state.items.length + ' contributions';

    while (elements.root.firstChild) {
      elements.root.removeChild(elements.root.firstChild);
    }

    if (filtered.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No contributions match the current filters.';
      elements.root.appendChild(empty);
      return;
    }

    var groups = {};
    var orgOrder = [];
    filtered.forEach(function (item) {
      if (!groups[item.org]) {
        groups[item.org] = [];
        orgOrder.push(item.org);
      }
      groups[item.org].push(item);
    });

    orgOrder.forEach(function (orgName) {
      var groupItems = groups[orgName];
      var section = document.createElement('section');
      section.className = 'org-group';

      var header = document.createElement('div');
      header.className = 'org-header';

      var h2 = document.createElement('h2');
      h2.className = 'org-title';
      h2.textContent = orgName;

      var count = document.createElement('span');
      count.className = 'org-count';
      count.textContent = groupItems.length + (groupItems.length === 1 ? ' item' : ' items');

      header.appendChild(h2);
      header.appendChild(count);
      section.appendChild(header);

      var list = document.createElement('div');
      list.className = 'pr-list';
      groupItems.forEach(function (item) {
        list.appendChild(createItemNode(item));
      });

      section.appendChild(list);
      elements.root.appendChild(section);
    });
  }

  function bindFilters() {
    elements.tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.status = btn.getAttribute('data-status') || 'all';
        elements.tabButtons.forEach(function (other) {
          var active = other === btn;
          other.classList.toggle('active', active);
          other.setAttribute('aria-selected', String(active));
        });
        renderList();
      });
    });

    elements.orgFilter.addEventListener('change', function () {
      state.org = elements.orgFilter.value;
      renderList();
    });

    elements.langFilter.addEventListener('change', function () {
      state.language = elements.langFilter.value;
      renderList();
    });

    elements.searchInput.addEventListener('input', function () {
      state.query = elements.searchInput.value.trim().toLowerCase();
      renderList();
    });

    elements.resetFilters.addEventListener('click', function () {
      state.status = 'all';
      state.org = 'all';
      state.language = 'all';
      state.query = '';

      elements.orgFilter.value = 'all';
      elements.langFilter.value = 'all';
      elements.searchInput.value = '';
      elements.tabButtons.forEach(function (btn) {
        var isAll = btn.getAttribute('data-status') === 'all';
        btn.classList.toggle('active', isAll);
        btn.setAttribute('aria-selected', String(isAll));
      });
      renderList();
    });
  }

  function loadData() {
    fetch('data/contributions.json')
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      })
      .then(function (payload) {
        state.items = Array.isArray(payload.contributions) ? payload.contributions : [];
        renderStats(state.items);
        populateSelectOptions(state.items);
        renderList();
      })
      .catch(function (err) {
        elements.resultsCount.textContent = 'Failed to load contributions (' + err.message + ').';
      });
  }

  initThemeControls();
  bindFilters();
  loadData();
})();
