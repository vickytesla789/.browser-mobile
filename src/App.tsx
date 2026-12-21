import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkPlus,
  ExternalLink,
  EyeOff,
  Home,
  Lock,
  MoreVertical,
  Pin,
  Plus,
  RotateCw,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  X
} from 'lucide-react';
import { DotBrandIcon } from './components/DotBrandIcon';
import {
  BarPosition,
  DeviceLayoutMode,
  MobileAppState,
  MobileTab,
  SearchEngineId
} from './types';

const STORAGE_KEY = 'dot_browser_mobile_app_v1';

const SEARCH_URLS: Record<SearchEngineId, string> = {
  duckduckgo: 'https://duckduckgo.com/?q=',
  google: 'https://www.google.com/search?q=',
  brave: 'https://search.brave.com/search?q=',
  bing: 'https://www.bing.com/search?q='
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createStartTab(isPrivate = false): MobileTab {
  return {
    id: makeId('tab'),
    title: isPrivate ? 'Private Tab' : 'Start Page',
    url: 'safari://start',
    history: ['safari://start'],
    historyIndex: 0,
    isStartPage: true,
    isPinned: false,
    isPrivate,
    updatedAt: Date.now()
  };
}

function createDefaultState(): MobileAppState {
  const firstTab = createStartTab(false);
  return {
    tabs: [firstTab],
    activeTabId: firstTab.id,
    bookmarks: [
      { id: 'bm-yt', title: 'YouTube', url: 'https://m.youtube.com', createdAt: Date.now() },
      { id: 'bm-ddg', title: 'DuckDuckGo', url: 'https://duckduckgo.com', createdAt: Date.now() },
      { id: 'bm-wiki', title: 'Wikipedia', url: 'https://en.m.wikipedia.org', createdAt: Date.now() },
      { id: 'bm-gh', title: 'GitHub', url: 'https://github.com', createdAt: Date.now() }
    ],
    history: [],
    settings: {
      barPosition: 'bottom',
      defaultBarPosition: 'bottom',
      deviceLayout: 'auto',
      theme: 'dark',
      searchEngine: 'duckduckgo',
      httpsOnly: true,
      adGhostEnabled: true
    }
  };
}

function loadInitialState(): MobileAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as MobileAppState;
    if (!parsed.tabs || parsed.tabs.length === 0) return createDefaultState();
    return {
      ...createDefaultState(),
      ...parsed,
      settings: {
        ...createDefaultState().settings,
        ...parsed.settings,
        barPosition: parsed.settings?.defaultBarPosition ?? parsed.settings?.barPosition ?? 'bottom'
      }
    };
  } catch {
    return createDefaultState();
  }
}

function resolveInputUrl(raw: string, engine: SearchEngineId, httpsOnly: boolean): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'safari://start') return 'safari://start';
  if (/^https?:\/\//i.test(trimmed)) {
    return httpsOnly && trimmed.startsWith('http://')
      ? 'https://' + trimmed.slice('http://'.length)
      : trimmed;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed) && !trimmed.includes(' ')) {
    return `${httpsOnly ? 'https' : 'http'}://${trimmed}`;
  }
  return SEARCH_URLS[engine] + encodeURIComponent(trimmed);
}

function hostLabel(url: string): string {
  if (url === 'safari://start') return 'Search or enter website';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export const App: React.FC = () => {
  const [state, setState] = useState<MobileAppState>(loadInitialState);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 390
  );
  const [urlInput, setUrlInput] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [tabsOpen, setTabsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'layout' | 'privacy' | 'bookmarks' | 'about'>('layout');
  const [newBookmarkTitle, setNewBookmarkTitle] = useState('');
  const [newBookmarkUrl, setNewBookmarkUrl] = useState('');
  const [defaultSavedToast, setDefaultSavedToast] = useState(false);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const activeTab = useMemo(
    () => state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0],
    [state.tabs, state.activeTabId]
  );

  useEffect(() => {
    if (!activeTab) return;
    setUrlInput(activeTab.isStartPage ? '' : activeTab.url);
  }, [activeTab?.id, activeTab?.url, activeTab?.isStartPage]);

  const isTablet =
    state.settings.deviceLayout === 'tablet' ||
    (state.settings.deviceLayout === 'auto' && viewportWidth >= 768);

  const navigateActiveTab = (rawInput: string) => {
    if (!activeTab) return;
    const resolved = resolveInputUrl(
      rawInput,
      state.settings.searchEngine,
      state.settings.httpsOnly
    );
    const isStart = resolved === 'safari://start';

    if (isStart && activeTab.isPinned) {
      const homeTab = createStartTab(activeTab.isPrivate);
      setState((prev) => ({
        ...prev,
        tabs: [...prev.tabs, homeTab],
        activeTabId: homeTab.id
      }));
      return;
    }

    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => {
        if (t.id !== activeTab.id) return t;
        const nextHistory = [...t.history.slice(0, t.historyIndex + 1), resolved];
        return {
          ...t,
          url: resolved,
          title: isStart ? (t.isPrivate ? 'Private Tab' : 'Start Page') : hostLabel(resolved),
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
          isStartPage: isStart,
          updatedAt: Date.now()
        };
      }),
      history:
        !isStart && !activeTab.isPrivate
          ? [
              { id: makeId('hist'), title: hostLabel(resolved), url: resolved, visitedAt: Date.now() },
              ...prev.history
            ].slice(0, 150)
          : prev.history
    }));
  };

  const goBack = () => {
    if (!activeTab || activeTab.historyIndex <= 0) return;
    const nextIdx = activeTab.historyIndex - 1;
    const target = activeTab.history[nextIdx];
    const isStart = target === 'safari://start';
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              historyIndex: nextIdx,
              url: target,
              title: isStart ? 'Start Page' : hostLabel(target),
              isStartPage: isStart
            }
          : t
      )
    }));
  };

  const goForward = () => {
    if (!activeTab || activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIndex + 1;
    const target = activeTab.history[nextIdx];
    const isStart = target === 'safari://start';
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              historyIndex: nextIdx,
              url: target,
              title: isStart ? 'Start Page' : hostLabel(target),
              isStartPage: isStart
            }
          : t
      )
    }));
  };

  const addTab = (isPrivate = false, initialUrl?: string) => {
    const tab = createStartTab(isPrivate);
    if (initialUrl) {
      const resolved = resolveInputUrl(
        initialUrl,
        state.settings.searchEngine,
        state.settings.httpsOnly
      );
      tab.url = resolved;
      tab.title = hostLabel(resolved);
      tab.history = [resolved];
      tab.isStartPage = false;
    }
    setState((prev) => ({
      ...prev,
      tabs: [...prev.tabs, tab],
      activeTabId: tab.id
    }));
    setTabsOpen(false);
  };

  const closeTab = (tabId: string) => {
    setState((prev) => {
      const remaining = prev.tabs.filter((t) => t.id !== tabId);
      if (remaining.length === 0) {
        const fresh = createStartTab(false);
        return { ...prev, tabs: [fresh], activeTabId: fresh.id };
      }
      return {
        ...prev,
        tabs: remaining,
        activeTabId:
          prev.activeTabId === tabId ? remaining[remaining.length - 1].id : prev.activeTabId
      };
    });
  };

  const togglePinTab = (tabId: string) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => (t.id === tabId ? { ...t, isPinned: !t.isPinned } : t))
    }));
  };

  const setBarPosition = (pos: BarPosition, makeDefault = false) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        barPosition: pos,
        defaultBarPosition: makeDefault ? pos : prev.settings.defaultBarPosition
      }
    }));
    if (makeDefault) {
      setDefaultSavedToast(true);
      setTimeout(() => setDefaultSavedToast(false), 2000);
    }
  };

  const updateSettings = (patch: Partial<MobileAppState['settings']>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch }
    }));
  };

  const isBookmarked = Boolean(
    activeTab && !activeTab.isStartPage && state.bookmarks.some((b) => b.url === activeTab.url)
  );

  const toggleBookmarkCurrent = () => {
    if (!activeTab || activeTab.isStartPage) return;
    setState((prev) => {
      const exists = prev.bookmarks.some((b) => b.url === activeTab.url);
      if (exists) {
        return { ...prev, bookmarks: prev.bookmarks.filter((b) => b.url !== activeTab.url) };
      }
      return {
        ...prev,
        bookmarks: [
          {
            id: makeId('bm'),
            title: activeTab.title || hostLabel(activeTab.url),
            url: activeTab.url,
            createdAt: Date.now()
          },
          ...prev.bookmarks
        ]
      };
    });
  };

  const canGoBack = Boolean(activeTab && activeTab.historyIndex > 0);
  const canGoForward = Boolean(
    activeTab && activeTab.historyIndex < activeTab.history.length - 1
  );

  const chromeBar = (
    <div className={`mob-chrome ${state.settings.barPosition}`}>
      <div className="mob-search-row">
        <form
          className="mob-url-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (urlInput.trim()) navigateActiveTab(urlInput);
          }}
        >
          {activeTab?.isPrivate ? (
            <EyeOff size={16} style={{ color: 'var(--private-purple)', flexShrink: 0 }} />
          ) : activeTab?.isStartPage ? (
            <Search size={16} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
          ) : (
            <Lock size={15} style={{ color: 'var(--shield-green)', flexShrink: 0 }} />
          )}
          <input
            type="text"
            className="mob-url-input"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Search or enter website..."
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
          />
          {urlInput && (
            <button
              type="button"
              className="mob-icon-btn"
              style={{ minWidth: 28, height: 28 }}
              onClick={() => setUrlInput('')}
              aria-label="Clear URL"
            >
              <X size={14} />
            </button>
          )}
        </form>
        {!activeTab?.isStartPage && (
          <button
            type="button"
            className="mob-icon-btn"
            onClick={() => setReloadNonce((n) => n + 1)}
            aria-label="Reload page"
          >
            <RotateCw size={18} />
          </button>
        )}
      </div>

      <div className="mob-nav-row">
        <button
          type="button"
          className="mob-icon-btn"
          disabled={!canGoBack}
          onClick={goBack}
          aria-label="Back"
        >
          <ArrowLeft size={20} />
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          disabled={!canGoForward}
          onClick={goForward}
          aria-label="Forward"
        >
          <ArrowRight size={20} />
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          onClick={() => navigateActiveTab('safari://start')}
          aria-label="Home"
        >
          <Home size={20} />
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          disabled={!activeTab || activeTab.isStartPage}
          onClick={toggleBookmarkCurrent}
          aria-label="Bookmark"
        >
          {isBookmarked ? (
            <Bookmark size={19} style={{ color: 'var(--accent)' }} />
          ) : (
            <BookmarkPlus size={19} />
          )}
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          onClick={() => setTabsOpen(true)}
          aria-label="Tabs"
        >
          <span className="mob-tab-count-btn">{state.tabs.length}</span>
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          onClick={() => setSettingsOpen(true)}
          aria-label="Menu and Settings"
        >
          <MoreVertical size={20} />
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`mob-shell ${isTablet ? 'is-tablet' : 'is-phone'}`}
      data-theme={state.settings.theme}
    >
      {isTablet && (
        <div className="tablet-tab-strip">
          {state.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tablet-tab-chip ${tab.id === activeTab?.id ? 'active' : ''}`}
              onClick={() => setState((prev) => ({ ...prev, activeTabId: tab.id }))}
            >
              {tab.isPinned && <Pin size={12} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
              {tab.isPrivate && (
                <EyeOff size={12} style={{ color: 'var(--private-purple)', flexShrink: 0 }} />
              )}
              <span className="tablet-tab-chip-title">{tab.title}</span>
              <span
                role="button"
                aria-label="Close tab"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
              >
                <X size={13} />
              </span>
            </button>
          ))}
          <button
            type="button"
            className="mob-icon-btn"
            style={{ minWidth: 34, height: 34 }}
            onClick={() => addTab(false)}
            aria-label="New Tab"
          >
            <Plus size={17} />
          </button>
        </div>
      )}

      {state.settings.barPosition === 'top' && chromeBar}

      <main className="mob-viewport">
        {activeTab?.isStartPage ? (
          <div className="mob-start-scroll">
            <div className="mob-hero">
              <div className="mob-hero-brand">
                <DotBrandIcon size={40} />
                <div>
                  <div className="mob-hero-title">.BROWSER Mobile</div>
                  <div className="mob-hero-sub">
                    {isTablet ? 'Tablet Layout' : 'Phone Layout'} •{' '}
                    {state.settings.barPosition === 'bottom' ? 'Bottom Bar' : 'Top Bar'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={`mob-pill ${activeTab.isPrivate ? 'private-active' : ''}`}
                onClick={() => addTab(!activeTab.isPrivate)}
              >
                <EyeOff size={15} />
                {activeTab.isPrivate ? 'Private On' : 'Private'}
              </button>
            </div>

            <div className="mob-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldCheck size={22} style={{ color: 'var(--shield-green)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>Privacy Shield Active</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    HTTPS-Only {state.settings.httpsOnly ? 'ON' : 'OFF'} • Ad-Ghosting{' '}
                    {state.settings.adGhostEnabled ? 'ON' : 'OFF'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="mob-pill"
                onClick={() => {
                  setSettingsTab('layout');
                  setSettingsOpen(true);
                }}
              >
                <Settings size={14} />
                Layout
              </button>
            </div>

            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
                QUICK SHORTCUTS
              </div>
              <div className="mob-shortcuts-grid">
                {state.bookmarks.map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    className="mob-shortcut-tile"
                    onClick={() => navigateActiveTab(bm.url)}
                  >
                    <div className="mob-shortcut-badge">
                      {bm.title.slice(0, 1).toUpperCase()}
                    </div>
                    <span className="mob-shortcut-label">{bm.title}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="mob-shortcut-tile"
                  onClick={() => {
                    setSettingsTab('bookmarks');
                    setSettingsOpen(true);
                  }}
                >
                  <div className="mob-shortcut-badge">
                    <Plus size={18} />
                  </div>
                  <span className="mob-shortcut-label">Add</span>
                </button>
              </div>
            </div>

            {state.history.length > 0 && (
              <div className="mob-card">
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
                  RECENTLY VISITED
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {state.history.slice(0, 4).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 6px',
                        borderRadius: 10,
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-primary)',
                        fontSize: 13,
                        cursor: 'pointer'
                      }}
                      onClick={() => navigateActiveTab(h.url)}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {h.title}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginLeft: 8 }}>
                        Open
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="mob-web-banner">
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeTab?.url}
              </span>
              <button
                type="button"
                className="mob-pill primary"
                style={{ height: 28, padding: '0 10px', fontSize: 11.5, flexShrink: 0 }}
                onClick={() => activeTab && window.open(activeTab.url, '_blank', 'noopener,noreferrer')}
              >
                <ExternalLink size={12} />
                External
              </button>
            </div>
            <iframe
              key={`${activeTab?.id}-${activeTab?.url}-${reloadNonce}`}
              src={activeTab?.url}
              title={activeTab?.title ?? 'Web Page'}
              className="mob-iframe"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            />
          </div>
        )}
      </main>

      {state.settings.barPosition === 'bottom' && chromeBar}

      {/* Tab Switcher Sheet */}
      {tabsOpen && (
        <div className="mob-overlay" onClick={() => setTabsOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Tabs ({state.tabs.length})</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="mob-pill" onClick={() => addTab(true)}>
                  <EyeOff size={14} /> Private
                </button>
                <button type="button" className="mob-pill primary" onClick={() => addTab(false)}>
                  <Plus size={14} /> New Tab
                </button>
                <button type="button" className="mob-icon-btn" onClick={() => setTabsOpen(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="mob-sheet-body">
              <div className="mob-tabs-grid">
                {state.tabs.map((tab) => (
                  <div
                    key={tab.id}
                    className={`mob-tab-card ${tab.id === activeTab?.id ? 'active' : ''} ${
                      tab.isPrivate ? 'private' : ''
                    }`}
                    onClick={() => {
                      setState((prev) => ({ ...prev, activeTabId: tab.id }));
                      setTabsOpen(false);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {tab.title}
                      </span>
                      <button
                        type="button"
                        className="mob-icon-btn"
                        style={{ minWidth: 28, height: 28 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          closeTab(tab.id);
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tab.isStartPage ? 'Start Page' : hostLabel(tab.url)}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="mob-pill"
                        style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePinTab(tab.id);
                        }}
                      >
                        <Pin size={11} /> {tab.isPinned ? 'Pinned' : 'Pin'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings & Bookmarks Sheet */}
      {settingsOpen && (
        <div className="mob-overlay" onClick={() => setSettingsOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>.BROWSER Mobile Settings</span>
              <button type="button" className="mob-icon-btn" onClick={() => setSettingsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, padding: '10px 16px 0', overflowX: 'auto' }}>
              {(
                [
                  ['layout', 'Layout'],
                  ['privacy', 'Privacy'],
                  ['bookmarks', 'Shortcuts'],
                  ['about', 'About']
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`mob-pill ${settingsTab === id ? 'primary' : ''}`}
                  onClick={() => setSettingsTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mob-sheet-body">
              {settingsTab === 'layout' && (
                <>
                  <div className="mob-card">
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>
                      Search Bar Position
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10 }}>
                      Switch between one-handed Bottom bar or classic Top bar, and save your default view.
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div className="mob-segmented">
                        <button
                          type="button"
                          className={`mob-seg-btn ${state.settings.barPosition === 'bottom' ? 'active' : ''}`}
                          onClick={() => setBarPosition('bottom', false)}
                        >
                          Bottom
                        </button>
                        <button
                          type="button"
                          className={`mob-seg-btn ${state.settings.barPosition === 'top' ? 'active' : ''}`}
                          onClick={() => setBarPosition('top', false)}
                        >
                          Top
                        </button>
                      </div>
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => setBarPosition(state.settings.barPosition, true)}
                      >
                        {state.settings.defaultBarPosition === state.settings.barPosition
                          ? 'Default View ✓'
                          : 'Set as Default View'}
                      </button>
                    </div>
                    {defaultSavedToast && (
                      <div style={{ fontSize: 12, color: 'var(--shield-green)', marginTop: 8, fontWeight: 600 }}>
                        Saved {state.settings.defaultBarPosition} bar as default view.
                      </div>
                    )}
                  </div>

                  <div className="mob-card">
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
                      Screen Layout Mode
                    </div>
                    <div className="mob-segmented">
                      {(
                        [
                          ['auto', 'Auto'],
                          ['phone', 'Phone'],
                          ['tablet', 'Tablet']
                        ] as Array<[DeviceLayoutMode, string]>
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          className={`mob-seg-btn ${state.settings.deviceLayout === mode ? 'active' : ''}`}
                          onClick={() => updateSettings({ deviceLayout: mode })}
                        >
                          {mode === 'phone' ? (
                            <Smartphone size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                          ) : mode === 'tablet' ? (
                            <Tablet size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                          ) : null}
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mob-card">
                    <div className="mob-setting-row">
                      <span>Theme</span>
                      <div className="mob-segmented">
                        <button
                          type="button"
                          className={`mob-seg-btn ${state.settings.theme === 'dark' ? 'active' : ''}`}
                          onClick={() => updateSettings({ theme: 'dark' })}
                        >
                          Dark
                        </button>
                        <button
                          type="button"
                          className={`mob-seg-btn ${state.settings.theme === 'light' ? 'active' : ''}`}
                          onClick={() => updateSettings({ theme: 'light' })}
                        >
                          Light
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {settingsTab === 'privacy' && (
                <div className="mob-card">
                  <div className="mob-setting-row">
                    <span>Search Engine</span>
                    <select
                      value={state.settings.searchEngine}
                      onChange={(e) =>
                        updateSettings({ searchEngine: e.target.value as SearchEngineId })
                      }
                      style={{
                        background: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 10,
                        padding: '6px 10px'
                      }}
                    >
                      <option value="duckduckgo">DuckDuckGo</option>
                      <option value="google">Google</option>
                      <option value="brave">Brave Search</option>
                      <option value="bing">Bing</option>
                    </select>
                  </div>
                  <label className="mob-setting-row">
                    <span>HTTPS-Only Mode</span>
                    <input
                      type="checkbox"
                      checked={state.settings.httpsOnly}
                      onChange={(e) => updateSettings({ httpsOnly: e.target.checked })}
                    />
                  </label>
                  <label className="mob-setting-row">
                    <span>Ad-Ghosting Shield</span>
                    <input
                      type="checkbox"
                      checked={state.settings.adGhostEnabled}
                      onChange={(e) => updateSettings({ adGhostEnabled: e.target.checked })}
                    />
                  </label>
                  <div className="mob-setting-row">
                    <span>Browsing History ({state.history.length})</span>
                    <button
                      type="button"
                      className="mob-pill"
                      onClick={() => setState((prev) => ({ ...prev, history: [] }))}
                    >
                      <Trash2 size={13} /> Clear
                    </button>
                  </div>
                </div>
              )}

              {settingsTab === 'bookmarks' && (
                <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>Add Shortcut</div>
                  <input
                    type="text"
                    placeholder="Title (e.g. News)"
                    value={newBookmarkTitle}
                    onChange={(e) => setNewBookmarkTitle(e.target.value)}
                    className="mob-url-form"
                    style={{ width: '100%', color: 'var(--text-primary)' }}
                  />
                  <input
                    type="text"
                    placeholder="URL (e.g. https://bbc.com)"
                    value={newBookmarkUrl}
                    onChange={(e) => setNewBookmarkUrl(e.target.value)}
                    className="mob-url-form"
                    style={{ width: '100%', color: 'var(--text-primary)' }}
                  />
                  <button
                    type="button"
                    className="mob-pill primary"
                    onClick={() => {
                      if (!newBookmarkUrl.trim()) return;
                      const url = resolveInputUrl(
                        newBookmarkUrl,
                        state.settings.searchEngine,
                        state.settings.httpsOnly
                      );
                      setState((prev) => ({
                        ...prev,
                        bookmarks: [
                          ...prev.bookmarks,
                          {
                            id: makeId('bm'),
                            title: newBookmarkTitle.trim() || hostLabel(url),
                            url,
                            createdAt: Date.now()
                          }
                        ]
                      }));
                      setNewBookmarkTitle('');
                      setNewBookmarkUrl('');
                    }}
                  >
                    Save Shortcut
                  </button>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                    {state.bookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}
                      >
                        <span style={{ fontSize: 13 }}>{bm.title}</span>
                        <button
                          type="button"
                          className="mob-icon-btn"
                          style={{ minWidth: 32, height: 32 }}
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              bookmarks: prev.bookmarks.filter((x) => x.id !== bm.id)
                            }))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {settingsTab === 'about' && (
                <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <DotBrandIcon size={36} />
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>.BROWSER Mobile</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        Version 1.0.0 • Phone &amp; Tablet Edition
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Built with React 19, TypeScript, Vite, and Capacitor Android WebView.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
