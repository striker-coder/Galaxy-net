export type VoidSection = 'browser' | 'apps' | 'games' | 'bookmarks' | 'settings';

export type VoidThemeId = 'obsidian' | 'cobalt' | 'monolith' | 'amethyst';

export type SearchEngineId = 'duckduckgo' | 'wikipedia' | 'brave' | 'bing';

export type ProxyMode = 'standard' | 'reader';

export type CloakPresetId = 'default' | 'classroom' | 'drive' | 'canvas' | 'docs' | 'wikipedia' | 'custom';

export type WallpaperId =
  | 'obsidian-horizon'
  | 'violet-nebula'
  | 'eclipse-horizon'
  | 'midnight-aurora'
  | 'pure-void'
  | 'custom';

export interface ProxyTab {
  id: string;
  title: string;
  url: string | null; // null represents Void Home
  history: (string | null)[];
  historyIndex: number;
  isLoading: boolean;
  mode: ProxyMode;
  favicon?: string;
}

export interface ShortcutItem {
  id: string;
  name: string;
  url: string;
  category: 'Media' | 'Knowledge' | 'Developer' | 'Reading' | 'Utilities' | 'Custom';
  description: string;
  monogram: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface VoidSettings {
  theme: VoidThemeId;
  searchEngine: SearchEngineId;
  defaultProxyMode: ProxyMode;
  cloakPreset: CloakPresetId;
  customCloakTitle: string;
  panicKey: '\\' | 'Escape' | ']';
  starfieldEnabled: boolean;
  wallpaperId: WallpaperId;
  customWallpaperUrl: string;
  wallpaperOpacity: number;
  wallpaperBlur: number;
}
