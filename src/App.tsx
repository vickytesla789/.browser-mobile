import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkPlus,
  BookOpen,
  ChevronDown,
  ExternalLink,
  EyeOff,
  FolderInput,
  Globe,
  Home,
  Lock,
  Monitor,
  MoreHorizontal,
  Pin,
  Plus,
  RotateCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Trash2,
  User,
  X
} from 'lucide-react';
import { DotBrandIcon } from './components/DotBrandIcon';
import {
  BarPosition,
  DeviceLayoutMode,
  MobileAppState,
  MobileSiteSettings,
  MobileTab,
  SearchEngineId
} from './types';

const STORAGE_KEY = 'dot_browser_mobile_app_v3';

const SEARCH_URLS: Record<SearchEngineId, string> = {
  duckduckgo: 'https://duckduckgo.com/?q=',
  google: 'https://www.google.com/search?q=',
  brave: 'https://search.brave.com/search?q=',
  bing: 'https://www.bing.com/search?q='
};

const DEFAULT_SITE_SETTINGS: MobileSiteSettings = {
  reducePrivacyProtections: false,
  requestDesktopWebsite: false,
  camera: 'ask',
  microphone: 'ask',
  location: 'ask',
  popups: 'block'
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createStartTab(
  groupId = 'group-personal',
  containerId = 'container-main',
  isPrivate = false
): MobileTab {
  return {
    id: makeId('tab'),
    groupId,
    containerId,
    title: isPrivate ? 'Private Tab' : 'Start Page',
    url: 'safari://start',
    history: ['safari://start'],
    historyIndex: 0,
    isStartPage: true,
    isPinned: false,
    isPrivate,
    isMuted: false,
    isDesktopSite: false,
    hideDistractions: false,
    zoomPercent: 100,
    updatedAt: Date.now()
  };
}

function createDefaultState(): MobileAppState {
  const firstTab = createStartTab('group-personal', 'container-main', false);
  return {
    tabs: [firstTab],
    groups: [
      { id: 'group-personal', name: 'Personal', color: '#0a84ff', isPrivate: false },
      { id: 'group-work', name: 'Work', color: '#30d158', isPrivate: false }
    ],
    containers: [
      { id: 'container-main', name: 'Default', color: '#0a84ff' },
      { id: 'container-work', name: 'Work', color: '#30d158' },
      { id: 'container-shop', name: 'Shopping', color: '#ff9f0a' },
      { id: 'container-bank', name: 'Banking', color: '#ff453a' }
    ],
    profiles: [{ id: 'profile-personal', name: 'Personal', color: '#0a84ff' }],
    activeTabId: firstTab.id,
    activeGroupId: 'group-personal',
    activeContainerId: 'container-main',
    bookmarks: [
      { id: 'bm-yt', title: 'YouTube', url: 'https://m.youtube.com', isFavorite: true, createdAt: Date.now() },
      { id: 'bm-ddg', title: 'DuckDuckGo', url: 'https://duckduckgo.com', isFavorite: true, createdAt: Date.now() },
      { id: 'bm-wiki', title: 'Wikipedia', url: 'https://en.m.wikipedia.org', isFavorite: true, createdAt: Date.now() },
      { id: 'bm-gh', title: 'GitHub', url: 'https://github.com', isFavorite: true, createdAt: Date.now() }
    ],
    readingList: [],
    history: [],
    siteSettings: {},
    privacyStats: {
      trackersBlocked: 0,
      httpsUpgrades: 0,
      adsGhosted: 0
    },
    settings: {
      barPosition: 'bottom',
      defaultBarPosition: 'bottom',
      deviceLayout: 'auto',
      theme: 'dark',
      searchEngine: 'duckduckgo',
      performanceMode: 'balanced',
      httpsOnly: true,
      adGhostEnabled: true,
      youtubeAdBlockEnabled: true,
      trackerBlocking: true,
      playAllAnimations: true,
      ghostMode: false,
      spotlightEnabled: true,
      sessionRestore: true,
      hideToolbar: false,
      activeProfileId: 'profile-personal'
    }
  };
}

function loadInitialState(): MobileAppState {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<MobileAppState>;
    const mergedSettings = {
      ...defaults.settings,
      ...parsed.settings,
      barPosition: parsed.settings?.defaultBarPosition ?? parsed.settings?.barPosition ?? 'bottom',
      hideToolbar: false
    };
    const tabs =
      mergedSettings.sessionRestore && parsed.tabs && parsed.tabs.length > 0
        ? parsed.tabs
        : defaults.tabs;
    return {
      ...defaults,
      ...parsed,
      tabs,
      activeTabId: tabs.some((t) => t.id === parsed.activeTabId) ? parsed.activeTabId! : tabs[0].id,
      settings: mergedSettings
    };
  } catch {
    return defaults;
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
  if (url === 'safari://start') return 'Start Page';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function toggleMobileDesktopHost(rawUrl: string, toDesktop: boolean): string {
  try {
    const u = new URL(rawUrl);
    if (toDesktop) {
      if (u.hostname === 'm.youtube.com') u.hostname = 'www.youtube.com';
      else if (u.hostname.endsWith('.m.wikipedia.org')) {
        u.hostname = u.hostname.replace('.m.wikipedia.org', '.wikipedia.org');
      } else if (u.hostname.startsWith('m.')) {
        u.hostname = 'www.' + u.hostname.slice(2);
      }
    } else {
      if (u.hostname === 'www.youtube.com') u.hostname = 'm.youtube.com';
      else if (u.hostname.endsWith('.wikipedia.org') && !u.hostname.includes('.m.')) {
        u.hostname = u.hostname.replace('.wikipedia.org', '.m.wikipedia.org');
      }
    }
    return u.toString();
  } catch {
    return rawUrl;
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
  const [pageMenuOpen, setPageMenuOpen] = useState(false);
  const [websiteSettingsOpen, setWebsiteSettingsOpen] = useState(false);
  const [tabActionsTargetId, setTabActionsTargetId] = useState<string | null>(null);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'layout' | 'privacy' | 'library' | 'profiles' | 'about'>('layout');
  const [newBookmarkTitle, setNewBookmarkTitle] = useState('');
  const [newBookmarkUrl, setNewBookmarkUrl] = useState('');
  const [newContainerName, setNewContainerName] = useState('');
  const [newProfileName, setNewProfileName] = useState('');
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

  const containerTabs = useMemo(
    () =>
      state.tabs.filter(
        (t) =>
          t.groupId === state.activeGroupId &&
          t.containerId === state.activeContainerId
      ),
    [state.tabs, state.activeGroupId, state.activeContainerId]
  );

  const activeTab = useMemo(
    () =>
      containerTabs.find((t) => t.id === state.activeTabId) ??
      containerTabs[0] ??
      state.tabs.find((t) => t.id === state.activeTabId) ??
      state.tabs[0],
    [containerTabs, state.tabs, state.activeTabId]
  );

  const activeHost = activeTab && !activeTab.isStartPage ? hostLabel(activeTab.url) : '';
  const activeSiteSettings: MobileSiteSettings = activeHost
    ? state.siteSettings[activeHost] ?? DEFAULT_SITE_SETTINGS
    : DEFAULT_SITE_SETTINGS;

  const activeContainer = useMemo(
    () => state.containers.find((c) => c.id === state.activeContainerId) ?? state.containers[0],
    [state.containers, state.activeContainerId]
  );

  const activeProfile = useMemo(
    () => state.profiles.find((p) => p.id === state.settings.activeProfileId) ?? state.profiles[0],
    [state.profiles, state.settings.activeProfileId]
  );

  useEffect(() => {
    if (!activeTab) return;
    setUrlInput(activeTab.isStartPage ? '' : activeTab.url);
  }, [activeTab?.id, activeTab?.url, activeTab?.isStartPage]);

  const isTablet =
    state.settings.deviceLayout === 'tablet' ||
    (state.settings.deviceLayout === 'auto' && viewportWidth >= 768);

  const favorites = useMemo(
    () => state.bookmarks.filter((b) => b.isFavorite !== false),
    [state.bookmarks]
  );

  const navigateActiveTab = (rawInput: string) => {
    if (!activeTab) return;
    const trimmed = rawInput.trim();
    const upgradedHttps =
      state.settings.httpsOnly && /^http:\/\//i.test(trimmed) ? 1 : 0;
    const resolved = resolveInputUrl(
      trimmed,
      state.settings.searchEngine,
      state.settings.httpsOnly
    );
    const isStart = resolved === 'safari://start';

    if (isStart && activeTab.isPinned) {
      const homeTab = createStartTab(
        activeTab.groupId,
        activeTab.containerId,
        activeTab.isPrivate
      );
      setState((prev) => ({
        ...prev,
        tabs: [...prev.tabs, homeTab],
        activeTabId: homeTab.id
      }));
      return;
    }

    const targetHost = hostLabel(resolved);
    const siteReduced = state.siteSettings[targetHost]?.reducePrivacyProtections ?? false;

    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => {
        if (t.id !== activeTab.id) return t;
        const nextHistory = [...t.history.slice(0, t.historyIndex + 1), resolved];
        return {
          ...t,
          url: resolved,
          title: isStart ? (t.isPrivate ? 'Private Tab' : 'Start Page') : targetHost,
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
          isStartPage: isStart,
          updatedAt: Date.now()
        };
      }),
      history:
        !isStart && !activeTab.isPrivate && !prev.settings.ghostMode
          ? [
              { id: makeId('hist'), title: targetHost, url: resolved, visitedAt: Date.now() },
              ...prev.history
            ].slice(0, 150)
          : prev.history,
      privacyStats: {
        trackersBlocked:
          prev.privacyStats.trackersBlocked +
          (!siteReduced && prev.settings.trackerBlocking && !isStart ? 2 : 0),
        httpsUpgrades: prev.privacyStats.httpsUpgrades + upgradedHttps,
        adsGhosted:
          prev.privacyStats.adsGhosted +
          (!siteReduced && prev.settings.adGhostEnabled && !isStart ? 1 : 0)
      }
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
              title: hostLabel(target),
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
              title: hostLabel(target),
              isStartPage: isStart
            }
          : t
      )
    }));
  };

  const addTab = (isPrivate = false, initialUrl?: string) => {
    const tab = createStartTab(state.activeGroupId, state.activeContainerId, isPrivate);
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
        const fresh = createStartTab(prev.activeGroupId, prev.activeContainerId, false);
        return { ...prev, tabs: [fresh], activeTabId: fresh.id };
      }
      const sameScope = remaining.filter(
        (t) => t.groupId === prev.activeGroupId && t.containerId === prev.activeContainerId
      );
      if (sameScope.length === 0) {
        const fresh = createStartTab(prev.activeGroupId, prev.activeContainerId, false);
        return { ...prev, tabs: [...remaining, fresh], activeTabId: fresh.id };
      }
      return {
        ...prev,
        tabs: remaining,
        activeTabId:
          prev.activeTabId === tabId ? sameScope[sameScope.length - 1].id : prev.activeTabId
      };
    });
  };

  const switchContainer = (containerId: string) => {
    setState((prev) => {
      const matching = prev.tabs.filter(
        (t) => t.groupId === prev.activeGroupId && t.containerId === containerId
      );
      if (matching.length > 0) {
        return { ...prev, activeContainerId: containerId, activeTabId: matching[0].id };
      }
      const fresh = createStartTab(prev.activeGroupId, containerId, false);
      return {
        ...prev,
        activeContainerId: containerId,
        tabs: [...prev.tabs, fresh],
        activeTabId: fresh.id
      };
    });
  };

  const moveTabToContainer = (tabId: string, containerId: string) => {
    setState((prev) => ({
      ...prev,
      activeContainerId: containerId,
      tabs: prev.tabs.map((t) => (t.id === tabId ? { ...t, containerId } : t))
    }));
    setTabActionsTargetId(null);
  };

  const switchGroup = (groupId: string) => {
    setState((prev) => {
      const grp = prev.groups.find((g) => g.id === groupId);
      const matching = prev.tabs.filter(
        (t) => t.groupId === groupId && t.containerId === prev.activeContainerId
      );
      if (matching.length > 0) {
        return { ...prev, activeGroupId: groupId, activeTabId: matching[0].id };
      }
      const fresh = createStartTab(groupId, prev.activeContainerId, Boolean(grp?.isPrivate));
      return {
        ...prev,
        activeGroupId: groupId,
        tabs: [...prev.tabs, fresh],
        activeTabId: fresh.id
      };
    });
  };

  const togglePinTab = (tabId: string) => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) => (t.id === tabId ? { ...t, isPinned: !t.isPinned } : t))
    }));
  };

  const toggleDesktopWebsite = () => {
    if (!activeTab || activeTab.isStartPage) return;
    const nextDesktop = !activeTab.isDesktopSite;
    const convertedUrl = toggleMobileDesktopHost(activeTab.url, nextDesktop);
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === activeTab.id
          ? { ...t, isDesktopSite: nextDesktop, url: convertedUrl }
          : t
      ),
      siteSettings: activeHost
        ? {
            ...prev.siteSettings,
            [activeHost]: {
              ...(prev.siteSettings[activeHost] ?? DEFAULT_SITE_SETTINGS),
              requestDesktopWebsite: nextDesktop
            }
          }
        : prev.siteSettings
    }));
    setReloadNonce((n) => n + 1);
  };

  const changePageZoom = (delta: number) => {
    if (!activeTab) return;
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === activeTab.id
          ? { ...t, zoomPercent: Math.max(50, Math.min(200, (t.zoomPercent || 100) + delta)) }
          : t
      )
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

  const updateSiteSettings = (host: string, patch: Partial<MobileSiteSettings>) => {
    if (!host) return;
    setState((prev) => ({
      ...prev,
      siteSettings: {
        ...prev.siteSettings,
        [host]: {
          ...(prev.siteSettings[host] ?? DEFAULT_SITE_SETTINGS),
          ...patch
        }
      }
    }));
  };

  const currentBookmark = activeTab && !activeTab.isStartPage
    ? state.bookmarks.find((b) => b.url === activeTab.url)
    : undefined;

  const saveBookmarkOrFavorite = (asFavorite: boolean) => {
    if (!activeTab || activeTab.isStartPage) return;
    setState((prev) => {
      const existing = prev.bookmarks.find((b) => b.url === activeTab.url);
      if (existing) {
        return {
          ...prev,
          bookmarks: prev.bookmarks.map((b) =>
            b.id === existing.id
              ? { ...b, isFavorite: asFavorite ? !b.isFavorite : b.isFavorite }
              : b
          )
        };
      }
      return {
        ...prev,
        bookmarks: [
          {
            id: makeId('bm'),
            title: activeTab.title || hostLabel(activeTab.url),
            url: activeTab.url,
            isFavorite: asFavorite,
            createdAt: Date.now()
          },
          ...prev.bookmarks
        ]
      };
    });
  };

  const addTabToReadingList = (tab: MobileTab | undefined) => {
    if (!tab || tab.isStartPage) return;
    setState((prev) => {
      if (prev.readingList.some((r) => r.url === tab.url)) return prev;
      return {
        ...prev,
        readingList: [
          {
            id: makeId('rl'),
            title: tab.title || hostLabel(tab.url),
            url: tab.url,
            addedAt: Date.now()
          },
          ...prev.readingList
        ]
      };
    });
  };

  const spotlightSuggestions = useMemo(() => {
    const q = spotlightQuery.trim().toLowerCase();
    const pool = [
      ...state.bookmarks.map((b) => ({ title: b.title, url: b.url })),
      ...state.history.map((h) => ({ title: h.title, url: h.url }))
    ];
    const seen = new Set<string>();
    return pool
      .filter((item) => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        if (!q) return true;
        return item.title.toLowerCase().includes(q) || item.url.toLowerCase().includes(q);
      })
      .slice(0, 6);
  }, [spotlightQuery, state.bookmarks, state.history]);

  const canGoBack = Boolean(activeTab && activeTab.historyIndex > 0);
  const canGoForward = Boolean(
    activeTab && activeTab.historyIndex < activeTab.history.length - 1
  );

  const tabActionTarget = tabActionsTargetId
    ? state.tabs.find((t) => t.id === tabActionsTargetId) ?? null
    : null;

  const chromeBar = !state.settings.hideToolbar && (
    <div className={`mob-chrome ${state.settings.barPosition}`}>
      <div className="mob-search-row">
        <button
          type="button"
          className="mob-icon-btn"
          onClick={() => setPageMenuOpen(true)}
          aria-label="Page Menu"
          title="Page Menu"
        >
          <SlidersHorizontal size={18} />
        </button>
        <form
          className="mob-url-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (urlInput.trim()) navigateActiveTab(urlInput);
          }}
        >
          {activeTab?.isPrivate || state.settings.ghostMode ? (
            <EyeOff size={15} style={{ color: 'var(--private-purple)', flexShrink: 0 }} />
          ) : activeTab?.isStartPage ? (
            <Search size={15} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
          ) : (
            <Lock size={14} style={{ color: 'var(--shield-green)', flexShrink: 0 }} />
          )}
          <input
            type="text"
            className="mob-url-input"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Search or enter website"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
          />
          {urlInput && (
            <button
              type="button"
              className="mob-icon-btn neutral"
              style={{ minWidth: 26, height: 26 }}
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
          <Home size={19} />
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          onClick={() => {
            setSpotlightQuery('');
            setSpotlightOpen(true);
          }}
          aria-label="Spotlight Search"
        >
          <Sparkles size={19} />
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          onClick={() => setTabsOpen(true)}
          aria-label="Tabs"
        >
          <span className="mob-tab-count-btn">{containerTabs.length}</span>
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
        >
          <MoreHorizontal size={20} />
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`mob-shell ${isTablet ? 'is-tablet' : 'is-phone'}`}
      data-theme={state.settings.theme}
    >
      {isTablet && !state.settings.hideToolbar && (
        <div className="tablet-tab-strip">
          {containerTabs.map((tab) => (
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
                aria-label="Tab actions"
                onClick={(e) => {
                  e.stopPropagation();
                  setTabActionsTargetId(tab.id);
                }}
              >
                <ChevronDown size={13} />
              </span>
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
                <div className="mob-hero-title">.BROWSER</div>
              </div>
              <button
                type="button"
                className={`mob-pill ${state.settings.ghostMode || activeTab.isPrivate ? 'private-active' : ''}`}
                onClick={() => addTab(!activeTab.isPrivate)}
              >
                <EyeOff size={15} />
                {activeTab.isPrivate ? 'Private' : 'Ghost'}
              </button>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
                FAVORITES
              </div>
              <div className="mob-shortcuts-grid">
                {favorites.map((bm) => (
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
                    setSettingsTab('library');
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

            <div className="mob-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldCheck size={22} style={{ color: 'var(--shield-green)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>Privacy Report</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {state.privacyStats.trackersBlocked} trackers • {state.privacyStats.adsGhosted} ads • {state.privacyStats.httpsUpgrades} HTTPS
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="mob-pill"
                onClick={() => {
                  setSettingsTab('privacy');
                  setSettingsOpen(true);
                }}
              >
                <Settings size={14} />
              </button>
            </div>

            {state.history.length > 0 && (
              <div className="mob-card">
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  RECENT
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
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
                {activeTab?.hideDistractions ? 'Distractions Hidden • ' : ''}
                {activeTab?.isDesktopSite ? 'Desktop Site • ' : ''}
                {activeTab?.url}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  className="mob-pill"
                  style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                  onClick={() => setTabActionsTargetId(activeTab.id)}
                >
                  Actions <ChevronDown size={12} />
                </button>
                <button
                  type="button"
                  className="mob-pill primary"
                  style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                  onClick={() => activeTab && window.open(activeTab.url, '_blank', 'noopener,noreferrer')}
                >
                  <ExternalLink size={12} />
                  External
                </button>
              </div>
            </div>
            <div className="mob-iframe-wrap">
              <iframe
                key={`${activeTab?.id}-${activeTab?.url}-${reloadNonce}`}
                src={activeTab?.url}
                title={activeTab?.title ?? 'Web Page'}
                className="mob-iframe"
                style={{
                  transform: `scale(${(activeTab?.zoomPercent || 100) / 100})`,
                  width: `${10000 / (activeTab?.zoomPercent || 100)}%`,
                  height: `${10000 / (activeTab?.zoomPercent || 100)}%`,
                  filter: activeTab?.hideDistractions ? 'contrast(0.98) saturate(0.92)' : undefined
                }}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
              />
            </div>
          </div>
        )}
      </main>

      {state.settings.barPosition === 'bottom' && chromeBar}

      {state.settings.hideToolbar && (
        <button
          type="button"
          className="safari-restore-pill"
          onClick={() => updateSettings({ hideToolbar: false })}
        >
          Show Toolbar
        </button>
      )}

      {/* Safari-style Page Menu Sheet */}
      {pageMenuOpen && (
        <div className="mob-overlay" onClick={() => setPageMenuOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>{activeHost || 'Page Menu'}</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setPageMenuOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              {/* Zoom & Quick Controls */}
              <div className="safari-menu-group">
                <div className="safari-menu-row" style={{ cursor: 'default' }}>
                  <span>Page Zoom</span>
                  <div className="safari-zoom-pill">
                    <button
                      type="button"
                      className="safari-zoom-btn"
                      onClick={() => changePageZoom(-10)}
                    >
                      A-
                    </button>
                    <span style={{ padding: '0 8px', fontSize: 13, fontWeight: 700 }}>
                      {activeTab?.zoomPercent ?? 100}%
                    </span>
                    <button
                      type="button"
                      className="safari-zoom-btn"
                      onClick={() => changePageZoom(10)}
                    >
                      A+
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    if (!activeTab) return;
                    setState((prev) => ({
                      ...prev,
                      tabs: prev.tabs.map((t) =>
                        t.id === activeTab.id ? { ...t, hideDistractions: !t.hideDistractions } : t
                      )
                    }));
                  }}
                >
                  <span>Hide Distracting Items</span>
                  <span style={{ color: activeTab?.hideDistractions ? 'var(--accent)' : 'var(--text-secondary)' }}>
                    {activeTab?.hideDistractions ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    toggleDesktopWebsite();
                    setPageMenuOpen(false);
                  }}
                >
                  <span>Request Desktop Website</span>
                  <Monitor size={17} style={{ color: activeTab?.isDesktopSite ? 'var(--accent)' : 'var(--text-secondary)' }} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    setPageMenuOpen(false);
                    setSpotlightQuery('');
                    setSpotlightOpen(true);
                  }}
                >
                  <span>Find on Page (Spotlight Search)</span>
                  <Search size={17} />
                </button>
              </div>

              {/* Bookmarks, Favorites, Reading List */}
              <div className="safari-menu-group">
                <button
                  type="button"
                  className="safari-menu-row"
                  disabled={!activeTab || activeTab.isStartPage}
                  onClick={() => {
                    saveBookmarkOrFavorite(false);
                    setPageMenuOpen(false);
                  }}
                >
                  <span>{currentBookmark ? 'Bookmarked ✓' : 'Add to Bookmarks'}</span>
                  <BookmarkPlus size={17} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  disabled={!activeTab || activeTab.isStartPage}
                  onClick={() => {
                    saveBookmarkOrFavorite(true);
                    setPageMenuOpen(false);
                  }}
                >
                  <span>{currentBookmark?.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}</span>
                  <Star size={17} style={{ color: currentBookmark?.isFavorite ? 'var(--warning)' : undefined }} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  disabled={!activeTab || activeTab.isStartPage}
                  onClick={() => {
                    addTabToReadingList(activeTab);
                    setPageMenuOpen(false);
                  }}
                >
                  <span>Add to Reading List</span>
                  <BookOpen size={17} />
                </button>
              </div>

              {/* Privacy, Animations, Toolbar, Website Settings */}
              <div className="safari-menu-group">
                <button
                  type="button"
                  className="safari-menu-row"
                  disabled={!activeHost}
                  onClick={() =>
                    updateSiteSettings(activeHost, {
                      reducePrivacyProtections: !activeSiteSettings.reducePrivacyProtections
                    })
                  }
                >
                  <span>Reduce Privacy Protections</span>
                  <ShieldAlert
                    size={17}
                    style={{
                      color: activeSiteSettings.reducePrivacyProtections
                        ? 'var(--warning)'
                        : 'var(--text-secondary)'
                    }}
                  />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() =>
                    updateSettings({ playAllAnimations: !state.settings.playAllAnimations })
                  }
                >
                  <span>Play All Animations</span>
                  <span style={{ color: state.settings.playAllAnimations ? 'var(--accent)' : 'var(--text-secondary)' }}>
                    {state.settings.playAllAnimations ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    updateSettings({ hideToolbar: true });
                    setPageMenuOpen(false);
                  }}
                >
                  <span>Hide Toolbar</span>
                  <span style={{ color: 'var(--text-secondary)' }}>Full Screen</span>
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  disabled={!activeHost}
                  onClick={() => {
                    setPageMenuOpen(false);
                    setWebsiteSettingsOpen(true);
                  }}
                >
                  <span>Website Settings</span>
                  <Globe size={17} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Website Settings Sheet */}
      {websiteSettingsOpen && activeHost && (
        <div className="mob-overlay" onClick={() => setWebsiteSettingsOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Website Settings • {activeHost}</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setWebsiteSettingsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <div className="safari-menu-group">
                <label className="safari-menu-row">
                  <span>Request Desktop Website</span>
                  <input
                    type="checkbox"
                    checked={activeSiteSettings.requestDesktopWebsite}
                    onChange={(e) => {
                      updateSiteSettings(activeHost, { requestDesktopWebsite: e.target.checked });
                      if (e.target.checked !== activeTab?.isDesktopSite) toggleDesktopWebsite();
                    }}
                  />
                </label>
                <label className="safari-menu-row">
                  <span>Reduce Privacy Protections</span>
                  <input
                    type="checkbox"
                    checked={activeSiteSettings.reducePrivacyProtections}
                    onChange={(e) =>
                      updateSiteSettings(activeHost, { reducePrivacyProtections: e.target.checked })
                    }
                  />
                </label>
                {(['camera', 'microphone', 'location'] as const).map((perm) => (
                  <div key={perm} className="safari-menu-row">
                    <span style={{ textTransform: 'capitalize' }}>{perm}</span>
                    <select
                      value={activeSiteSettings[perm]}
                      onChange={(e) =>
                        updateSiteSettings(activeHost, {
                          [perm]: e.target.value as 'ask' | 'allow' | 'block'
                        })
                      }
                      style={{
                        background: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 8,
                        padding: '4px 8px'
                      }}
                    >
                      <option value="ask">Ask</option>
                      <option value="allow">Allow</option>
                      <option value="block">Deny</option>
                    </select>
                  </div>
                ))}
                <div className="safari-menu-row">
                  <span>Pop-ups</span>
                  <select
                    value={activeSiteSettings.popups}
                    onChange={(e) =>
                      updateSiteSettings(activeHost, { popups: e.target.value as 'block' | 'allow' })
                    }
                    style={{
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 8,
                      padding: '4px 8px'
                    }}
                  >
                    <option value="block">Block</option>
                    <option value="allow">Allow</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Actions Dropdown Sheet */}
      {tabActionTarget && (
        <div className="mob-overlay" onClick={() => setTabActionsTargetId(null)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Tab Actions • {tabActionTarget.title}</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setTabActionsTargetId(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <div className="safari-menu-group">
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    togglePinTab(tabActionTarget.id);
                    setTabActionsTargetId(null);
                  }}
                >
                  <span>{tabActionTarget.isPinned ? 'Unpin Tab' : 'Pin Tab'}</span>
                  <Pin size={17} style={{ color: tabActionTarget.isPinned ? 'var(--accent)' : undefined }} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  disabled={tabActionTarget.isStartPage}
                  onClick={() => {
                    addTabToReadingList(tabActionTarget);
                    setTabActionsTargetId(null);
                  }}
                >
                  <span>Add to Reading List</span>
                  <BookOpen size={17} />
                </button>
              </div>
              <div className="safari-menu-group">
                <div className="safari-menu-row" style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FolderInput size={15} /> Move to Container
                  </span>
                </div>
                {state.containers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="safari-menu-row"
                    onClick={() => moveTabToContainer(tabActionTarget.id, c.id)}
                  >
                    <span>{c.name}</span>
                    {tabActionTarget.containerId === c.id && (
                      <span style={{ color: 'var(--accent)', fontWeight: 700 }}>✓</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spotlight Search & Find on Page */}
      {spotlightOpen && (
        <div className="mob-overlay" onClick={() => setSpotlightOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} style={{ color: 'var(--accent)' }} /> Spotlight &amp; Find
              </span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setSpotlightOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <form
                className="mob-url-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!spotlightQuery.trim()) return;
                  addTab(false, spotlightQuery);
                  setSpotlightOpen(false);
                }}
              >
                <Search size={16} style={{ color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  autoFocus
                  className="mob-url-input"
                  value={spotlightQuery}
                  onChange={(e) => setSpotlightQuery(e.target.value)}
                  placeholder="Find on page, search web, or open URL..."
                />
              </form>
              {spotlightSuggestions.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  className="mob-card"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    textAlign: 'left',
                    color: 'var(--text-primary)',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    addTab(false, item.url);
                    setSpotlightOpen(false);
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {hostLabel(item.url)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab Switcher Sheet */}
      {tabsOpen && (
        <div className="mob-overlay" onClick={() => setTabsOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>{containerTabs.length} Tabs</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="mob-pill" onClick={() => addTab(true)}>
                  <EyeOff size={14} /> Private
                </button>
                <button type="button" className="mob-pill primary" onClick={() => addTab(false)}>
                  <Plus size={14} /> New Tab
                </button>
                <button type="button" className="mob-icon-btn neutral" onClick={() => setTabsOpen(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="mob-sheet-body">
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                {state.containers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`mob-pill ${c.id === activeContainer.id ? 'primary' : ''}`}
                    style={{ flexShrink: 0 }}
                    onClick={() => switchContainer(c.id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                {state.groups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`mob-pill ${g.id === state.activeGroupId ? 'primary' : ''}`}
                    style={{ flexShrink: 0 }}
                    onClick={() => switchGroup(g.id)}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
              <div className="mob-tabs-grid">
                {containerTabs.map((tab) => (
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
                        className="mob-icon-btn neutral"
                        style={{ minWidth: 26, height: 26 }}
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <button
                        type="button"
                        className="mob-pill"
                        style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setTabActionsTargetId(tab.id);
                        }}
                      >
                        Actions <ChevronDown size={11} />
                      </button>
                      {tab.isPinned && <Pin size={12} style={{ color: 'var(--accent)' }} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings & Library Sheet */}
      {settingsOpen && (
        <div className="mob-overlay" onClick={() => setSettingsOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Settings</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setSettingsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, padding: '10px 16px 0', overflowX: 'auto' }}>
              {(
                [
                  ['layout', 'Layout'],
                  ['privacy', 'Privacy'],
                  ['library', 'Library'],
                  ['profiles', 'Containers'],
                  ['about', 'About']
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`mob-pill ${settingsTab === id ? 'primary' : ''}`}
                  style={{ flexShrink: 0 }}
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
                      Switch between Bottom or Top search bar and save as your default view.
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
                    <label className="mob-setting-row">
                      <span>Play All Animations</span>
                      <input
                        type="checkbox"
                        checked={state.settings.playAllAnimations}
                        onChange={(e) => updateSettings({ playAllAnimations: e.target.checked })}
                      />
                    </label>
                    <label className="mob-setting-row">
                      <span>Restore Previous Tabs</span>
                      <input
                        type="checkbox"
                        checked={state.settings.sessionRestore}
                        onChange={(e) => updateSettings({ sessionRestore: e.target.checked })}
                      />
                    </label>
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
                    <span>Tracker Blocking</span>
                    <input
                      type="checkbox"
                      checked={state.settings.trackerBlocking}
                      onChange={(e) => updateSettings({ trackerBlocking: e.target.checked })}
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
                  <label className="mob-setting-row">
                    <span>YouTube Ad-Block</span>
                    <input
                      type="checkbox"
                      checked={state.settings.youtubeAdBlockEnabled}
                      onChange={(e) => updateSettings({ youtubeAdBlockEnabled: e.target.checked })}
                    />
                  </label>
                  <label className="mob-setting-row">
                    <span>Ghost Mode</span>
                    <input
                      type="checkbox"
                      checked={state.settings.ghostMode}
                      onChange={(e) => updateSettings({ ghostMode: e.target.checked })}
                    />
                  </label>
                  <div className="mob-setting-row">
                    <span>History ({state.history.length})</span>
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

              {settingsTab === 'library' && (
                <>
                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Bookmarks &amp; Favorites</div>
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
                              isFavorite: true,
                              createdAt: Date.now()
                            }
                          ]
                        }));
                        setNewBookmarkTitle('');
                        setNewBookmarkUrl('');
                      }}
                    >
                      Save to Favorites
                    </button>
                    {state.bookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}
                      >
                        <span style={{ fontSize: 13 }}>{bm.title}</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="mob-icon-btn neutral"
                            style={{ minWidth: 32, height: 32 }}
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                bookmarks: prev.bookmarks.map((x) =>
                                  x.id === bm.id ? { ...x, isFavorite: !x.isFavorite } : x
                                )
                              }))
                            }
                          >
                            <Star size={14} style={{ color: bm.isFavorite !== false ? 'var(--warning)' : undefined }} />
                          </button>
                          <button
                            type="button"
                            className="mob-icon-btn neutral"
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
                      </div>
                    ))}
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      Reading List ({state.readingList.length})
                    </div>
                    {state.readingList.length === 0 ? (
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        No saved pages yet. Use Page Menu or Tab Actions → Add to Reading List.
                      </div>
                    ) : (
                      state.readingList.map((item) => (
                        <div
                          key={item.id}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                        >
                          <button
                            type="button"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--text-primary)',
                              textAlign: 'left',
                              fontSize: 13,
                              cursor: 'pointer'
                            }}
                            onClick={() => {
                              navigateActiveTab(item.url);
                              setSettingsOpen(false);
                            }}
                          >
                            {item.title}
                          </button>
                          <button
                            type="button"
                            className="mob-icon-btn neutral"
                            style={{ minWidth: 32, height: 32 }}
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                readingList: prev.readingList.filter((r) => r.id !== item.id)
                              }))
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {settingsTab === 'profiles' && (
                <>
                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      Active Profile: {activeProfile.name}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {state.profiles.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`mob-pill ${p.id === activeProfile.id ? 'primary' : ''}`}
                          onClick={() => updateSettings({ activeProfileId: p.id })}
                        >
                          <User size={13} /> {p.name}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        placeholder="New profile name"
                        value={newProfileName}
                        onChange={(e) => setNewProfileName(e.target.value)}
                        className="mob-url-form"
                        style={{ color: 'var(--text-primary)' }}
                      />
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => {
                          if (!newProfileName.trim()) return;
                          const created = { id: makeId('prof'), name: newProfileName.trim(), color: '#0a84ff' };
                          setState((prev) => ({
                            ...prev,
                            profiles: [...prev.profiles, created],
                            settings: { ...prev.settings, activeProfileId: created.id }
                          }));
                          setNewProfileName('');
                        }}
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      Containers (Active: {activeContainer.name})
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {state.containers.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className={`mob-pill ${c.id === activeContainer.id ? 'primary' : ''}`}
                          onClick={() => switchContainer(c.id)}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        placeholder="New container name"
                        value={newContainerName}
                        onChange={(e) => setNewContainerName(e.target.value)}
                        className="mob-url-form"
                        style={{ color: 'var(--text-primary)' }}
                      />
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => {
                          if (!newContainerName.trim()) return;
                          const created = { id: makeId('cont'), name: newContainerName.trim(), color: '#30d158' };
                          setState((prev) => ({
                            ...prev,
                            containers: [...prev.containers, created]
                          }));
                          setNewContainerName('');
                        }}
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </>
              )}

              {settingsTab === 'about' && (
                <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <DotBrandIcon size={36} />
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>.BROWSER</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        Version 1.0.0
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
