export type BarPosition = 'bottom' | 'top';
export type DeviceLayoutMode = 'auto' | 'phone' | 'tablet';
export type SearchEngineId = 'duckduckgo' | 'google' | 'brave' | 'bing';
export type ThemeMode = 'dark' | 'light';
export type PerformanceMode = 'eco' | 'balanced' | 'performance';

export interface MobileTab {
  id: string;
  groupId: string;
  containerId: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  isStartPage: boolean;
  isPinned: boolean;
  isPrivate: boolean;
  isGhost?: boolean;
  isMuted: boolean;
  isDesktopSite: boolean;
  hideDistractions: boolean;
  zoomPercent: number;
  updatedAt: number;
}

export interface MobileTabGroup {
  id: string;
  name: string;
  color: string;
  isPrivate: boolean;
}

export interface MobileContainer {
  id: string;
  name: string;
  color: string;
  autoShutMinutes: number | null;
}

export interface MobileProfile {
  id: string;
  name: string;
  color: string;
  lockEnabled?: boolean;
  lockPin?: string;
  blockedWebsites: string[];
}

export interface MobileSavedPassword {
  id: string;
  origin: string;
  username: string;
  password: string;
  createdAt: number;
}

export interface MobileAutofillItem {
  id: string;
  kind: 'address' | 'payment';
  label: string;
  detail: string;
}

export interface MobileDownloadItem {
  id: string;
  filename: string;
  url: string;
  progress: number;
  state: 'downloading' | 'completed' | 'failed';
  createdAt: number;
}

export interface MobileBookmark {
  id: string;
  title: string;
  url: string;
  isFavorite?: boolean;
  createdAt: number;
}

export interface MobileReadingItem {
  id: string;
  title: string;
  url: string;
  addedAt: number;
}

export interface MobileHistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface MobileSiteSettings {
  reducePrivacyProtections: boolean;
  requestDesktopWebsite: boolean;
  useReaderAutomatically: boolean;
  openLinksInProfileId: string;
  hiddenZones?: string[];
  camera: boolean;
  microphone: boolean;
  location: boolean;
  notifications: boolean;
  popups: boolean;
}

export interface MobilePrivacyStats {
  trackersBlocked: number;
  httpsUpgrades: number;
  adsGhosted: number;
}

export type MobileClearTimeRange = 'hour' | 'day' | 'week' | 'month' | 'all';

export interface MobileClearOnCloseOptions {
  browsingHistory: boolean;
  downloadHistory: boolean;
  cookiesAndSiteData: boolean;
  cachedImagesAndFiles: boolean;
  sitePermissions: boolean;
}

export interface MobileSettings {
  barPosition: BarPosition;
  defaultBarPosition: BarPosition;
  deviceLayout: DeviceLayoutMode;
  theme: ThemeMode;
  searchEngine: SearchEngineId;
  performanceMode: PerformanceMode;
  httpsOnly: boolean;
  adGhostEnabled: boolean;
  youtubeAdBlockEnabled: boolean;
  trackerBlocking: boolean;
  playAllAnimations: boolean;
  backgroundMediaPlayback: boolean;
  pictureInPictureEnabled: boolean;
  ghostMode: boolean;
  appLockEnabled: boolean;
  appLockBiometrics: boolean;
  appLockPin: string;
  appLockTimeoutMinutes: number;
  edgeSwipeBack: boolean;
  spotlightEnabled: boolean;
  showFavoritesOnHome: boolean;
  showRecentsOnHome: boolean;
  sessionRestore: boolean;
  hideToolbar: boolean;
  autoFillCredentials: boolean;
  askToSavePasswords: boolean;
  showRevealPasswordButton: boolean;
  highVisibilityFocusOutline: boolean;
  reduceMotion: boolean;
  defaultPageZoom: number;
  fontSize: number;
  wallpaperPreset: 'none' | 'aurora' | 'ocean' | 'sunset' | 'emerald' | 'custom';
  customWallpaperDataUrl?: string;
  glassBlurPx: number;
  glassOpacityPct: number;
  askDownloadLocation: boolean;
  openOfficeFilesInBrowser: boolean;
  showDownloadsMenuOnStart: boolean;
  clearOnClose: MobileClearOnCloseOptions;
  autoCheckUpdates: boolean;
  downloadUpdatesOnMetered: boolean;
  updateWhenIdle: boolean;
  activeProfileId: string;
}

export interface MobileUpdateStatus {
  phase: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'up-to-date' | 'error';
  currentVersion: string;
  latestVersion?: string;
  progressPercent?: number;
  downloadUrl?: string;
  checkedAt?: number;
  error?: string;
}

export interface MobileAppState {
  tabs: MobileTab[];
  groups: MobileTabGroup[];
  containers: MobileContainer[];
  profiles: MobileProfile[];
  passwords: MobileSavedPassword[];
  autofill: MobileAutofillItem[];
  downloads: MobileDownloadItem[];
  activeTabId: string;
  activeGroupId: string;
  activeContainerId: string;
  bookmarks: MobileBookmark[];
  readingList: MobileReadingItem[];
  history: MobileHistoryItem[];
  siteSettings: Record<string, MobileSiteSettings>;
  privacyStats: MobilePrivacyStats;
  settings: MobileSettings;
}
