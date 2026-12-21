export type BarPosition = 'bottom' | 'top';
export type DeviceLayoutMode = 'auto' | 'phone' | 'tablet';
export type SearchEngineId = 'duckduckgo' | 'google' | 'brave' | 'bing';
export type ThemeMode = 'dark' | 'light';

export interface MobileTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  isStartPage: boolean;
  isPinned: boolean;
  isPrivate: boolean;
  updatedAt: number;
}

export interface MobileBookmark {
  id: string;
  title: string;
  url: string;
  createdAt: number;
}

export interface MobileHistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface MobileSettings {
  barPosition: BarPosition;
  defaultBarPosition: BarPosition;
  deviceLayout: DeviceLayoutMode;
  theme: ThemeMode;
  searchEngine: SearchEngineId;
  httpsOnly: boolean;
  adGhostEnabled: boolean;
}

export interface MobileAppState {
  tabs: MobileTab[];
  activeTabId: string;
  bookmarks: MobileBookmark[];
  history: MobileHistoryItem[];
  settings: MobileSettings;
}
