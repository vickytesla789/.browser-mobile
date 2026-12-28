import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  FolderInput,
  Globe,
  History,
  Home,
  KeyRound,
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
  MobileClearOnCloseOptions,
  MobileClearTimeRange,
  MobileDownloadItem,
  MobileSiteSettings,
  MobileTab,
  MobileUpdateStatus,
  SearchEngineId
} from './types';

const APP_VERSION = '3.0.4';

interface DotAndroidNativeBridge {
  loadUrl: (url: string) => void;
  reload: () => void;
  goBack: () => void;
  goForward: () => void;
  setVisible: (visible: boolean, topCssPx: number, bottomCssPx: number) => void;
  setDesktopMode: (desktop: boolean, targetUrl?: string) => void;
  clearGhostData: () => void;
  startHideDistractions: () => void;
  setZoom: (percent: number) => void;
  setPrivacySettings: (
    adGhost: boolean,
    ytAdBlock: boolean,
    trackerBlock: boolean,
    reducePrivacy: boolean
  ) => void;
  setHiddenSelectors: (selectorsJson: string) => void;
  findOnPage: (query: string) => void;
  findNext: (forward: boolean) => void;
  fetchSuggestions: (query: string) => void;
  clearBrowsingData: (clearCookies: boolean, clearCache: boolean) => void;
  copyToClipboard: (text: string) => void;
  shareContent: (title: string, text: string) => void;
  clearSelection: () => void;
  downloadAndInstallUpdate: (apkUrl: string) => void;
  installDownloadedUpdate: () => void;
  checkChromiumVersion: () => void;
  getChromiumVersion: () => string;
  setEdgeSwipeBack: (enabled: boolean) => void;
  openExternalUrl: (url: string) => void;
  setMediaPlaybackOptions: (backgroundPlayback: boolean, pip: boolean) => void;
  enterPictureInPicture: () => void;
  setPrivacyLockRequired: (required: boolean) => void;
  authenticateBiometric: () => void;
  getDeviceSecurityStatus: () => string;
}

function getAndroidBridge(): DotAndroidNativeBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { DotAndroidBridge?: DotAndroidNativeBridge }).DotAndroidBridge ?? null;
}
const GITHUB_RELEASE_API = 'https://api.github.com/repos/vickytesla789/.browser-mobile/releases/latest';

const STORAGE_KEY = 'dot_browser_mobile_app_v4';

const SEARCH_URLS: Record<SearchEngineId, string> = {
  duckduckgo: 'https://duckduckgo.com/?q=',
  google: 'https://www.google.com/search?q=',
  brave: 'https://search.brave.com/search?q=',
  bing: 'https://www.bing.com/search?q='
};

const DEFAULT_SITE_SETTINGS: MobileSiteSettings = {
  reducePrivacyProtections: false,
  requestDesktopWebsite: false,
  useReaderAutomatically: false,
  openLinksInProfileId: '',
  hiddenZones: [],
  camera: false,
  microphone: false,
  location: false,
  notifications: false,
  popups: false
};

const DISTRACTION_ZONES = [
  { id: 'top-banner', label: 'Top Banner', style: { top: 0, left: 0, right: 0, height: '14%' } },
  { id: 'left-rail', label: 'Left Sidebar', style: { top: '14%', left: 0, width: '24%', bottom: '16%' } },
  { id: 'center-popup', label: 'Popup / Overlay', style: { top: '24%', left: '24%', right: '24%', height: '38%' } },
  { id: 'right-rail', label: 'Right Sidebar', style: { top: '14%', right: 0, width: '24%', bottom: '16%' } },
  { id: 'bottom-sticky', label: 'Bottom Sticky Ad', style: { bottom: 0, left: 0, right: 0, height: '16%' } }
] as const;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createStartTab(
  groupId = 'group-personal',
  containerId = 'container-main',
  isPrivate = false,
  defaultZoom = 100,
  isGhost = false
): MobileTab {
  return {
    id: makeId('tab'),
    groupId,
    containerId,
    title: isGhost ? 'Ghost Tab' : isPrivate ? 'Private Tab' : 'Start Page',
    url: 'safari://start',
    history: ['safari://start'],
    historyIndex: 0,
    isStartPage: true,
    isPinned: false,
    isPrivate,
    isGhost,
    isMuted: false,
    isDesktopSite: false,
    hideDistractions: false,
    zoomPercent: defaultZoom,
    updatedAt: Date.now()
  };
}

function createDefaultState(): MobileAppState {
  const firstTab = createStartTab('group-personal', 'container-main', false, 100);
  return {
    tabs: [firstTab],
    groups: [
      { id: 'group-personal', name: 'Personal', color: '#0a84ff', isPrivate: false },
      { id: 'group-work', name: 'Work', color: '#30d158', isPrivate: false }
    ],
    containers: [
      { id: 'container-main', name: 'Default', color: '#0a84ff', autoShutMinutes: null },
      { id: 'container-work', name: 'Work', color: '#30d158', autoShutMinutes: null },
      { id: 'container-shop', name: 'Shopping', color: '#ff9f0a', autoShutMinutes: 30 },
      { id: 'container-bank', name: 'Banking', color: '#ff453a', autoShutMinutes: 15 }
    ],
    profiles: [
      { id: 'profile-personal', name: 'Personal', color: '#0a84ff', lockEnabled: false, blockedWebsites: [] }
    ],
    passwords: [],
    autofill: [],
    downloads: [],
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
      backgroundMediaPlayback: true,
      pictureInPictureEnabled: true,
      ghostMode: false,
      appLockEnabled: false,
      appLockBiometrics: false,
      appLockPin: '',
      appLockTimeoutMinutes: 0,
      edgeSwipeBack: true,
      spotlightEnabled: true,
      showFavoritesOnHome: true,
      showRecentsOnHome: true,
      sessionRestore: true,
      hideToolbar: false,
      autoFillCredentials: true,
      askToSavePasswords: true,
      showRevealPasswordButton: true,
      highVisibilityFocusOutline: false,
      reduceMotion: false,
      defaultPageZoom: 100,
      fontSize: 15,
      wallpaperPreset: 'aurora',
      glassBlurPx: 20,
      glassOpacityPct: 82,
      askDownloadLocation: false,
      openOfficeFilesInBrowser: true,
      showDownloadsMenuOnStart: true,
      clearOnClose: {
        browsingHistory: false,
        downloadHistory: false,
        cookiesAndSiteData: false,
        cachedImagesAndFiles: false,
        sitePermissions: false
      },
      autoCheckUpdates: true,
      downloadUpdatesOnMetered: false,
      updateWhenIdle: false,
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
      hideToolbar: false,
      ghostMode: false
    };
    const rawTabs = (parsed.tabs ?? []).filter((t) => !t.isGhost);
    const preservedPrivate = rawTabs.filter((t) => t.isPrivate);
    let tabs: MobileTab[];
    if (mergedSettings.sessionRestore && rawTabs.length > 0) {
      tabs = rawTabs;
    } else if (preservedPrivate.length > 0) {
      tabs = [defaults.tabs[0], ...preservedPrivate];
    } else {
      tabs = defaults.tabs;
    }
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
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [websiteSettingsOpen, setWebsiteSettingsOpen] = useState(false);
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [tabActionsTargetId, setTabActionsTargetId] = useState<string | null>(null);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<
    'layout' | 'profiles' | 'passwords' | 'privacy' | 'downloads' | 'accessibility' | 'library' | 'about'
  >('layout');
  const [clearDataOpen, setClearDataOpen] = useState(false);
  const [clearOnCloseOpen, setClearOnCloseOpen] = useState(false);
  const [clearTimeRange, setClearTimeRange] = useState<MobileClearTimeRange>('hour');
  const [clearSelection, setClearSelection] = useState<MobileClearOnCloseOptions>({
    browsingHistory: true,
    downloadHistory: true,
    cookiesAndSiteData: true,
    cachedImagesAndFiles: true,
    sitePermissions: false
  });

  const [newBookmarkTitle, setNewBookmarkTitle] = useState('');
  const [newBookmarkUrl, setNewBookmarkUrl] = useState('');
  const [favoriteActionTargetId, setFavoriteActionTargetId] = useState<string | null>(null);
  const [editingFavorite, setEditingFavorite] = useState(false);
  const [editFavTitle, setEditFavTitle] = useState('');
  const [editFavUrl, setEditFavUrl] = useState('');
  const [addFavoriteOpen, setAddFavoriteOpen] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const [newContainerName, setNewContainerName] = useState('');
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfilePin, setNewProfilePin] = useState('');
  const [blockedSiteInput, setBlockedSiteInput] = useState('');
  const [removeProfileTargetId, setRemoveProfileTargetId] = useState<string | null>(null);
  const [removeProfilePinInput, setRemoveProfilePinInput] = useState('');
  const [removeProfileErr, setRemoveProfileErr] = useState('');

  const [pwdOrigin, setPwdOrigin] = useState('');
  const [pwdUser, setPwdUser] = useState('');
  const [pwdPass, setPwdPass] = useState('');
  const [revealedPwdIds, setRevealedPwdIds] = useState<Record<string, boolean>>({});
  const [afKind, setAfKind] = useState<'address' | 'payment'>('address');
  const [afLabel, setAfLabel] = useState('');
  const [afDetail, setAfDetail] = useState('');

  const [defaultSavedToast, setDefaultSavedToast] = useState(false);
  const [blockedNotice, setBlockedNotice] = useState('');
  const [distractionSelectMode, setDistractionSelectMode] = useState(false);
  const [pendingHiddenZones, setPendingHiddenZones] = useState<string[]>([]);
  const [nativeCanGoBack, setNativeCanGoBack] = useState(false);
  const [nativeCanGoForward, setNativeCanGoForward] = useState(false);
  const [urlFocused, setUrlFocused] = useState(false);
  const [webSuggestions, setWebSuggestions] = useState<string[]>([]);
  const [loadProgress, setLoadProgress] = useState(0);
  const [pageSelection, setPageSelection] = useState<{
    kind: 'text' | 'image' | 'element';
    text: string;
    mediaUrl: string;
  } | null>(null);
  const [selectionMenuExpanded, setSelectionMenuExpanded] = useState(false);
  const [nativeChromiumVersion] = useState<string>(() => getAndroidBridge()?.getChromiumVersion() || '');
  const [chromiumCheckMsg, setChromiumCheckMsg] = useState('');
  const [chromiumCheckBusy, setChromiumCheckBusy] = useState(false);
  const viewportHostRef = useRef<HTMLDivElement | null>(null);
  const androidBridge = getAndroidBridge();
  const [privacyLocked, setPrivacyLocked] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<MobileAppState>;
      const hasPrivate = (parsed.tabs ?? []).some((t) => t.isPrivate && !t.isGhost);
      return Boolean(parsed.settings?.appLockEnabled || hasPrivate);
    } catch {
      return false;
    }
  });
  const [unlockPinInput, setUnlockPinInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [biometricBusy, setBiometricBusy] = useState(false);
  const lastBackgroundAtRef = useRef<number | null>(null);
  const edgeTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [deviceSecurityStatus, setDeviceSecurityStatus] = useState<{
    deviceSecure: boolean;
    biometricAvailable: boolean;
  }>({ deviceSecure: false, biometricAvailable: false });
  const [customLockMinsDraft, setCustomLockMinsDraft] = useState<string>('10');
  const [appPinDraft, setAppPinDraft] = useState('');
  const [appPinSavedMsg, setAppPinSavedMsg] = useState('');
  const [appPinErrorMsg, setAppPinErrorMsg] = useState('');
  const appPinInputRef = useRef<HTMLInputElement | null>(null);
  const [updateStatus, setUpdateStatus] = useState<MobileUpdateStatus>({
    phase: 'idle',
    currentVersion: APP_VERSION
  });

  const checkForUpdates = async () => {
    setUpdateStatus({ phase: 'checking', currentVersion: APP_VERSION });
    try {
      const resp = await fetch(GITHUB_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (resp.status === 404) {
        setUpdateStatus({
          phase: 'up-to-date',
          currentVersion: APP_VERSION,
          latestVersion: APP_VERSION,
          checkedAt: Date.now()
        });
        return;
      }
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as {
        tag_name?: string;
        html_url?: string;
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };
      const latest = String(data.tag_name || APP_VERSION).replace(/^v/i, '');
      const apkAsset = data.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk'));
      const downloadUrl = apkAsset?.browser_download_url || data.html_url;
      const isNewer = latest !== APP_VERSION && latest.localeCompare(APP_VERSION, undefined, { numeric: true }) > 0;
      setUpdateStatus({
        phase: isNewer ? 'available' : 'up-to-date',
        currentVersion: APP_VERSION,
        latestVersion: latest,
        downloadUrl,
        checkedAt: Date.now()
      });
    } catch (err) {
      setUpdateStatus({
        phase: 'error',
        currentVersion: APP_VERSION,
        error: err instanceof Error ? err.message : 'Unable to check updates',
        checkedAt: Date.now()
      });
    }
  };

  useEffect(() => {
    if (!state.settings.autoCheckUpdates) return;
    const t = setTimeout(() => {
      checkForUpdates().catch(() => {});
    }, 3500);
    return () => clearTimeout(t);
  }, []);

  const urlSuggestions = useMemo(() => {
    const q = urlInput.trim().toLowerCase();
    if (!q) return [];
    const localPool = [
      ...state.bookmarks.map((b) => ({ title: b.title, target: b.url, isWeb: false })),
      ...state.history.map((h) => ({ title: h.title, target: h.url, isWeb: false }))
    ];
    const seen = new Set<string>();
    const merged: Array<{ title: string; target: string; isWeb: boolean }> = [];
    for (const item of localPool) {
      if (
        !seen.has(item.target) &&
        (item.title.toLowerCase().includes(q) || item.target.toLowerCase().includes(q))
      ) {
        seen.add(item.target);
        merged.push(item);
      }
      if (merged.length >= 4) break;
    }
    for (const s of webSuggestions) {
      if (!seen.has(s.toLowerCase())) {
        seen.add(s.toLowerCase());
        merged.push({ title: s, target: s, isWeb: true });
      }
      if (merged.length >= 7) break;
    }
    return merged;
  }, [urlInput, state.bookmarks, state.history, webSuggestions]);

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

  // Animate active downloads
  useEffect(() => {
    const hasActive = state.downloads.some((d) => d.state === 'downloading');
    if (!hasActive) return;
    const timer = setInterval(() => {
      setState((prev) => ({
        ...prev,
        downloads: prev.downloads.map((d) => {
          if (d.state !== 'downloading') return d;
          const next = Math.min(100, d.progress + 18);
          return {
            ...d,
            progress: next,
            state: next >= 100 ? 'completed' : 'downloading'
          };
        })
      }));
    }, 350);
    return () => clearInterval(timer);
  }, [state.downloads]);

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

  const activeDownload = useMemo(
    () => state.downloads.find((d) => d.state === 'downloading') ?? null,
    [state.downloads]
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
        activeTab.isPrivate,
        state.settings.defaultPageZoom
      );
      setState((prev) => ({
        ...prev,
        tabs: [...prev.tabs, homeTab],
        activeTabId: homeTab.id
      }));
      return;
    }

    const targetHost = hostLabel(resolved);
    if (
      !isStart &&
      activeProfile.blockedWebsites.some((b) => targetHost.includes(b.toLowerCase()))
    ) {
      setBlockedNotice(`Blocked by ${activeProfile.name} profile: ${targetHost}`);
      setTimeout(() => setBlockedNotice(''), 3000);
      return;
    }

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

  const addTab = (isPrivate = false, initialUrl?: string, isGhost = false) => {
    const tab = createStartTab(
      state.activeGroupId,
      state.activeContainerId,
      isPrivate || isGhost,
      state.settings.defaultPageZoom,
      isGhost
    );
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
        const fresh = createStartTab(
          prev.activeGroupId,
          prev.activeContainerId,
          false,
          prev.settings.defaultPageZoom
        );
        return { ...prev, tabs: [fresh], activeTabId: fresh.id };
      }
      const sameScope = remaining.filter(
        (t) => t.groupId === prev.activeGroupId && t.containerId === prev.activeContainerId
      );
      if (sameScope.length === 0) {
        const fresh = createStartTab(
          prev.activeGroupId,
          prev.activeContainerId,
          false,
          prev.settings.defaultPageZoom
        );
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
      const fresh = createStartTab(
        prev.activeGroupId,
        containerId,
        false,
        prev.settings.defaultPageZoom
      );
      return {
        ...prev,
        activeContainerId: containerId,
        tabs: [...prev.tabs, fresh],
        activeTabId: fresh.id
      };
    });
  };

  const removeContainer = (containerId: string) => {
    if (containerId === 'container-main') return;
    setState((prev) => ({
      ...prev,
      containers: prev.containers.filter((c) => c.id !== containerId),
      activeContainerId: prev.activeContainerId === containerId ? 'container-main' : prev.activeContainerId,
      tabs: prev.tabs.map((t) =>
        t.containerId === containerId ? { ...t, containerId: 'container-main' } : t
      )
    }));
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
      const fresh = createStartTab(
        groupId,
        prev.activeContainerId,
        Boolean(grp?.isPrivate),
        prev.settings.defaultPageZoom
      );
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
    androidBridge?.setDesktopMode(nextDesktop, convertedUrl);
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

  const startDownload = (filename: string, url: string) => {
    const item: MobileDownloadItem = {
      id: makeId('dl'),
      filename,
      url,
      progress: 10,
      state: 'downloading',
      createdAt: Date.now()
    };
    setState((prev) => ({
      ...prev,
      downloads: [item, ...prev.downloads]
    }));
    if (state.settings.showDownloadsMenuOnStart) {
      setDownloadsOpen(true);
    }
  };

  const executeClearBrowsingData = (range: MobileClearTimeRange, opts: MobileClearOnCloseOptions) => {
    const now = Date.now();
    const cutoffMap: Record<MobileClearTimeRange, number> = {
      hour: 60 * 60 * 1000,
      day: 24 * 60 * 60 * 1000,
      week: 7 * 24 * 60 * 60 * 1000,
      month: 28 * 24 * 60 * 60 * 1000,
      all: Infinity
    };
    const cutoff = cutoffMap[range] === Infinity ? 0 : now - cutoffMap[range];
    if (opts.cookiesAndSiteData || opts.cachedImagesAndFiles) {
      androidBridge?.clearBrowsingData(opts.cookiesAndSiteData, opts.cachedImagesAndFiles);
    }
    setState((prev) => ({
      ...prev,
      history: opts.browsingHistory ? prev.history.filter((h) => h.visitedAt < cutoff) : prev.history,
      downloads: opts.downloadHistory
        ? prev.downloads.filter((d) => d.createdAt < cutoff)
        : prev.downloads,
      siteSettings: opts.sitePermissions ? {} : prev.siteSettings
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
    const list = pool
      .filter((item) => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        if (!q) return true;
        return item.title.toLowerCase().includes(q) || item.url.toLowerCase().includes(q);
      })
      .slice(0, 5);
    if (q) {
      for (const s of webSuggestions) {
        if (!seen.has(s.toLowerCase()) && list.length < 8) {
          seen.add(s.toLowerCase());
          list.push({ title: s, url: s });
        }
      }
    }
    return list;
  }, [spotlightQuery, state.bookmarks, state.history, webSuggestions]);

  const canGoBack = Boolean(activeTab && activeTab.historyIndex > 0);
  const canGoForward = Boolean(
    activeTab && activeTab.historyIndex < activeTab.history.length - 1
  );

  const tabActionTarget = tabActionsTargetId
    ? state.tabs.find((t) => t.id === tabActionsTargetId) ?? null
    : null;

  const dlPercent = activeDownload?.progress ?? 0;
  const ringRadius = 13;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dlPercent / 100);

  const startFavoriteLongPress = (bmId: string) => {
    longPressTriggeredRef.current = false;
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setEditingFavorite(false);
      setFavoriteActionTargetId(bmId);
    }, 500);
  };

  const cancelFavoriteLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const favoriteActionTarget = favoriteActionTargetId
    ? state.bookmarks.find((b) => b.id === favoriteActionTargetId) ?? null
    : null;

  const activeHiddenZones = activeSiteSettings.hiddenZones ?? [];
  const hasHiddenItems = Boolean(!activeTab?.isStartPage && activeHiddenZones.length > 0);

  const chromeBar = !state.settings.hideToolbar && (
    <div className={`mob-chrome ${state.settings.barPosition}`} style={{ position: 'relative' }}>
      {urlFocused && urlSuggestions.length > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            ...(state.settings.barPosition === 'bottom'
              ? { bottom: '100%', marginBottom: 6 }
              : { top: '100%', marginTop: 6 }),
            zIndex: 60,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 16,
            boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
            overflow: 'hidden'
          }}
        >
          {urlSuggestions.map((item) => (
            <button
              key={item.target}
              type="button"
              className="safari-menu-row"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setUrlFocused(false);
                navigateActiveTab(item.target);
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <Search size={14} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.title}
                </span>
              </span>
              {!item.isWeb && (
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', flexShrink: 0 }}>
                  {hostLabel(item.target)}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="mob-search-row">
        <button
          type="button"
          className="mob-icon-btn"
          style={
            hasHiddenItems || distractionSelectMode
              ? {
                  background: 'rgba(10, 132, 255, 0.22)',
                  color: 'var(--accent)',
                  border: '1px solid var(--accent)'
                }
              : undefined
          }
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
            onFocus={() => setUrlFocused(true)}
            onBlur={() => setTimeout(() => setUrlFocused(false), 160)}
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
          {loadProgress > 0 && loadProgress < 100 && (
            <div
              className="mob-url-progress"
              style={{ width: `${loadProgress}%` }}
            />
          )}
        </form>
        {!activeTab?.isStartPage && (
          <button
            type="button"
            className="mob-icon-btn"
            onClick={() => {
              if (androidBridge) androidBridge.reload();
              else setReloadNonce((n) => n + 1);
            }}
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
          disabled={androidBridge ? (activeTab?.isStartPage || !nativeCanGoBack) : !canGoBack}
          onClick={() => {
            if (androidBridge) androidBridge.goBack();
            else goBack();
          }}
          aria-label="Back"
        >
          <ArrowLeft size={20} />
        </button>
        <button
          type="button"
          className="mob-icon-btn"
          disabled={androidBridge ? (activeTab?.isStartPage || !nativeCanGoForward) : !canGoForward}
          onClick={() => {
            if (androidBridge) androidBridge.goForward();
            else goForward();
          }}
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
          className="dl-ring-btn"
          onClick={() => setDownloadsOpen(true)}
          aria-label="Downloads"
          title="Downloads"
        >
          <svg className="dl-ring-svg" viewBox="0 0 32 32">
            <circle
              cx="16"
              cy="16"
              r={ringRadius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="2.2"
            />
            {activeDownload && (
              <circle
                cx="16"
                cy="16"
                r={ringRadius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            )}
          </svg>
          <Download size={15} />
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
          onClick={() => setQuickMenuOpen(true)}
          aria-label="Settings"
        >
          <Settings size={20} />
        </button>
      </div>
    </div>
  );

  const wallpaperBackground = useMemo(() => {
    const preset = state.settings.wallpaperPreset ?? 'aurora';
    if (preset === 'custom' && state.settings.customWallpaperDataUrl) {
      return `url("${state.settings.customWallpaperDataUrl}") center / cover no-repeat`;
    }
    if (preset === 'aurora') {
      return 'radial-gradient(circle at 18% 18%, rgba(10, 132, 255, 0.28), transparent 48%), radial-gradient(circle at 82% 76%, rgba(48, 209, 88, 0.22), transparent 52%), var(--bg-primary)';
    }
    if (preset === 'ocean') {
      return 'linear-gradient(135deg, #071b34 0%, #0d3b66 52%, #0b0f17 100%)';
    }
    if (preset === 'sunset') {
      return 'radial-gradient(circle at 25% 20%, rgba(255, 159, 10, 0.26), transparent 50%), radial-gradient(circle at 80% 80%, rgba(191, 90, 242, 0.26), transparent 52%), var(--bg-primary)';
    }
    if (preset === 'emerald') {
      return 'radial-gradient(circle at 20% 25%, rgba(16, 185, 129, 0.28), transparent 52%), radial-gradient(circle at 85% 75%, rgba(10, 132, 255, 0.22), transparent 50%), var(--bg-primary)';
    }
    return 'var(--bg-primary)';
  }, [state.settings.wallpaperPreset, state.settings.customWallpaperDataUrl]);

  const glassAlpha = Math.max(0.2, Math.min(0.95, (state.settings.glassOpacityPct ?? 82) / 100));
  const glassCardAlpha = Math.max(0.05, Math.min(0.45, glassAlpha * 0.22));
  const glassBgCss =
    state.settings.theme === 'light'
      ? `rgba(255, 255, 255, ${glassAlpha})`
      : `rgba(21, 27, 38, ${glassAlpha})`;
  const glassCardCss =
    state.settings.theme === 'light'
      ? `rgba(255, 255, 255, ${Math.min(0.9, glassCardAlpha + 0.35)})`
      : `rgba(255, 255, 255, ${glassCardAlpha})`;

  useEffect(() => {
    const needsLock = Boolean(
      state.settings.appLockEnabled ||
        activeTab?.isPrivate ||
        activeTab?.isGhost ||
        state.settings.ghostMode
    );
    const timeoutMins = Math.max(0, state.settings.appLockTimeoutMinutes ?? 0);

    const lockScreenNow = () => {
      setUnlockPinInput('');
      setUnlockError('');
      setPrivacyLocked(true);
    };

    const win = window as unknown as {
      __onAndroidAppMinimized?: () => void;
    };
    win.__onAndroidAppMinimized = () => {
      if (!needsLock) return;
      if (timeoutMins > 0) {
        lastBackgroundAtRef.current = Date.now();
      }
      lockScreenNow();
    };

    const handleVisibilityOrBlur = () => {
      if (!needsLock) {
        lastBackgroundAtRef.current = null;
        return;
      }
      if (document.visibilityState === 'hidden') {
        if (timeoutMins === 0) {
          lockScreenNow();
        } else {
          lastBackgroundAtRef.current = Date.now();
          lockScreenNow();
        }
      } else if (document.visibilityState === 'visible') {
        if (timeoutMins > 0 && lastBackgroundAtRef.current !== null) {
          const elapsed = Date.now() - lastBackgroundAtRef.current;
          lastBackgroundAtRef.current = null;
          if (elapsed < timeoutMins * 60_000) {
            setPrivacyLocked(false);
          }
        }
      }
    };
    const handleAppClose = () => {
      try {
        const coc = state.settings.clearOnClose;
        if (coc && (coc.cookiesAndSiteData || coc.cachedImagesAndFiles)) {
          androidBridge?.clearBrowsingData(coc.cookiesAndSiteData, coc.cachedImagesAndFiles);
        }
        const cleaned: MobileAppState = {
          ...state,
          tabs: state.tabs.filter((t) => !t.isGhost),
          history: coc?.browsingHistory ? [] : state.history,
          downloads: coc?.downloadHistory ? [] : state.downloads,
          siteSettings: coc?.sitePermissions ? {} : state.siteSettings,
          settings: { ...state.settings, ghostMode: false }
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      } catch {
        // Ignore storage errors
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrBlur);
    window.addEventListener('pagehide', handleAppClose);
    window.addEventListener('beforeunload', handleAppClose);
    return () => {
      delete win.__onAndroidAppMinimized;
      document.removeEventListener('visibilitychange', handleVisibilityOrBlur);
      window.removeEventListener('pagehide', handleAppClose);
      window.removeEventListener('beforeunload', handleAppClose);
    };
  }, [state, activeTab?.isPrivate, activeTab?.isGhost]);

  useEffect(() => {
    const win = window as unknown as {
      __onAndroidPageEvent?: (ev: {
        type: string;
        url: string;
        title: string;
        canGoBack: boolean;
        canGoForward: boolean;
      }) => void;
      __onAndroidDownload?: (filename: string, url: string) => void;
    };
    win.__onAndroidPageEvent = (ev) => {
      setNativeCanGoBack(Boolean(ev.canGoBack));
      setNativeCanGoForward(Boolean(ev.canGoForward));
      if (!ev.url || ev.url === 'about:blank') return;
      setState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((t) =>
          t.id === prev.activeTabId && !t.isStartPage
            ? {
                ...t,
                url: ev.url,
                title: ev.title || hostLabel(ev.url),
                updatedAt: Date.now()
              }
            : t
        )
      }));
    };
    win.__onAndroidDownload = (filename, url) => {
      startDownload(filename || 'download', url || '');
    };
    const winSug = window as unknown as {
      __onAndroidSuggestions?: (q: string, list: string[]) => void;
      __onAndroidLoadProgress?: (progress: number) => void;
      __onAndroidSelection?: (sel: { kind: 'text' | 'image' | 'element'; text: string; mediaUrl: string }) => void;
      __onAndroidChromiumCheck?: (res: { current: string; latest?: string; error?: string }) => void;
      __onAndroidUpdateProgress?: (percent: number) => void;
      __onAndroidUpdateReady?: () => void;
      __onAndroidUpdateError?: (err: string) => void;
    };
    winSug.__onAndroidUpdateProgress = (pct) => {
      setUpdateStatus((prev) => ({
        ...prev,
        phase: 'downloading',
        progressPercent: pct
      }));
    };
    winSug.__onAndroidUpdateReady = () => {
      setUpdateStatus((prev) => ({
        ...prev,
        phase: 'downloaded',
        progressPercent: 100
      }));
    };
    winSug.__onAndroidUpdateError = (err) => {
      setUpdateStatus((prev) => ({
        ...prev,
        phase: 'error',
        error: err || 'Update failed'
      }));
    };
    winSug.__onAndroidChromiumCheck = (res) => {
      setChromiumCheckBusy(false);
      if (res.error) {
        setChromiumCheckMsg(`Check failed: ${res.error}`);
      } else if (res.latest && res.latest !== res.current) {
        setChromiumCheckMsg(`Newer Android WebView available on Play Store: Chromium ${res.latest} (Installed: ${res.current})`);
      } else {
        setChromiumCheckMsg(`Chromium ${res.current} is up to date`);
      }
    };
    winSug.__onAndroidSuggestions = (_q, list) => {
      if (Array.isArray(list)) {
        setWebSuggestions(list.filter((s): s is string => typeof s === 'string').slice(0, 6));
      }
    };
    winSug.__onAndroidLoadProgress = (p) => {
      const val = Math.max(0, Math.min(100, Number(p) || 0));
      setLoadProgress(val);
      if (val >= 100) {
        setTimeout(() => setLoadProgress(0), 280);
      }
    };
    winSug.__onAndroidSelection = (sel) => {
      if (!sel || (!sel.text?.trim() && !sel.mediaUrl?.trim())) {
        setPageSelection(null);
        setSelectionMenuExpanded(false);
        return;
      }
      setPageSelection(sel);
    };
    return () => {
      delete win.__onAndroidPageEvent;
      delete win.__onAndroidDownload;
      delete winSug.__onAndroidSuggestions;
      delete winSug.__onAndroidLoadProgress;
      delete winSug.__onAndroidSelection;
      delete winSug.__onAndroidChromiumCheck;
      delete winSug.__onAndroidUpdateProgress;
      delete winSug.__onAndroidUpdateReady;
      delete winSug.__onAndroidUpdateError;
    };
  }, []);

  useEffect(() => {
    const activeQuery = spotlightOpen ? spotlightQuery : urlFocused ? urlInput : '';
    const trimmed = activeQuery.trim();
    if (!trimmed || /^https?:\/\//i.test(trimmed)) {
      setWebSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      if (androidBridge) {
        androidBridge.fetchSuggestions(trimmed);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [androidBridge, spotlightOpen, spotlightQuery, urlFocused, urlInput]);

  const hasAnyModalOverlay =
    tabsOpen ||
    pageMenuOpen ||
    quickMenuOpen ||
    historyOpen ||
    downloadsOpen ||
    websiteSettingsOpen ||
    Boolean(tabActionsTargetId) ||
    spotlightOpen ||
    settingsOpen ||
    privacyLocked ||
    addFavoriteOpen ||
    Boolean(favoriteActionTargetId) ||
    distractionSelectMode ||
    selectionMenuExpanded ||
    clearDataOpen ||
    clearOnCloseOpen ||
    (urlFocused && urlSuggestions.length > 0);

  useEffect(() => {
    if (!androidBridge) return;
    const showNativePage = Boolean(activeTab && !activeTab.isStartPage && !hasAnyModalOverlay);
    if (!showNativePage) {
      androidBridge.setVisible(false, 0, 0);
      return;
    }
    const syncRect = () => {
      const el = viewportHostRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const topPx = Math.max(0, Math.round(rect.top));
      const bottomPx = Math.max(0, Math.round(window.innerHeight - rect.bottom));
      androidBridge.setVisible(true, topPx, bottomPx);
    };
    const raf = requestAnimationFrame(syncRect);
    return () => cancelAnimationFrame(raf);
  }, [
    androidBridge,
    activeTab?.id,
    activeTab?.isStartPage,
    hasAnyModalOverlay,
    state.settings.barPosition,
    state.settings.hideToolbar,
    isTablet,
    viewportWidth
  ]);

  useEffect(() => {
    if (!androidBridge || !activeTab || activeTab.isStartPage) return;
    androidBridge.loadUrl(activeTab.url);
  }, [androidBridge, activeTab?.id, activeTab?.url, activeTab?.isStartPage]);

  useEffect(() => {
    if (!androidBridge) return;
    androidBridge.setPrivacySettings(
      state.settings.adGhostEnabled,
      state.settings.youtubeAdBlockEnabled,
      state.settings.trackerBlocking,
      activeSiteSettings.reducePrivacyProtections
    );
  }, [
    androidBridge,
    state.settings.adGhostEnabled,
    state.settings.youtubeAdBlockEnabled,
    state.settings.trackerBlocking,
    activeSiteSettings.reducePrivacyProtections
  ]);

  useEffect(() => {
    if (!androidBridge || !activeTab || activeTab.isStartPage) return;
    androidBridge.setZoom(activeTab.zoomPercent || 100);
  }, [androidBridge, activeTab?.id, activeTab?.zoomPercent, activeTab?.isStartPage]);

  useEffect(() => {
    if (!androidBridge) return;
    androidBridge.setEdgeSwipeBack(state.settings.edgeSwipeBack ?? true);
    androidBridge.setMediaPlaybackOptions(
      state.settings.backgroundMediaPlayback ?? true,
      state.settings.pictureInPictureEnabled ?? true
    );
    const needsLock = Boolean(
      state.settings.appLockEnabled ||
        activeTab?.isPrivate ||
        activeTab?.isGhost ||
        state.settings.ghostMode
    );
    androidBridge.setPrivacyLockRequired(needsLock);
    try {
      const parsed = JSON.parse(androidBridge.getDeviceSecurityStatus());
      setDeviceSecurityStatus({
        deviceSecure: Boolean(parsed?.deviceSecure),
        biometricAvailable: Boolean(parsed?.biometricAvailable)
      });
    } catch {
      // Ignore bridge parse error
    }
  }, [
    androidBridge,
    state.settings.edgeSwipeBack,
    state.settings.backgroundMediaPlayback,
    state.settings.pictureInPictureEnabled,
    state.settings.appLockEnabled,
    activeTab?.isPrivate,
    activeTab?.isGhost,
    state.settings.ghostMode,
    settingsOpen
  ]);

  useEffect(() => {
    const win = window as unknown as {
      __handleAndroidBack?: () => boolean;
    };
    win.__handleAndroidBack = () => {
      if (clearDataOpen) { setClearDataOpen(false); return true; }
      if (clearOnCloseOpen) { setClearOnCloseOpen(false); return true; }
      if (websiteSettingsOpen) { setWebsiteSettingsOpen(false); return true; }
      if (tabActionsTargetId) { setTabActionsTargetId(null); return true; }
      if (spotlightOpen) { setSpotlightOpen(false); return true; }
      if (historyOpen) { setHistoryOpen(false); return true; }
      if (downloadsOpen) { setDownloadsOpen(false); return true; }
      if (settingsOpen) { setSettingsOpen(false); return true; }
      if (pageMenuOpen) { setPageMenuOpen(false); return true; }
      if (quickMenuOpen) { setQuickMenuOpen(false); return true; }
      if (tabsOpen) { setTabsOpen(false); return true; }
      if (activeTab && !activeTab.isStartPage) {
        if (androidBridge && nativeCanGoBack) {
          androidBridge.goBack();
          return true;
        }
        if (activeTab.historyIndex > 0) {
          goBack();
          return true;
        }
        setState((prev) => ({
          ...prev,
          tabs: prev.tabs.map((t) =>
            t.id === prev.activeTabId
              ? { ...t, isStartPage: true, url: '', title: 'New Tab', history: [], historyIndex: 0 }
              : t
          )
        }));
        return true;
      }
      return false;
    };
    return () => {
      delete win.__handleAndroidBack;
    };
  }, [
    clearDataOpen,
    clearOnCloseOpen,
    websiteSettingsOpen,
    tabActionsTargetId,
    spotlightOpen,
    historyOpen,
    downloadsOpen,
    settingsOpen,
    pageMenuOpen,
    quickMenuOpen,
    tabsOpen,
    activeTab,
    androidBridge,
    nativeCanGoBack
  ]);

  const handleBiometricUnlock = async () => {
    setUnlockError('');
    if (biometricBusy) return;
    if (androidBridge) {
      setBiometricBusy(true);
      const win = window as unknown as {
        __onAndroidBiometricResult?: (ok: boolean, err?: string) => void;
      };
      win.__onAndroidBiometricResult = (ok: boolean, err?: string) => {
        setBiometricBusy(false);
        delete win.__onAndroidBiometricResult;
        if (ok) {
          setPrivacyLocked(false);
          setUnlockPinInput('');
          setUnlockError('');
        } else {
          setUnlockError(err || 'Biometric verification failed. Enter your passcode.');
        }
      };
      androidBridge.authenticateBiometric();
      return;
    }
    try {
      if (window.PublicKeyCredential && navigator.credentials) {
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
      }
      setPrivacyLocked(false);
      setUnlockPinInput('');
    } catch {
      setUnlockError('Biometric verification failed. Enter your passcode.');
    }
  };

  const handlePinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = state.settings.appLockPin?.trim();
    if (!expected) {
      if (state.settings.appLockBiometrics && androidBridge && deviceSecurityStatus.deviceSecure) {
        void handleBiometricUnlock();
        return;
      }
      setPrivacyLocked(false);
      setUnlockPinInput('');
      return;
    }
    if (unlockPinInput === expected) {
      setPrivacyLocked(false);
      setUnlockPinInput('');
      setUnlockError('');
    } else {
      setUnlockError('Incorrect passcode.');
    }
  };

  return (
    <div
      className={`mob-shell ${isTablet ? 'is-tablet' : 'is-phone'} ${
        state.settings.highVisibilityFocusOutline ? 'high-focus' : ''
      } ${state.settings.reduceMotion || !state.settings.playAllAnimations ? 'reduce-motion' : ''} ${
        privacyLocked ? 'is-privacy-blurred' : ''
      }`}
      onTouchStart={(e) => {
        if (!(state.settings.edgeSwipeBack ?? true) || privacyLocked) return;
        const t = e.touches[0];
        if (t && t.clientX <= 32) {
          edgeTouchStartRef.current = { x: t.clientX, y: t.clientY };
        } else {
          edgeTouchStartRef.current = null;
        }
      }}
      onTouchEnd={(e) => {
        const start = edgeTouchStartRef.current;
        edgeTouchStartRef.current = null;
        if (!start || !(state.settings.edgeSwipeBack ?? true) || privacyLocked) return;
        const t = e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - start.x;
        const dy = Math.abs(t.clientY - start.y);
        if (dx > 68 && dy < 56) {
          const win = window as unknown as { __handleAndroidBack?: () => boolean };
          win.__handleAndroidBack?.();
        }
      }}
      data-theme={state.settings.theme}
      style={{
        fontSize: state.settings.fontSize,
        background: wallpaperBackground,
        ['--glass-blur' as string]: `${state.settings.glassBlurPx ?? 20}px`,
        ['--bg-glass' as string]: glassBgCss,
        ['--bg-card' as string]: glassCardCss
      }}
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

      {blockedNotice && (
        <div
          style={{
            padding: '8px 14px',
            background: 'rgba(255, 69, 58, 0.2)',
            color: '#ffd1ce',
            fontSize: 12.5,
            fontWeight: 600,
            textAlign: 'center'
          }}
        >
          {blockedNotice}
        </div>
      )}

      <main className="mob-viewport">
        {activeTab?.isStartPage ? (
          <div className="mob-start-scroll">
            <div className="mob-hero">
              <div className="mob-hero-brand">
                <DotBrandIcon size={40} />
                <div className="mob-hero-title">.BROWSER</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`mob-pill ${activeTab.isPrivate && !activeTab.isGhost ? 'private-active' : ''}`}
                  onClick={() => addTab(true, undefined, false)}
                >
                  <EyeOff size={14} />
                  Private
                </button>
                <button
                  type="button"
                  className={`mob-pill ${activeTab.isGhost || state.settings.ghostMode ? 'private-active' : ''}`}
                  onClick={() => addTab(true, undefined, true)}
                >
                  Ghost
                </button>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  FAVORITES
                </span>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <span>{state.settings.showFavoritesOnHome ? 'On' : 'Off'}</span>
                  <input
                    type="checkbox"
                    checked={state.settings.showFavoritesOnHome}
                    onChange={(e) => updateSettings({ showFavoritesOnHome: e.target.checked })}
                  />
                </label>
              </div>
              {state.settings.showFavoritesOnHome && (
                <div className="mob-shortcuts-grid">
                  {favorites.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      className="mob-shortcut-tile"
                      onPointerDown={() => startFavoriteLongPress(bm.id)}
                      onPointerUp={cancelFavoriteLongPress}
                      onPointerLeave={cancelFavoriteLongPress}
                      onPointerCancel={cancelFavoriteLongPress}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setEditingFavorite(false);
                        setFavoriteActionTargetId(bm.id);
                      }}
                      onClick={() => {
                        if (longPressTriggeredRef.current) {
                          longPressTriggeredRef.current = false;
                          return;
                        }
                        navigateActiveTab(bm.url);
                      }}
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
                      setNewBookmarkTitle('');
                      setNewBookmarkUrl('');
                      setAddFavoriteOpen(true);
                    }}
                  >
                    <div className="mob-shortcut-badge">
                      <Plus size={18} />
                    </div>
                    <span className="mob-shortcut-label">Add</span>
                  </button>
                </div>
              )}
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
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: state.settings.showRecentsOnHome ? 6 : 0 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    RECENT
                  </span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <span>{state.settings.showRecentsOnHome ? 'On' : 'Off'}</span>
                    <input
                      type="checkbox"
                      checked={state.settings.showRecentsOnHome}
                      onChange={(e) => updateSettings({ showRecentsOnHome: e.target.checked })}
                    />
                  </label>
                </div>
                {state.settings.showRecentsOnHome && (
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
                )}
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="mob-web-banner">
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeTab?.hideDistractions ? 'Distractions Hidden • ' : ''}
                {activeTab?.isDesktopSite ? 'Desktop Site • ' : ''}
                {activeSiteSettings.reducePrivacyProtections ? 'Reduced Privacy • ' : ''}
                {hostLabel(activeTab?.url || '')}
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
                {!androidBridge && (
                  <button
                    type="button"
                    className="mob-pill primary"
                    style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                    onClick={() => activeTab && window.open(activeTab.url, '_blank', 'noopener,noreferrer')}
                  >
                    <ExternalLink size={12} />
                    External
                  </button>
                )}
              </div>
            </div>
            <div ref={viewportHostRef} className="mob-iframe-wrap">
              {!androidBridge && (
                <iframe
                  key={`${activeTab?.id}-${activeTab?.url}-${reloadNonce}`}
                  src={activeTab?.url}
                  title={activeTab?.title ?? 'Web Page'}
                  className="mob-iframe"
                  style={{
                    transform: `scale(${(activeTab?.zoomPercent || 100) / 100})`,
                    width: `${10000 / (activeTab?.zoomPercent || 100)}%`,
                    height: `${10000 / (activeTab?.zoomPercent || 100)}%`
                  }}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                />
              )}
              {/* Committed hidden distraction masks */}
              {!distractionSelectMode &&
                activeHiddenZones.map((zoneId) => {
                  const zone = DISTRACTION_ZONES.find((z) => z.id === zoneId);
                  if (!zone) return null;
                  return (
                    <div
                      key={zone.id}
                      style={{
                        position: 'absolute',
                        ...zone.style,
                        background: 'var(--bg-primary)',
                        opacity: 0.96,
                        pointerEvents: 'none',
                        zIndex: 5
                      }}
                    />
                  );
                })}
              {/* Interactive multi-select distraction picker */}
              {distractionSelectMode && (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      zIndex: 30,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 10px 6px 14px',
                      borderRadius: 999,
                      background: 'rgba(18, 22, 34, 0.94)',
                      color: '#fff',
                      fontSize: 12,
                      border: '1px solid rgba(255,255,255,0.22)',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <span>Select items ({pendingHiddenZones.length})</span>
                    <button
                      type="button"
                      className="mob-pill primary"
                      style={{ height: 26, padding: '0 10px', fontSize: 11.5 }}
                      onClick={() => {
                        if (activeHost) {
                          updateSiteSettings(activeHost, { hiddenZones: pendingHiddenZones });
                        }
                        setDistractionSelectMode(false);
                      }}
                    >
                      ✓ Done
                    </button>
                    <button
                      type="button"
                      className="mob-pill"
                      style={{ height: 26, padding: '0 10px', fontSize: 11.5, color: '#ff6961' }}
                      onClick={() => {
                        setPendingHiddenZones([]);
                        setDistractionSelectMode(false);
                      }}
                    >
                      ✕ Cancel
                    </button>
                  </div>
                  {DISTRACTION_ZONES.map((zone) => {
                    const selected = pendingHiddenZones.includes(zone.id);
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() =>
                          setPendingHiddenZones((prev) =>
                            prev.includes(zone.id)
                              ? prev.filter((id) => id !== zone.id)
                              : [...prev, zone.id]
                          )
                        }
                        style={{
                          position: 'absolute',
                          ...zone.style,
                          zIndex: 15,
                          border: selected ? '2px solid var(--accent)' : '2px dashed rgba(10,132,255,0.7)',
                          background: selected ? 'rgba(11, 15, 23, 0.92)' : 'rgba(10, 132, 255, 0.14)',
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {selected ? `Hidden: ${zone.label}` : `Tap to hide: ${zone.label}`}
                      </button>
                    );
                  })}
                </>
              )}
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

      {/* Settings Icon Quick Menu (with History & ... Page Menu) */}
      {quickMenuOpen && (
        <div className="mob-overlay" onClick={() => setQuickMenuOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Menu</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setQuickMenuOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <div className="safari-menu-group">
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setPageMenuOpen(true);
                  }}
                >
                  <span>Page &amp; Website Options (...)</span>
                  <MoreHorizontal size={18} style={{ color: 'var(--accent)' }} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setHistoryOpen(true);
                  }}
                >
                  <span>History ({state.history.length})</span>
                  <History size={18} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setTabsOpen(true);
                  }}
                >
                  <span>Tabs &amp; Containers ({containerTabs.length})</span>
                  <FolderInput size={18} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setDownloadsOpen(true);
                  }}
                >
                  <span>Downloads ({state.downloads.length})</span>
                  <Download size={18} />
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                >
                  <span>All Settings</span>
                  <Settings size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Sheet */}
      {historyOpen && (
        <div className="mob-overlay" onClick={() => setHistoryOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>History ({state.history.length})</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="mob-pill"
                  onClick={() => setState((prev) => ({ ...prev, history: [] }))}
                >
                  <Trash2 size={13} /> Clear
                </button>
                <button type="button" className="mob-icon-btn neutral" onClick={() => setHistoryOpen(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="mob-sheet-body">
              {state.history.length === 0 ? (
                <div className="mob-card" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  No browsing history yet.
                </div>
              ) : (
                <div className="safari-menu-group">
                  {state.history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className="safari-menu-row"
                      onClick={() => {
                        navigateActiveTab(h.url);
                        setHistoryOpen(false);
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {h.title}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {h.url}
                        </div>
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)', flexShrink: 0 }}>
                        {new Date(h.visitedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Downloads Sheet */}
      {downloadsOpen && (
        <div className="mob-overlay" onClick={() => setDownloadsOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Downloads</span>
              <div style={{ display: 'flex', gap: 8 }}>
                {!activeTab?.isStartPage && activeTab && (
                  <button
                    type="button"
                    className="mob-pill primary"
                    onClick={() => startDownload(`${activeHost || 'page'}.html`, activeTab.url)}
                  >
                    Save Page
                  </button>
                )}
                <button
                  type="button"
                  className="mob-pill"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      downloads: prev.downloads.filter((d) => d.state === 'downloading')
                    }))
                  }
                >
                  Clear
                </button>
                <button type="button" className="mob-icon-btn neutral" onClick={() => setDownloadsOpen(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="mob-sheet-body">
              {state.downloads.length === 0 ? (
                <div className="mob-card" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  No downloads yet. Open any page and tap <strong>Save Page</strong> to download.
                </div>
              ) : (
                state.downloads.map((dl) => (
                  <div
                    key={dl.id}
                    className="mob-card"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {dl.filename}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {dl.state === 'downloading' ? `Downloading ${dl.progress}%` : 'Completed'}
                      </div>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: dl.state === 'completed' ? 'var(--shield-green)' : 'var(--accent)' }}>
                      {dl.progress}%
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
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
              <div className="safari-menu-group">
                <div className="safari-menu-row" style={{ cursor: 'default' }}>
                  <span>Page Zoom</span>
                  <div className="safari-zoom-pill">
                    <button type="button" className="safari-zoom-btn" onClick={() => changePageZoom(-10)}>
                      A-
                    </button>
                    <span style={{ padding: '0 8px', fontSize: 13, fontWeight: 700 }}>
                      {activeTab?.zoomPercent ?? 100}%
                    </span>
                    <button type="button" className="safari-zoom-btn" onClick={() => changePageZoom(10)}>
                      A+
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="safari-menu-row"
                  disabled={!activeTab || activeTab.isStartPage}
                  onClick={() => {
                    setPageMenuOpen(false);
                    if (androidBridge) {
                      androidBridge.startHideDistractions();
                    } else {
                      setPendingHiddenZones([...activeHiddenZones]);
                      setDistractionSelectMode(true);
                    }
                  }}
                >
                  <span>Hide Distracting Items</span>
                  <span style={{ color: distractionSelectMode ? 'var(--accent)' : 'var(--text-secondary)' }}>
                    Select
                  </span>
                </button>
                {hasHiddenItems && (
                  <button
                    type="button"
                    className="safari-menu-row"
                    style={{
                      color: 'var(--accent)',
                      fontWeight: 700,
                      background: 'rgba(10, 132, 255, 0.12)'
                    }}
                    onClick={() => {
                      if (activeHost) updateSiteSettings(activeHost, { hiddenZones: [] });
                      setPageMenuOpen(false);
                    }}
                  >
                    <span>Show Hidden Items ({activeHiddenZones.length})</span>
                    <RotateCw size={16} />
                  </button>
                )}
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
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ShieldAlert
                      size={17}
                      style={{
                        color: activeSiteSettings.reducePrivacyProtections
                          ? 'var(--warning)'
                          : 'var(--text-secondary)'
                      }}
                    />
                    <span>Reduce Privacy Protections</span>
                  </span>
                  <span
                    style={{
                      color: activeSiteSettings.reducePrivacyProtections
                        ? 'var(--warning)'
                        : 'var(--text-secondary)',
                      fontWeight: activeSiteSettings.reducePrivacyProtections ? 700 : 500
                    }}
                  >
                    {activeSiteSettings.reducePrivacyProtections ? 'On' : 'Off'}
                  </span>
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
                  <span>Use Reader Automatically</span>
                  <input
                    type="checkbox"
                    checked={activeSiteSettings.useReaderAutomatically}
                    onChange={(e) =>
                      updateSiteSettings(activeHost, { useReaderAutomatically: e.target.checked })
                    }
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
                <div className="safari-menu-row">
                  <span>Open Links in Profile</span>
                  <select
                    value={activeSiteSettings.openLinksInProfileId}
                    onChange={(e) =>
                      updateSiteSettings(activeHost, { openLinksInProfileId: e.target.value })
                    }
                    style={{
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 8,
                      padding: '4px 8px'
                    }}
                  >
                    <option value="">Current ({activeProfile.name})</option>
                    {state.profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', paddingLeft: 4 }}>
                WEBSITE DEVICE ACCESS
              </div>
              <div className="safari-menu-group">
                {(
                  [
                    ['camera', 'Camera'],
                    ['microphone', 'Microphone'],
                    ['location', 'Location'],
                    ['notifications', 'Notifications'],
                    ['popups', 'Pop-ups']
                  ] as const
                ).map(([perm, label]) => (
                  <label key={perm} className="safari-menu-row">
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={activeSiteSettings[perm]}
                      onChange={(e) =>
                        updateSiteSettings(activeHost, { [perm]: e.target.checked })
                      }
                    />
                  </label>
                ))}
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
                  if (androidBridge && activeTab && !activeTab.isStartPage) {
                    androidBridge.findOnPage(spotlightQuery);
                  } else {
                    addTab(false, spotlightQuery);
                    setSpotlightOpen(false);
                  }
                }}
              >
                <Search size={16} style={{ color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  autoFocus
                  className="mob-url-input"
                  value={spotlightQuery}
                  onChange={(e) => {
                    setSpotlightQuery(e.target.value);
                    if (androidBridge && activeTab && !activeTab.isStartPage) {
                      androidBridge.findOnPage(e.target.value);
                    }
                  }}
                  placeholder="Find on page, search web, or open URL..."
                />
              </form>
              {androidBridge && activeTab && !activeTab.isStartPage && spotlightQuery.trim() && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="mob-pill"
                    onClick={() => androidBridge.findNext(false)}
                  >
                    Previous Match
                  </button>
                  <button
                    type="button"
                    className="mob-pill primary"
                    onClick={() => androidBridge.findNext(true)}
                  >
                    Next Match
                  </button>
                  <button
                    type="button"
                    className="mob-pill"
                    onClick={() => {
                      addTab(false, spotlightQuery);
                      setSpotlightOpen(false);
                    }}
                  >
                    Search in New Tab
                  </button>
                </div>
              )}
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
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="mob-pill" onClick={() => addTab(true, undefined, false)}>
                  <EyeOff size={14} /> Private
                </button>
                <button type="button" className="mob-pill" onClick={() => addTab(true, undefined, true)}>
                  Ghost
                </button>
                <button type="button" className="mob-pill primary" onClick={() => addTab(false)}>
                  <Plus size={14} /> New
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

      {/* Settings Sheet */}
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
                  ['profiles', 'Profiles & Containers'],
                  ['passwords', 'Passwords & Autofill'],
                  ['privacy', 'Privacy'],
                  ['downloads', 'Downloads'],
                  ['accessibility', 'Accessibility'],
                  ['library', 'Library'],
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
                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Clear browsing data</div>
                    <div className="mob-setting-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Clear browsing data now</span>
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => setClearDataOpen(true)}
                      >
                        Choose what to clear
                      </button>
                    </div>
                    <button
                      type="button"
                      className="safari-menu-row"
                      style={{ padding: '8px 2px', borderBottom: 'none' }}
                      onClick={() => setClearOnCloseOpen(true)}
                    >
                      <span style={{ fontSize: 13 }}>Choose what to clear every time you close the browser</span>
                      <span>&gt;</span>
                    </button>
                  </div>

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

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Clear browsing data</div>
                    <div className="mob-setting-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Clear browsing data now</span>
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => setClearDataOpen(true)}
                      >
                        Choose what to clear
                      </button>
                    </div>
                    <button
                      type="button"
                      className="safari-menu-row"
                      style={{ padding: '8px 2px', borderBottom: 'none' }}
                      onClick={() => setClearOnCloseOpen(true)}
                    >
                      <span style={{ fontSize: 13 }}>Choose what to clear every time you close the browser</span>
                      <span>&gt;</span>
                    </button>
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

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Clear browsing data</div>
                    <div className="mob-setting-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Clear browsing data now</span>
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => setClearDataOpen(true)}
                      >
                        Choose what to clear
                      </button>
                    </div>
                    <button
                      type="button"
                      className="safari-menu-row"
                      style={{ padding: '8px 2px', borderBottom: 'none' }}
                      onClick={() => setClearOnCloseOpen(true)}
                    >
                      <span style={{ fontSize: 13 }}>Choose what to clear every time you close the browser</span>
                      <span>&gt;</span>
                    </button>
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
                      <span>Background Video &amp; Audio Playback</span>
                      <input
                        type="checkbox"
                        checked={state.settings.backgroundMediaPlayback ?? true}
                        onChange={(e) =>
                          updateSettings({ backgroundMediaPlayback: e.target.checked })
                        }
                      />
                    </label>
                    <label className="mob-setting-row">
                      <span>Picture-in-Picture (PiP) Mode</span>
                      <input
                        type="checkbox"
                        checked={state.settings.pictureInPictureEnabled ?? true}
                        onChange={(e) =>
                          updateSettings({ pictureInPictureEnabled: e.target.checked })
                        }
                      />
                    </label>
                    <label className="mob-setting-row">
                      <span>Show Favorites on Home Page</span>
                      <input
                        type="checkbox"
                        checked={state.settings.showFavoritesOnHome}
                        onChange={(e) => updateSettings({ showFavoritesOnHome: e.target.checked })}
                      />
                    </label>
                    <label className="mob-setting-row">
                      <span>Show Recents on Home Page</span>
                      <input
                        type="checkbox"
                        checked={state.settings.showRecentsOnHome}
                        onChange={(e) => updateSettings({ showRecentsOnHome: e.target.checked })}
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

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      Background Wallpaper &amp; Glassy Effect
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['none', 'None'],
                          ['aurora', 'Aurora'],
                          ['ocean', 'Ocean'],
                          ['sunset', 'Sunset'],
                          ['emerald', 'Emerald']
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          className={`mob-pill ${state.settings.wallpaperPreset === id ? 'primary' : ''}`}
                          onClick={() => updateSettings({ wallpaperPreset: id })}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <label className="mob-pill" style={{ cursor: 'pointer' }}>
                        Upload Custom Wallpaper
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                updateSettings({
                                  wallpaperPreset: 'custom',
                                  customWallpaperDataUrl: reader.result
                                });
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {state.settings.customWallpaperDataUrl && (
                        <button
                          type="button"
                          className="mob-pill"
                          onClick={() =>
                            updateSettings({
                              wallpaperPreset: 'aurora',
                              customWallpaperDataUrl: undefined
                            })
                          }
                        >
                          Clear Custom
                        </button>
                      )}
                    </div>
                    <div className="mob-setting-row">
                      <span>Glass Blur ({state.settings.glassBlurPx ?? 20}px)</span>
                      <input
                        type="range"
                        min={0}
                        max={32}
                        value={state.settings.glassBlurPx ?? 20}
                        onChange={(e) => updateSettings({ glassBlurPx: Number(e.target.value) })}
                      />
                    </div>
                    <div className="mob-setting-row">
                      <span>Glass Opacity ({state.settings.glassOpacityPct ?? 82}%)</span>
                      <input
                        type="range"
                        min={20}
                        max={95}
                        value={state.settings.glassOpacityPct ?? 82}
                        onChange={(e) => updateSettings({ glassOpacityPct: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </>
              )}

              {settingsTab === 'profiles' && (
                <>
                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      Profiles (Active: {activeProfile.name})
                    </div>
                    {state.profiles.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '6px 0',
                          borderBottom: '1px solid var(--border-subtle)'
                        }}
                      >
                        <button
                          type="button"
                          className={`mob-pill ${p.id === activeProfile.id ? 'primary' : ''}`}
                          onClick={() => updateSettings({ activeProfileId: p.id })}
                        >
                          <User size={13} /> {p.name} {p.lockEnabled ? '🔒' : ''}
                        </button>
                        {state.profiles.length > 1 && (
                          <button
                            type="button"
                            className="mob-pill"
                            style={{ color: 'var(--danger)' }}
                            onClick={() => {
                              if (p.lockEnabled) {
                                setRemoveProfileTargetId(p.id);
                                setRemoveProfilePinInput('');
                                setRemoveProfileErr('');
                              } else {
                                setState((prev) => {
                                  const remaining = prev.profiles.filter((x) => x.id !== p.id);
                                  return {
                                    ...prev,
                                    profiles: remaining,
                                    settings: {
                                      ...prev.settings,
                                      activeProfileId:
                                        prev.settings.activeProfileId === p.id
                                          ? remaining[0].id
                                          : prev.settings.activeProfileId
                                    }
                                  };
                                });
                              }
                            }}
                          >
                            <Trash2 size={13} /> Remove Profile
                          </button>
                        )}
                      </div>
                    ))}

                    {removeProfileTargetId && (
                      <div className="mob-card" style={{ background: 'rgba(255,69,58,0.12)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                          Enter Profile Password/PIN to Remove
                        </div>
                        <input
                          type="password"
                          placeholder="PIN / Password"
                          value={removeProfilePinInput}
                          onChange={(e) => setRemoveProfilePinInput(e.target.value)}
                          className="mob-url-form"
                          style={{ color: 'var(--text-primary)' }}
                        />
                        {removeProfileErr && (
                          <div style={{ fontSize: 12, color: 'var(--danger)' }}>{removeProfileErr}</div>
                        )}
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="mob-pill primary"
                            onClick={() => {
                              const target = state.profiles.find((x) => x.id === removeProfileTargetId);
                              if (!target) return;
                              if (removeProfilePinInput !== (target.lockPin || '')) {
                                setRemoveProfileErr('Incorrect PIN/Password.');
                                return;
                              }
                              setState((prev) => {
                                const remaining = prev.profiles.filter((x) => x.id !== target.id);
                                return {
                                  ...prev,
                                  profiles: remaining,
                                  settings: {
                                    ...prev.settings,
                                    activeProfileId:
                                      prev.settings.activeProfileId === target.id
                                        ? remaining[0].id
                                        : prev.settings.activeProfileId
                                  }
                                };
                              });
                              setRemoveProfileTargetId(null);
                            }}
                          >
                            Confirm Remove
                          </button>
                          <button
                            type="button"
                            className="mob-pill"
                            onClick={() => setRemoveProfileTargetId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                      <input
                        type="text"
                        placeholder="New profile name"
                        value={newProfileName}
                        onChange={(e) => setNewProfileName(e.target.value)}
                        className="mob-url-form"
                        style={{ color: 'var(--text-primary)' }}
                      />
                      <input
                        type="password"
                        placeholder="Optional PIN/Password lock"
                        value={newProfilePin}
                        onChange={(e) => setNewProfilePin(e.target.value)}
                        className="mob-url-form"
                        style={{ color: 'var(--text-primary)' }}
                      />
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => {
                          if (!newProfileName.trim()) return;
                          const created = {
                            id: makeId('prof'),
                            name: newProfileName.trim(),
                            color: '#0a84ff',
                            lockEnabled: Boolean(newProfilePin.trim()),
                            lockPin: newProfilePin.trim() || undefined,
                            blockedWebsites: []
                          };
                          setState((prev) => ({
                            ...prev,
                            profiles: [...prev.profiles, created],
                            settings: { ...prev.settings, activeProfileId: created.id }
                          }));
                          setNewProfileName('');
                          setNewProfilePin('');
                        }}
                      >
                        Create Profile
                      </button>
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6 }}>
                      Profile Security • Blocked Websites ({activeProfile.blockedWebsites.length})
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        placeholder="Block domain (e.g. example.com)"
                        value={blockedSiteInput}
                        onChange={(e) => setBlockedSiteInput(e.target.value)}
                        className="mob-url-form"
                        style={{ color: 'var(--text-primary)' }}
                      />
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => {
                          const domain = blockedSiteInput.trim().toLowerCase();
                          if (!domain) return;
                          setState((prev) => ({
                            ...prev,
                            profiles: prev.profiles.map((p) =>
                              p.id === activeProfile.id
                                ? { ...p, blockedWebsites: [...new Set([...p.blockedWebsites, domain])] }
                                : p
                            )
                          }));
                          setBlockedSiteInput('');
                        }}
                      >
                        Block
                      </button>
                    </div>
                    {activeProfile.blockedWebsites.map((site) => (
                      <div key={site} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 12.5 }}>{site}</span>
                        <button
                          type="button"
                          className="mob-icon-btn neutral"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              profiles: prev.profiles.map((p) =>
                                p.id === activeProfile.id
                                  ? { ...p, blockedWebsites: p.blockedWebsites.filter((x) => x !== site) }
                                  : p
                              )
                            }))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      Containers (Active: {activeContainer.name})
                    </div>
                    {state.containers.map((c) => (
                      <div
                        key={c.id}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                      >
                        <button
                          type="button"
                          className={`mob-pill ${c.id === activeContainer.id ? 'primary' : ''}`}
                          onClick={() => switchContainer(c.id)}
                        >
                          {c.name} {c.autoShutMinutes ? `(${c.autoShutMinutes}m)` : ''}
                        </button>
                        {c.id !== 'container-main' && (
                          <button
                            type="button"
                            className="mob-icon-btn neutral"
                            style={{ color: 'var(--danger)' }}
                            onClick={() => removeContainer(c.id)}
                            aria-label={`Remove ${c.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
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
                          const created = {
                            id: makeId('cont'),
                            name: newContainerName.trim(),
                            color: '#30d158',
                            autoShutMinutes: null
                          };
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

              {settingsTab === 'passwords' && (
                <>
                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Clear browsing data</div>
                    <div className="mob-setting-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Clear browsing data now</span>
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => setClearDataOpen(true)}
                      >
                        Choose what to clear
                      </button>
                    </div>
                    <button
                      type="button"
                      className="safari-menu-row"
                      style={{ padding: '8px 2px', borderBottom: 'none' }}
                      onClick={() => setClearOnCloseOpen(true)}
                    >
                      <span style={{ fontSize: 13 }}>Choose what to clear every time you close the browser</span>
                      <span>&gt;</span>
                    </button>
                  </div>

                  <div className="mob-card">
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
                      Passwords &amp; Autofill
                    </div>
                    <label className="mob-setting-row">
                      <span>Auto-fill Credentials</span>
                      <input
                        type="checkbox"
                        checked={state.settings.autoFillCredentials}
                        onChange={(e) => updateSettings({ autoFillCredentials: e.target.checked })}
                      />
                    </label>
                    <label className="mob-setting-row">
                      <span>Ask to Save Passwords</span>
                      <input
                        type="checkbox"
                        checked={state.settings.askToSavePasswords}
                        onChange={(e) => updateSettings({ askToSavePasswords: e.target.checked })}
                      />
                    </label>
                    <label className="mob-setting-row">
                      <span>Show Reveal Password Button</span>
                      <input
                        type="checkbox"
                        checked={state.settings.showRevealPasswordButton}
                        onChange={(e) => updateSettings({ showRevealPasswordButton: e.target.checked })}
                      />
                    </label>
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <KeyRound size={15} /> Saved Passwords ({state.passwords.length})
                    </div>
                    <input
                      type="text"
                      placeholder="Website (e.g. github.com)"
                      value={pwdOrigin}
                      onChange={(e) => setPwdOrigin(e.target.value)}
                      className="mob-url-form"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <input
                      type="text"
                      placeholder="Username / Email"
                      value={pwdUser}
                      onChange={(e) => setPwdUser(e.target.value)}
                      className="mob-url-form"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <input
                      type="password"
                      placeholder="Password"
                      value={pwdPass}
                      onChange={(e) => setPwdPass(e.target.value)}
                      className="mob-url-form"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <button
                      type="button"
                      className="mob-pill primary"
                      onClick={() => {
                        if (!pwdOrigin.trim() || !pwdUser.trim() || !pwdPass.trim()) return;
                        setState((prev) => ({
                          ...prev,
                          passwords: [
                            {
                              id: makeId('pwd'),
                              origin: pwdOrigin.trim(),
                              username: pwdUser.trim(),
                              password: pwdPass,
                              createdAt: Date.now()
                            },
                            ...prev.passwords
                          ]
                        }));
                        setPwdOrigin('');
                        setPwdUser('');
                        setPwdPass('');
                      }}
                    >
                      Save Password
                    </button>
                    {state.passwords.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{item.origin}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                            {item.username} • {revealedPwdIds[item.id] ? item.password : '••••••••'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {state.settings.showRevealPasswordButton && (
                            <button
                              type="button"
                              className="mob-icon-btn neutral"
                              onClick={() =>
                                setRevealedPwdIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                              }
                            >
                              {revealedPwdIds[item.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                          )}
                          <button
                            type="button"
                            className="mob-icon-btn neutral"
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                passwords: prev.passwords.filter((x) => x.id !== item.id)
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
                      Autofill Addresses &amp; Payments ({state.autofill.length})
                    </div>
                    <div className="mob-segmented">
                      <button
                        type="button"
                        className={`mob-seg-btn ${afKind === 'address' ? 'active' : ''}`}
                        onClick={() => setAfKind('address')}
                      >
                        Address
                      </button>
                      <button
                        type="button"
                        className={`mob-seg-btn ${afKind === 'payment' ? 'active' : ''}`}
                        onClick={() => setAfKind('payment')}
                      >
                        Payment
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder={afKind === 'address' ? 'Label (e.g. Home)' : 'Card Label (e.g. Visa)'}
                      value={afLabel}
                      onChange={(e) => setAfLabel(e.target.value)}
                      className="mob-url-form"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <input
                      type="text"
                      placeholder={afKind === 'address' ? 'Full Address' : 'Last 4 digits / Expiry'}
                      value={afDetail}
                      onChange={(e) => setAfDetail(e.target.value)}
                      className="mob-url-form"
                      style={{ color: 'var(--text-primary)' }}
                    />
                    <button
                      type="button"
                      className="mob-pill primary"
                      onClick={() => {
                        if (!afLabel.trim() || !afDetail.trim()) return;
                        setState((prev) => ({
                          ...prev,
                          autofill: [
                            { id: makeId('af'), kind: afKind, label: afLabel.trim(), detail: afDetail.trim() },
                            ...prev.autofill
                          ]
                        }));
                        setAfLabel('');
                        setAfDetail('');
                      }}
                    >
                      Save {afKind === 'address' ? 'Address' : 'Payment'}
                    </button>
                    {state.autofill.map((af) => (
                      <div key={af.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{af.label} ({af.kind})</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{af.detail}</div>
                        </div>
                        <button
                          type="button"
                          className="mob-icon-btn neutral"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              autofill: prev.autofill.filter((x) => x.id !== af.id)
                            }))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {settingsTab === 'privacy' && (
                <>
                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      App Security &amp; Biometrics
                    </div>
                    <label className="mob-setting-row">
                      <span>Enable Biometrics / PIN to Lock App</span>
                      <input
                        type="checkbox"
                        checked={state.settings.appLockEnabled && Boolean(state.settings.appLockPin?.trim() || deviceSecurityStatus.deviceSecure)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            const hasCredential = Boolean(
                              state.settings.appLockPin?.trim() || deviceSecurityStatus.deviceSecure
                            );
                            if (!hasCredential) {
                              setAppPinSavedMsg('');
                              setAppPinErrorMsg('Please set a PIN / Passcode first (mandatory when no device lock is set).');
                              appPinInputRef.current?.focus();
                              return;
                            }
                          }
                          setAppPinErrorMsg('');
                          updateSettings({ appLockEnabled: e.target.checked });
                        }}
                      />
                    </label>
                    <label className="mob-setting-row">
                      <span>Use Biometrics (Face / Fingerprint)</span>
                      <input
                        type="checkbox"
                        checked={state.settings.appLockBiometrics && Boolean(state.settings.appLockPin?.trim() || deviceSecurityStatus.deviceSecure)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            const hasCredential = Boolean(
                              state.settings.appLockPin?.trim() || deviceSecurityStatus.deviceSecure
                            );
                            if (!hasCredential) {
                              setAppPinSavedMsg('');
                              setAppPinErrorMsg('Please set a PIN / Passcode first (no device biometrics/lock detected).');
                              appPinInputRef.current?.focus();
                              return;
                            }
                          }
                          setAppPinErrorMsg('');
                          updateSettings({
                            appLockBiometrics: e.target.checked,
                            ...(e.target.checked ? { appLockEnabled: true } : {})
                          });
                        }}
                      />
                    </label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        ref={appPinInputRef}
                        type="password"
                        placeholder={state.settings.appLockPin ? 'Change PIN / Passcode' : 'Set PIN / Passcode (Required)'}
                        value={appPinDraft}
                        onChange={(e) => {
                          setAppPinDraft(e.target.value);
                          if (appPinErrorMsg) setAppPinErrorMsg('');
                        }}
                        className="mob-url-form"
                        style={{
                          color: 'var(--text-primary)',
                          border: appPinErrorMsg ? '1px solid var(--danger)' : undefined
                        }}
                      />
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => {
                          if (!appPinDraft.trim()) {
                            setAppPinSavedMsg('');
                            setAppPinErrorMsg('Please enter a PIN / Passcode to save.');
                            appPinInputRef.current?.focus();
                            return;
                          }
                          setAppPinErrorMsg('');
                          updateSettings({ appLockPin: appPinDraft.trim() });
                          setAppPinDraft('');
                          setAppPinSavedMsg('Passcode saved. You can now enable App Lock.');
                          setTimeout(() => setAppPinSavedMsg(''), 2500);
                        }}
                      >
                        Save
                      </button>
                    </div>
                    {appPinErrorMsg && (
                      <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 600 }}>
                        {appPinErrorMsg}
                      </div>
                    )}
                    {appPinSavedMsg && (
                      <div style={{ fontSize: 12, color: 'var(--shield-green)', fontWeight: 600 }}>
                        {appPinSavedMsg}
                      </div>
                    )}
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      {deviceSecurityStatus.deviceSecure
                        ? deviceSecurityStatus.biometricAvailable
                          ? 'Synced with Android Biometrics & Device Lock'
                          : 'Synced with Android Device PIN / Pattern'
                        : 'Using in-app passcode (no Android screen lock detected)'}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>Auto-Lock After</span>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {[
                          { label: 'Immediately', mins: 0 },
                          { label: '1 min', mins: 1 },
                          { label: '2 min', mins: 2 },
                          { label: '5 min', mins: 5 }
                        ].map((opt) => {
                          const active = (state.settings.appLockTimeoutMinutes ?? 0) === opt.mins;
                          return (
                            <button
                              key={opt.mins}
                              type="button"
                              className={`mob-pill ${active ? 'primary' : ''}`}
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              onClick={() => updateSettings({ appLockTimeoutMinutes: opt.mins })}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          className={`mob-pill ${
                            ![0, 1, 2, 5].includes(state.settings.appLockTimeoutMinutes ?? 0) ? 'primary' : ''
                          }`}
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => {
                            const parsed = Math.max(1, Number(customLockMinsDraft) || 10);
                            updateSettings({ appLockTimeoutMinutes: parsed });
                          }}
                        >
                          Custom
                        </button>
                      </div>
                      {![0, 1, 2, 5].includes(state.settings.appLockTimeoutMinutes ?? 0) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="number"
                            min={1}
                            max={1440}
                            value={customLockMinsDraft}
                            onChange={(e) => setCustomLockMinsDraft(e.target.value)}
                            className="mob-url-form"
                            style={{ width: 90, color: 'var(--text-primary)' }}
                          />
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>mins</span>
                          <button
                            type="button"
                            className="mob-pill primary"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            onClick={() => {
                              const parsed = Math.max(1, Math.min(1440, Number(customLockMinsDraft) || 10));
                              setCustomLockMinsDraft(String(parsed));
                              updateSettings({ appLockTimeoutMinutes: parsed });
                            }}
                          >
                            Apply
                          </button>
                        </div>
                      )}
                    </div>
                    {state.settings.appLockEnabled && (
                      <button
                        type="button"
                        className="mob-pill"
                        onClick={() => {
                          setSettingsOpen(false);
                          setPrivacyLocked(true);
                        }}
                      >
                        <Lock size={13} /> Lock App Now
                      </button>
                    )}
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Clear browsing data</div>
                    <div className="mob-setting-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Clear browsing data now</span>
                      <button
                        type="button"
                        className="mob-pill primary"
                        onClick={() => setClearDataOpen(true)}
                      >
                        Choose what to clear
                      </button>
                    </div>
                    <button
                      type="button"
                      className="safari-menu-row"
                      style={{ padding: '8px 2px', borderBottom: 'none' }}
                      onClick={() => setClearOnCloseOpen(true)}
                    >
                      <span style={{ fontSize: 13 }}>Choose what to clear every time you close the browser</span>
                      <span>&gt;</span>
                    </button>
                  </div>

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
                </>
              )}

              {settingsTab === 'downloads' && (
                <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>Downloads</div>
                  <div className="mob-setting-row">
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>Location</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        Internal Storage / Download
                      </div>
                    </div>
                  </div>
                  <label className="mob-setting-row">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 13 }}>Ask where to save each file before downloading</span>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        Always ask before saving files
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={state.settings.askDownloadLocation}
                      onChange={(e) => updateSettings({ askDownloadLocation: e.target.checked })}
                    />
                  </label>
                  <label className="mob-setting-row">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 13 }}>Open Office files in the browser</span>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        Open documents and spreadsheets directly in .BROWSER
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={state.settings.openOfficeFilesInBrowser}
                      onChange={(e) => updateSettings({ openOfficeFilesInBrowser: e.target.checked })}
                    />
                  </label>
                  <label className="mob-setting-row">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 13 }}>Show downloads menu when a download starts</span>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        Automatically open Downloads sheet when a file starts downloading
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={state.settings.showDownloadsMenuOnStart}
                      onChange={(e) => updateSettings({ showDownloadsMenuOnStart: e.target.checked })}
                    />
                  </label>
                </div>
              )}

              {settingsTab === 'accessibility' && (
                <div className="mob-card">
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
                    Accessibility
                  </div>
                  <label className="mob-setting-row">
                    <span>Swipe from Left Edge to Go Back (iOS-style)</span>
                    <input
                      type="checkbox"
                      checked={state.settings.edgeSwipeBack ?? true}
                      onChange={(e) => updateSettings({ edgeSwipeBack: e.target.checked })}
                    />
                  </label>
                  <label className="mob-setting-row">
                    <span>High-Visibility Focus Outline</span>
                    <input
                      type="checkbox"
                      checked={state.settings.highVisibilityFocusOutline}
                      onChange={(e) =>
                        updateSettings({ highVisibilityFocusOutline: e.target.checked })
                      }
                    />
                  </label>
                  <label className="mob-setting-row">
                    <span>Reduce Motion (Disable Animations)</span>
                    <input
                      type="checkbox"
                      checked={state.settings.reduceMotion}
                      onChange={(e) => updateSettings({ reduceMotion: e.target.checked })}
                    />
                  </label>
                  <div className="mob-setting-row">
                    <span>Default Page Zoom</span>
                    <select
                      value={state.settings.defaultPageZoom}
                      onChange={(e) => updateSettings({ defaultPageZoom: Number(e.target.value) })}
                      style={{
                        background: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 10,
                        padding: '6px 10px'
                      }}
                    >
                      {[75, 90, 100, 110, 125, 150].map((z) => (
                        <option key={z} value={z}>
                          {z}%
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mob-setting-row">
                    <span>Font Size ({state.settings.fontSize}px)</span>
                    <input
                      type="range"
                      min={13}
                      max={20}
                      value={state.settings.fontSize}
                      onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
                    />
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
                        onPointerDown={() => startFavoriteLongPress(bm.id)}
                        onPointerUp={cancelFavoriteLongPress}
                        onPointerLeave={cancelFavoriteLongPress}
                        onPointerCancel={cancelFavoriteLongPress}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setEditingFavorite(false);
                          setFavoriteActionTargetId(bm.id);
                        }}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', userSelect: 'none' }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{bm.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{bm.url}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="mob-pill"
                            style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                            onClick={() => {
                              setEditFavTitle(bm.title);
                              setEditFavUrl(bm.url);
                              setEditingFavorite(true);
                              setFavoriteActionTargetId(bm.id);
                            }}
                          >
                            Edit
                          </button>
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

              {settingsTab === 'about' && (
                <>
                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <DotBrandIcon size={36} />
                      <div style={{ fontSize: 16, fontWeight: 700 }}>.BROWSER</div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                        <div style={{ marginTop: 2 }}>
                          {updateStatus.phase === 'checking' ? (
                            <RotateCw size={17} style={{ color: 'var(--accent)' }} />
                          ) : updateStatus.phase === 'error' ? (
                            <AlertCircle size={17} style={{ color: 'var(--danger)' }} />
                          ) : (
                            <CheckCircle2 size={17} style={{ color: 'var(--shield-green)' }} />
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                            {updateStatus.phase === 'checking'
                              ? 'Checking for updates...'
                              : updateStatus.phase === 'downloading'
                              ? `Updating .BROWSER (${updateStatus.progressPercent ?? 0}%)`
                              : updateStatus.phase === 'downloaded'
                              ? `Ready to install v${updateStatus.latestVersion}`
                              : updateStatus.phase === 'available'
                              ? `Update available: v${updateStatus.latestVersion}`
                              : updateStatus.phase === 'error'
                              ? `Update failed (${updateStatus.error})`
                              : '.BROWSER is up to date'}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            Version {APP_VERSION} (Official build) (Android)
                          </div>
                          {updateStatus.checkedAt && updateStatus.phase !== 'checking' && (
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              Last checked {new Date(updateStatus.checkedAt).toLocaleTimeString()}
                            </div>
                          )}
                        </div>
                      </div>

                      {updateStatus.phase === 'downloaded' ? (
                        <button
                          type="button"
                          className="mob-pill primary"
                          onClick={() => androidBridge?.installDownloadedUpdate()}
                        >
                          Install Update
                        </button>
                      ) : updateStatus.phase === 'available' && updateStatus.downloadUrl ? (
                        <button
                          type="button"
                          className="mob-pill primary"
                          onClick={() => {
                            if (androidBridge && updateStatus.downloadUrl?.toLowerCase().includes('.apk')) {
                              setUpdateStatus((prev) => ({
                                ...prev,
                                phase: 'downloading',
                                progressPercent: 0
                              }));
                              androidBridge.downloadAndInstallUpdate(updateStatus.downloadUrl);
                            } else if (updateStatus.downloadUrl) {
                              addTab(false, updateStatus.downloadUrl);
                              setSettingsOpen(false);
                            }
                          }}
                        >
                          Update Now
                        </button>
                      ) : updateStatus.phase === 'downloading' ? null : (
                        <button
                          type="button"
                          className="mob-pill primary"
                          disabled={updateStatus.phase === 'checking'}
                          onClick={() => checkForUpdates()}
                        >
                          {updateStatus.phase === 'error' ? 'Retry' : 'Check for updates'}
                        </button>
                      )}
                    </div>

                    {updateStatus.phase === 'downloading' && (
                      <div
                        style={{
                          width: '100%',
                          height: 6,
                          borderRadius: 999,
                          background: 'var(--bg-input)',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            width: `${updateStatus.progressPercent ?? 0}%`,
                            height: '100%',
                            background: 'var(--accent)',
                            borderRadius: 999,
                            transition: 'width 0.25s ease'
                          }}
                        />
                      </div>
                    )}

                    <div style={{ height: 1, background: 'var(--border-subtle)' }} />

                    <label className="mob-setting-row">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 13 }}>Download Updates over metered connections</span>
                        <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          Automatically download updates over mobile networks. Charges may apply.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.settings.downloadUpdatesOnMetered}
                        onChange={(e) =>
                          updateSettings({ downloadUpdatesOnMetered: e.target.checked })
                        }
                      />
                    </label>

                    <label className="mob-setting-row">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 13 }}>Update when idle</span>
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              padding: '1px 6px',
                              borderRadius: 999,
                              background: 'var(--bg-input)',
                              color: 'var(--text-secondary)'
                            }}
                          >
                            Preview
                          </span>
                        </div>
                        <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          Apply updates while you&apos;re away and restore your tabs.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={state.settings.updateWhenIdle}
                        onChange={(e) => updateSettings({ updateWhenIdle: e.target.checked })}
                      />
                    </label>

                    <label className="mob-setting-row">
                      <span style={{ fontSize: 13 }}>Automatically check for browser updates</span>
                      <input
                        type="checkbox"
                        checked={state.settings.autoCheckUpdates}
                        onChange={(e) => updateSettings({ autoCheckUpdates: e.target.checked })}
                      />
                    </label>
                  </div>

                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', padding: '0 4px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div>This browser is made possible by open source software.</div>
                    <div>Zetelium • Author: Vicky • © 2026 Zetelium. All rights reserved.</div>
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>About, Feedback, Support &amp; Donate</div>
                    <div style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Author</span>
                      <span style={{ fontWeight: 600 }}>Vicky (Zetelium)</span>
                    </div>
                    <div style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>Feedback</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>vigneshvyaasan@proton.me</div>
                      </div>
                      <button
                        type="button"
                        className="mob-pill primary"
                        style={{ fontSize: 12, padding: '6px 12px' }}
                        onClick={() => {
                          const mailUrl = 'mailto:vigneshvyaasan@proton.me?subject=.BROWSER%20Mobile%20Feedback';
                          if (androidBridge) androidBridge.openExternalUrl(mailUrl);
                          else window.location.href = mailUrl;
                        }}
                      >
                        Send Feedback
                      </button>
                    </div>
                    <div style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>Support</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>Mail vigneshvyaasan@proton.me for details</div>
                      </div>
                      <button
                        type="button"
                        className="mob-pill"
                        style={{ fontSize: 12, padding: '6px 12px' }}
                        onClick={() => {
                          const mailUrl = 'mailto:vigneshvyaasan@proton.me?subject=.BROWSER%20Mobile%20Support';
                          if (androidBridge) androidBridge.openExternalUrl(mailUrl);
                          else window.location.href = mailUrl;
                        }}
                      >
                        Contact Support
                      </button>
                    </div>
                    <div style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>Donate</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>Mail vigneshvyaasan@proton.me to get details</div>
                      </div>
                      <button
                        type="button"
                        className="mob-pill"
                        style={{ fontSize: 12, padding: '6px 12px' }}
                        onClick={() => {
                          const mailUrl = 'mailto:vigneshvyaasan@proton.me?subject=.BROWSER%20Donation%20Details';
                          if (androidBridge) androidBridge.openExternalUrl(mailUrl);
                          else window.location.href = mailUrl;
                        }}
                      >
                        Request Details
                      </button>
                    </div>
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700 }}>Chromium Engine</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          Installed: Chromium {nativeChromiumVersion || 'Android System WebView'}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          Auto-updates via Google Play (Android System WebView)
                        </div>
                      </div>
                      <button
                        type="button"
                        className="mob-pill"
                        disabled={chromiumCheckBusy}
                        onClick={() => {
                          setChromiumCheckBusy(true);
                          setChromiumCheckMsg('Checking Chromium version...');
                          if (androidBridge) {
                            androidBridge.checkChromiumVersion();
                          } else {
                            setChromiumCheckBusy(false);
                            setChromiumCheckMsg('Chromium check runs on Android device.');
                          }
                        }}
                      >
                        {chromiumCheckBusy ? 'Checking...' : 'Check Chromium Version'}
                      </button>
                    </div>
                    {chromiumCheckMsg && (
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>
                        {chromiumCheckMsg}
                      </div>
                    )}
                  </div>

                  <div className="mob-card" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>Build &amp; Engine Details</div>
                    <div><strong>UI Engine:</strong> React 19 + TypeScript</div>
                    <div><strong>Rendering Engine:</strong> Chromium {nativeChromiumVersion || 'Android System WebView'}</div>
                    <div><strong>Runtime:</strong> Capacitor Android + Native WebView</div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Add Favorite Sheet (from Home Page) */}
      {addFavoriteOpen && (
        <div className="mob-overlay" onClick={() => setAddFavoriteOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Add to Favorites</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setAddFavoriteOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <input
                type="text"
                placeholder="Title (e.g. YouTube)"
                value={newBookmarkTitle}
                onChange={(e) => setNewBookmarkTitle(e.target.value)}
                className="mob-url-form"
                style={{ width: '100%', color: 'var(--text-primary)' }}
              />
              <input
                type="text"
                placeholder="Website URL (e.g. https://youtube.com)"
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
                  setAddFavoriteOpen(false);
                }}
              >
                Add to Favorites
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Long-Press Favorite Actions & Edit Sheet */}
      {favoriteActionTarget && (
        <div className="mob-overlay" onClick={() => setFavoriteActionTargetId(null)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>{editingFavorite ? 'Edit Favorite' : favoriteActionTarget.title}</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setFavoriteActionTargetId(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              {editingFavorite ? (
                <>
                  <input
                    type="text"
                    placeholder="Favorite Title"
                    value={editFavTitle}
                    onChange={(e) => setEditFavTitle(e.target.value)}
                    className="mob-url-form"
                    style={{ width: '100%', color: 'var(--text-primary)' }}
                  />
                  <input
                    type="text"
                    placeholder="Website URL"
                    value={editFavUrl}
                    onChange={(e) => setEditFavUrl(e.target.value)}
                    className="mob-url-form"
                    style={{ width: '100%', color: 'var(--text-primary)' }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="mob-pill primary"
                      onClick={() => {
                        if (!editFavUrl.trim()) return;
                        const resolved = resolveInputUrl(
                          editFavUrl,
                          state.settings.searchEngine,
                          state.settings.httpsOnly
                        );
                        setState((prev) => ({
                          ...prev,
                          bookmarks: prev.bookmarks.map((b) =>
                            b.id === favoriteActionTarget.id
                              ? { ...b, title: editFavTitle.trim() || hostLabel(resolved), url: resolved }
                              : b
                          )
                        }));
                        setFavoriteActionTargetId(null);
                      }}
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      className="mob-pill"
                      onClick={() => setEditingFavorite(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <div className="safari-menu-group">
                  <button
                    type="button"
                    className="safari-menu-row"
                    onClick={() => {
                      setEditFavTitle(favoriteActionTarget.title);
                      setEditFavUrl(favoriteActionTarget.url);
                      setEditingFavorite(true);
                    }}
                  >
                    <span>Edit Favorite</span>
                  </button>
                  <button
                    type="button"
                    className="safari-menu-row"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => {
                      setState((prev) => ({
                        ...prev,
                        bookmarks: prev.bookmarks.filter((b) => b.id !== favoriteActionTarget.id)
                      }));
                      setFavoriteActionTargetId(null);
                    }}
                  >
                    <span>Remove from Favorites</span>
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Safari-style Compact Selection Tool Pill */}
      {pageSelection && !selectionMenuExpanded && !hasAnyModalOverlay && (
        <div
          className="safari-sel-pill"
          style={
            state.settings.barPosition === 'bottom'
              ? { bottom: 'calc(112px + env(safe-area-inset-bottom))' }
              : { top: 'calc(112px + env(safe-area-inset-top))' }
          }
        >
          <button
            type="button"
            className="safari-sel-pill-btn"
            onClick={() => {
              const payload = pageSelection.mediaUrl || pageSelection.text;
              if (androidBridge) androidBridge.copyToClipboard(payload);
              else navigator.clipboard?.writeText(payload).catch(() => {});
              androidBridge?.clearSelection();
              setPageSelection(null);
            }}
          >
            Copy
          </button>
          <button
            type="button"
            className="safari-sel-pill-btn"
            onClick={() => {
              const q = pageSelection.text || pageSelection.mediaUrl;
              addTab(false, q);
              androidBridge?.clearSelection();
              setPageSelection(null);
            }}
          >
            Look Up
          </button>
          <button
            type="button"
            className="safari-sel-pill-btn"
            onClick={() => {
              const q = encodeURIComponent(pageSelection.text || pageSelection.mediaUrl);
              addTab(false, `https://translate.google.com/?sl=auto&tl=en&text=${q}&op=translate`);
              androidBridge?.clearSelection();
              setPageSelection(null);
            }}
          >
            Translate
          </button>
          <button
            type="button"
            className="safari-sel-pill-btn"
            onClick={() => {
              const q = pageSelection.text;
              setSpotlightQuery(q);
              setSpotlightOpen(true);
              if (androidBridge && q) androidBridge.findOnPage(q);
            }}
          >
            Find
          </button>
          <button
            type="button"
            className="safari-sel-pill-btn"
            onClick={() => setSelectionMenuExpanded(true)}
            aria-label="More selection actions"
          >
            &gt;
          </button>
        </div>
      )}

      {/* Safari-style Expanded Selection Menu */}
      {pageSelection && selectionMenuExpanded && (
        <div
          className="mob-overlay"
          onClick={() => {
            setSelectionMenuExpanded(false);
            setPageSelection(null);
            androidBridge?.clearSelection();
          }}
        >
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>
                {pageSelection.kind === 'image'
                  ? 'Image Selected'
                  : pageSelection.kind === 'element'
                  ? 'Element Selected'
                  : 'Text Selected'}
              </span>
              <button
                type="button"
                className="mob-icon-btn neutral"
                onClick={() => {
                  setSelectionMenuExpanded(false);
                  setPageSelection(null);
                  androidBridge?.clearSelection();
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <div className="mob-card" style={{ fontSize: 12.5, color: 'var(--text-secondary)', maxHeight: 72, overflow: 'hidden' }}>
                {pageSelection.mediaUrl || pageSelection.text}
              </div>
              <div className="safari-menu-group">
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    const payload = pageSelection.mediaUrl || pageSelection.text;
                    if (androidBridge) androidBridge.copyToClipboard(payload);
                    else navigator.clipboard?.writeText(payload).catch(() => {});
                    setSelectionMenuExpanded(false);
                    setPageSelection(null);
                    androidBridge?.clearSelection();
                  }}
                >
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    addTab(false, pageSelection.text || pageSelection.mediaUrl);
                    setSelectionMenuExpanded(false);
                    setPageSelection(null);
                    androidBridge?.clearSelection();
                  }}
                >
                  <span>Search Web / Look Up</span>
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    const q = encodeURIComponent(pageSelection.text || pageSelection.mediaUrl);
                    addTab(false, `https://translate.google.com/?sl=auto&tl=en&text=${q}&op=translate`);
                    setSelectionMenuExpanded(false);
                    setPageSelection(null);
                    androidBridge?.clearSelection();
                  }}
                >
                  <span>Translate</span>
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    const q = pageSelection.text;
                    setSelectionMenuExpanded(false);
                    setSpotlightQuery(q);
                    setSpotlightOpen(true);
                    if (androidBridge && q) androidBridge.findOnPage(q);
                  }}
                >
                  <span>Find</span>
                </button>
                {activeTab && !activeTab.isStartPage && pageSelection.text && (
                  <button
                    type="button"
                    className="safari-menu-row"
                    onClick={() => {
                      const base = activeTab.url.split('#')[0];
                      const frag = `${base}#:~:text=${encodeURIComponent(pageSelection.text.slice(0, 80))}`;
                      if (androidBridge) androidBridge.copyToClipboard(frag);
                      else navigator.clipboard?.writeText(frag).catch(() => {});
                      setSelectionMenuExpanded(false);
                      setPageSelection(null);
                      androidBridge?.clearSelection();
                    }}
                  >
                    <span>Copy Link with Highlight</span>
                  </button>
                )}
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    const payload = pageSelection.mediaUrl || pageSelection.text;
                    if (androidBridge) {
                      androidBridge.shareContent(activeTab?.title || '.BROWSER', payload);
                    } else {
                      navigator.share?.({ title: activeTab?.title, text: payload }).catch(() => {});
                    }
                    setSelectionMenuExpanded(false);
                    setPageSelection(null);
                    androidBridge?.clearSelection();
                  }}
                >
                  <span>Share...</span>
                </button>
                <button
                  type="button"
                  className="safari-menu-row"
                  onClick={() => {
                    if (activeTab && !activeTab.isStartPage) {
                      setState((prev) => ({
                        ...prev,
                        readingList: [
                          {
                            id: makeId('rl'),
                            title: pageSelection.text.slice(0, 60) || activeTab.title,
                            url: activeTab.url,
                            addedAt: Date.now()
                          },
                          ...prev.readingList
                        ]
                      }));
                    }
                    setSelectionMenuExpanded(false);
                    setPageSelection(null);
                    androidBridge?.clearSelection();
                  }}
                >
                  <span>New Quick Note</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Browsing Data Modal */}
      {clearDataOpen && (
        <div className="mob-overlay" onClick={() => setClearDataOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Delete browsing data</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setClearDataOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <div className="mob-setting-row">
                <span style={{ fontWeight: 600 }}>Time range</span>
                <select
                  value={clearTimeRange}
                  onChange={(e) => setClearTimeRange(e.target.value as MobileClearTimeRange)}
                  style={{
                    background: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 10,
                    padding: '6px 10px'
                  }}
                >
                  <option value="hour">Last hour</option>
                  <option value="day">Last 24 hours</option>
                  <option value="week">Last 7 days</option>
                  <option value="month">Last 4 weeks</option>
                  <option value="all">All time</option>
                </select>
              </div>
              <div className="safari-menu-group">
                {(
                  [
                    ['browsingHistory', 'Browsing history', `${state.history.length} sites`],
                    ['downloadHistory', 'Download history', `${state.downloads.length} items`],
                    ['cookiesAndSiteData', 'Cookies and other site data', 'WebView session'],
                    ['cachedImagesAndFiles', 'Cached images and files', 'WebView cache'],
                    ['sitePermissions', 'Site permissions', `${Object.keys(state.siteSettings).length} sites`]
                  ] as const
                ).map(([key, label, sub]) => (
                  <label key={key} className="safari-menu-row">
                    <div>
                      <div>{label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{sub}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={clearSelection[key]}
                      onChange={(e) =>
                        setClearSelection((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                    />
                  </label>
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="mob-pill" onClick={() => setClearDataOpen(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="mob-pill primary"
                  onClick={() => {
                    executeClearBrowsingData(clearTimeRange, clearSelection);
                    setClearDataOpen(false);
                  }}
                >
                  Clear now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear Browsing Data on Close Sheet */}
      {clearOnCloseOpen && (
        <div className="mob-overlay" onClick={() => setClearOnCloseOpen(false)}>
          <div className="mob-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="mob-sheet-header">
              <span>Clear browsing data on close</span>
              <button type="button" className="mob-icon-btn neutral" onClick={() => setClearOnCloseOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="mob-sheet-body">
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Choose what to clear every time you close the browser
              </div>
              <div className="safari-menu-group">
                {(
                  [
                    ['browsingHistory', 'Browsing history', `${state.history.length} sites`],
                    ['downloadHistory', 'Download history', `${state.downloads.length} items`],
                    ['cookiesAndSiteData', 'Cookies and other site data', 'WebView session'],
                    ['cachedImagesAndFiles', 'Cached images and files', 'WebView cache'],
                    ['sitePermissions', 'Site permissions', `${Object.keys(state.siteSettings).length} sites`]
                  ] as const
                ).map(([key, label, sub]) => (
                  <label key={key} className="safari-menu-row">
                    <div>
                      <div>{label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{sub}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={state.settings.clearOnClose[key]}
                      onChange={(e) =>
                        updateSettings({
                          clearOnClose: {
                            ...state.settings.clearOnClose,
                            [key]: e.target.checked
                          }
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Biometric / Passcode Privacy Lock Overlay */}
      {privacyLocked && (
        <div className="mob-lock-overlay">
          <div className="mob-lock-card">
            <DotBrandIcon size={44} />
            <div style={{ fontSize: 17, fontWeight: 700 }}>.BROWSER Locked</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {activeTab?.isPrivate || activeTab?.isGhost
                ? 'Private & Ghost tabs are protected. Verify to unlock.'
                : 'Unlock with Biometrics or Passcode.'}
            </div>
            {state.settings.appLockBiometrics && (
              <button
                type="button"
                className="mob-pill primary"
                style={{ width: '100%', justifyContent: 'center', height: 40 }}
                onClick={handleBiometricUnlock}
              >
                <Fingerprint size={17} /> Unlock with Biometrics
              </button>
            )}
            <form
              onSubmit={handlePinUnlock}
              style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <input
                type="password"
                placeholder={state.settings.appLockPin ? 'Enter Passcode / PIN' : 'Tap Unlock (no PIN set)'}
                value={unlockPinInput}
                onChange={(e) => setUnlockPinInput(e.target.value)}
                className="mob-url-form"
                style={{ width: '100%', color: 'var(--text-primary)', textAlign: 'center' }}
              />
              {unlockError && (
                <div style={{ fontSize: 12, color: 'var(--danger)' }}>{unlockError}</div>
              )}
              <button
                type="submit"
                className="mob-pill"
                style={{ width: '100%', justifyContent: 'center', height: 38 }}
              >
                Unlock with Passcode
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
