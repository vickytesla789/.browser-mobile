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
}

export interface MobileProfile {
  id: string;
  name: string;
  color: string;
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
  camera: 'ask' | 'allow' | 'block';
  microphone: 'ask' | 'allow' | 'block';
  location: 'ask' | 'allow' | 'block';
  popups: 'block' | 'allow';
}

export interface MobilePrivacyStats {
  trackersBlocked: number;
  httpsUpgrades: number;
  adsGhosted: number;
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
  ghostMode: boolean;
  spotlightEnabled: boolean;
  sessionRestore: boolean;
  hideToolbar: boolean;
  activeProfileId: string;
}

export interface MobileAppState {
  tabs: MobileTab[];
  groups: MobileTabGroup[];
  containers: MobileContainer[];
  profiles: MobileProfile[];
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
