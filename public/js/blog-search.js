(function () {
  var mounts = Array.prototype.slice.call(document.querySelectorAll('[data-blog-search]'));

  if (!mounts.length) return;

  var browseSection = document.querySelector('[data-blog-browse]');
  var pageHeading = document.querySelector('[data-blog-heading]');
  var pageDescription = document.querySelector('[data-blog-description]');
  var defaultHeading = pageHeading ? pageHeading.textContent.trim() : '';
  var defaultDescription = pageDescription ? pageDescription.textContent.trim() : '';

  var assetsState = 'idle'; // 'idle' | 'loading' | 'loaded'
  var pendingCallbacks = [];

  function setPageSearchMode(active) {
    if (!browseSection) return;

    browseSection.hidden = active;

    if (pageHeading) {
      pageHeading.textContent = active ? '搜尋文章' : defaultHeading;
    }

    if (pageDescription) {
      pageDescription.textContent = active ? '輸入關鍵字，直接找站內文章。' : defaultDescription;
    }
  }

  function bindPageSearch(mount, attempt) {
    if (mount.dataset.blogSearchPage !== 'true') return;

    var input = mount.querySelector('.pagefind-ui__search-input');
    if (!input) {
      if (attempt < 8) {
        window.setTimeout(function () {
          bindPageSearch(mount, attempt + 1);
        }, 100);
      }
      return;
    }

    if (input.dataset.blogSearchBound === 'true') return;
    input.dataset.blogSearchBound = 'true';

    function sync() {
      setPageSearchMode(input.value.trim().length > 0);
    }

    input.addEventListener('input', sync);
    input.addEventListener('search', sync);

    mount.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('.pagefind-ui__search-clear')) {
        window.setTimeout(sync, 0);
      }
    });

    sync();
  }

  function showFallback(mount) {
    var targets = mount ? [mount] : mounts;
    targets.forEach(function (target) {
      var fallback = target.parentElement
        ? target.parentElement.querySelector('[data-blog-search-fallback]')
        : null;
      if (fallback) fallback.classList.remove('hidden');
    });
  }

  function initMount(mount) {
    if (!mount || !mount.id) return false;
    if (mount.dataset.pagefindInit === 'true') return true;
    if (typeof window.PagefindUI !== 'function') return false;

    try {
      new window.PagefindUI({
        element: '#' + mount.id,
        showImages: false,
        showSubResults: false,
        pageSize: 8,
        excerptLength: 40,
        resetStyles: false,
        translations: {
          placeholder: mount.dataset.placeholder || '搜尋文章，例如：AI、SEO、職涯、商業模式',
          clear_search: '清除',
          load_more: '載入更多結果',
          search_label: '搜尋文章',
          filters_label: '篩選',
          zero_results: '找不到相關文章，換個關鍵字試試',
          many_results: '找到 [COUNT] 篇相關文章',
          one_result: '找到 [COUNT] 篇相關文章',
          alt_search: '找不到完全相符的結果，以下是相近的結果',
          search_suggestion: '找不到相關文章，可以試試其他關鍵字：',
          searching: '搜尋中…',
        },
      });
    } catch {
      return false;
    }

    mount.dataset.pagefindInit = 'true';

    window.setTimeout(function () {
      bindPageSearch(mount, 0);
    }, 0);

    return true;
  }

  function flushPending(ok) {
    var callbacks = pendingCallbacks.slice();
    pendingCallbacks = [];
    callbacks.forEach(function (cb) {
      cb(ok);
    });
  }

  function ensurePagefindAssets(callback) {
    if (typeof window.PagefindUI === 'function') {
      assetsState = 'loaded';
      callback(true);
      return;
    }

    pendingCallbacks.push(callback);

    if (assetsState === 'loading') return;
    assetsState = 'loading';

    if (!document.querySelector('link[href="/pagefind/pagefind-ui.css"]')) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = '/pagefind/pagefind-ui.css';
      css.onerror = function () {
        css.remove();
      };
      document.head.appendChild(css);
    }

    var js = document.createElement('script');
    js.src = '/pagefind/pagefind-ui.js';
    js.onload = function () {
      if (typeof window.PagefindUI === 'function') {
        assetsState = 'loaded';
        flushPending(true);
      } else {
        assetsState = 'idle';
        js.remove();
        flushPending(false);
      }
    };
    js.onerror = function () {
      assetsState = 'idle';
      js.remove();
      flushPending(false);
    };
    document.head.appendChild(js);
  }

  function loadMount(mount, onReady) {
    if (!mount) return;
    ensurePagefindAssets(function (ok) {
      if (!ok) {
        showFallback(mount);
        return;
      }
      if (!initMount(mount)) {
        showFallback(mount);
        return;
      }
      if (typeof onReady === 'function') {
        onReady(mount);
      }
    });
  }

  window.__loadBlogSearch = loadMount;

  // 1. /blog/ 搜尋頁維持既有行為：頁面載入時即初始化頁面搜尋框
  var pageMounts = mounts.filter(function (mount) {
    return mount.dataset.blogSearchPage === 'true';
  });
  pageMounts.forEach(function (mount) {
    loadMount(mount);
  });

  // 2. 若在腳本執行前 Header 搜尋面板已被開啟，立即補載初始化
  var headerPanel = document.getElementById('header-search-panel');
  if (headerPanel && !headerPanel.hidden) {
    var headerMount = headerPanel.querySelector('[data-blog-search]');
    loadMount(headerMount, function () {
      window.setTimeout(function () {
        if (!headerPanel.hidden) {
          var input = headerPanel.querySelector('input');
          if (input) input.focus();
        }
      }, 60);
    });
  }
})();
