import type {
  CloakPresetId,
  SearchEngineId,
  ShortcutItem,
  VoidSettings,
  VoidThemeId,
  WallpaperId,
} from '../types/void';

export const VOID_BACKDROP_IMAGE = '/src/assets/images/void_obsidian_backdrop_1797516037483.jpg';
export const VOID_EMBLEM_IMAGE = '/src/assets/images/void_emblem_core_1797516038283.jpg';

export const WALLPAPER_PRESETS: {
  id: Exclude<WallpaperId, 'custom'>;
  label: string;
  src: string | null;
}[] = [
  {
    id: 'obsidian-horizon',
    label: 'Obsidian Horizon',
    src: '/src/assets/images/void_obsidian_backdrop_1797516037483.jpg',
  },
  {
    id: 'violet-nebula',
    label: 'Violet Nebula',
    src: '/src/assets/images/galaxy_violet_nebula_1797516709114.jpg',
  },
  {
    id: 'eclipse-horizon',
    label: 'Eclipse Horizon',
    src: '/src/assets/images/galaxy_eclipse_horizon_1797516708097.jpg',
  },
  {
    id: 'midnight-aurora',
    label: 'Midnight Aurora',
    src: '/src/assets/images/galaxy_midnight_aurora_1797516708856.jpg',
  },
  {
    id: 'pure-void',
    label: 'Pure Void',
    src: null,
  },
];

export const SEARCH_ENGINES: Record<
  SearchEngineId,
  {id: SearchEngineId; label: string; searchUrl: string; placeholder: string}
> = {
  duckduckgo: {
    id: 'duckduckgo',
    label: 'DuckDuckGo',
    searchUrl: 'https://html.duckduckgo.com/html/?q=',
    placeholder: 'Search DuckDuckGo or enter a web address...',
  },
  wikipedia: {
    id: 'wikipedia',
    label: 'Wikipedia',
    searchUrl: 'https://en.wikipedia.org/w/index.php?search=',
    placeholder: 'Search Wikipedia or enter a web address...',
  },
  brave: {
    id: 'brave',
    label: 'Brave Search',
    searchUrl: 'https://search.brave.com/search?q=',
    placeholder: 'Search Brave or enter a web address...',
  },
  bing: {
    id: 'bing',
    label: 'Bing',
    searchUrl: 'https://www.bing.com/search?q=',
    placeholder: 'Search Bing or enter a web address...',
  },
};

export const VOID_THEMES: {id: VoidThemeId; label: string; swatch: string; bg: string}[] = [
  {id: 'obsidian', label: 'Obsidian Void', swatch: '#7C5CFF', bg: '#07070A'},
  {id: 'cobalt', label: 'Midnight Cobalt', swatch: '#3B82F6', bg: '#060911'},
  {id: 'monolith', label: 'Monolith Slate', swatch: '#E4E4E7', bg: '#09090B'},
  {id: 'amethyst', label: 'Nebula Plum', swatch: '#A855F7', bg: '#09060D'},
];

export const CLOAK_PRESETS: Record<
  Exclude<CloakPresetId, 'custom'>,
  {id: Exclude<CloakPresetId, 'custom'>; label: string; tabTitle: string; faviconSvg: string}
> = {
  default: {
    id: 'default',
    label: 'galaxy (Default)',
    tabTitle: 'galaxy',
    faviconSvg:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2307070A'/%3E%3Ccircle cx='16' cy='16' r='8' fill='none' stroke='%237C5CFF' stroke-width='2.5'/%3E%3Ccircle cx='16' cy='16' r='3' fill='%23F4F5F8'/%3E%3C/svg%3E",
  },
  classroom: {
    id: 'classroom',
    label: 'Google Classroom',
    tabTitle: 'Home - Classroom',
    faviconSvg:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230F9D58'/%3E%3Crect x='5' y='7' width='22' height='18' rx='2' fill='none' stroke='%23FFFFFF' stroke-width='2'/%3E%3Ccircle cx='16' cy='14' r='3' fill='%23FFFFFF'/%3E%3Cpath d='M10 22c1.5-3 10.5-3 12 0' fill='%23FFFFFF'/%3E%3C/svg%3E",
  },
  drive: {
    id: 'drive',
    label: 'Google Drive',
    tabTitle: 'My Drive - Google Drive',
    faviconSvg:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23FFFFFF'/%3E%3Cpolygon points='16,6 26,23 20,23 13,11' fill='%23FBBC04'/%3E%3Cpolygon points='6,23 13,11 16,16 11,25' fill='%230F9D58'/%3E%3Cpolygon points='11,25 26,23 23,26 8,26' fill='%234285F4'/%3E%3C/svg%3E",
  },
  canvas: {
    id: 'canvas',
    label: 'Canvas Dashboard',
    tabTitle: 'Dashboard',
    faviconSvg:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23E13F2B'/%3E%3Ccircle cx='16' cy='16' r='7' fill='none' stroke='%23FFFFFF' stroke-width='2.5' stroke-dasharray='3 3'/%3E%3C/svg%3E",
  },
  docs: {
    id: 'docs',
    label: 'Google Docs',
    tabTitle: 'Research Essay - Google Docs',
    faviconSvg:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%234285F4'/%3E%3Cline x1='9' y1='11' x2='23' y2='11' stroke='%23FFFFFF' stroke-width='2.5'/%3E%3Cline x1='9' y1='16' x2='23' y2='16' stroke='%23FFFFFF' stroke-width='2.5'/%3E%3Cline x1='9' y1='21' x2='18' y2='21' stroke='%23FFFFFF' stroke-width='2.5'/%3E%3C/svg%3E",
  },
  wikipedia: {
    id: 'wikipedia',
    label: 'Wikipedia',
    tabTitle: 'World History - Wikipedia',
    faviconSvg:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23FFFFFF'/%3E%3Ctext x='16' y='22' text-anchor='middle' font-family='serif' font-size='18' font-weight='bold' fill='%23111111'%3EW%3C/text%3E%3C/svg%3E",
  },
};

export const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  {
    id: 'tiktok',
    name: 'TikTok',
    url: 'https://www.tiktok.com',
    category: 'Media',
    description: 'Short-form video feed and trending creators on tiktok.com.',
    monogram: 'TT',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    url: 'https://www.youtube.com',
    category: 'Media',
    description: 'Watch videos, streams, and channels on youtube.com.',
    monogram: 'YT',
  },
];

export const DEFAULT_SETTINGS: VoidSettings = {
  theme: 'obsidian',
  searchEngine: 'duckduckgo',
  defaultProxyMode: 'standard',
  cloakPreset: 'default',
  customCloakTitle: 'Study Notes',
  panicKey: '\\',
  starfieldEnabled: true,
  wallpaperId: 'obsidian-horizon',
  customWallpaperUrl: '',
  wallpaperOpacity: 35,
  wallpaperBlur: 0,
};
