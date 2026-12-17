import {useCallback, useEffect, useState} from 'react';
import {EyeOff} from 'lucide-react';
import {AppsDirectory} from './components/AppsDirectory';
import {BookmarksHistoryView} from './components/BookmarksHistoryView';
import {PanicDecoy} from './components/PanicDecoy';
import {ProxyBrowser} from './components/ProxyBrowser';
import {SettingsView} from './components/SettingsView';
import {VoidArcade} from './components/VoidArcade';
import {
  CLOAK_PRESETS,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  VOID_EMBLEM_IMAGE,
} from './data/voidCatalog';
import type {
  BookmarkItem,
  HistoryEntry,
  ProxyTab,
  ShortcutItem,
  VoidSection,
  VoidSettings,
} from './types/void';

const STORAGE_KEYS = {
  settings: 'void_v6_settings',
  shortcuts: 'void_v6_custom_shortcuts',
  bookmarks: 'void_v6_bookmarks',
  history: 'void_v6_history',
};

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [section, setSection] = useState<VoidSection>('browser');
  const [settings, setSettings] = useState<VoidSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<VoidSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [customShortcuts, setCustomShortcuts] = useState<ShortcutItem[]>(() =>
    loadJson<ShortcutItem[]>(STORAGE_KEYS.shortcuts, []),
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    loadJson<BookmarkItem[]>(STORAGE_KEYS.bookmarks, []),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadJson<HistoryEntry[]>(STORAGE_KEYS.history, []),
  );
  const [panicActive, setPanicActive] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [emblemError, setEmblemError] = useState(false);

  const [tabs, setTabs] = useState<ProxyTab[]>(() => [
    {
      id: 'tab-initial',
      title: 'galaxy',
      url: null,
      history: [null],
      historyIndex: 0,
      isLoading: false,
      mode: settings.defaultProxyMode,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-initial');

  // Persist theme attribute on documentElement
  useEffect(() => {
    document.documentElement.setAttribute('data-void-theme', settings.theme);
  }, [settings.theme]);

  // Apply dynamic Tab Cloak title & favicon
  useEffect(() => {
    const faviconEl = document.getElementById('void-favicon') as HTMLLinkElement | null;
    if (panicActive) {
      document.title = 'HIST-204 · Modern World History Notes';
      if (faviconEl) {
        faviconEl.href = CLOAK_PRESETS.docs.faviconSvg;
      }
      return;
    }

    if (settings.cloakPreset === 'custom') {
      document.title = settings.customCloakTitle.trim() || 'Study Notes';
      if (faviconEl) {
        faviconEl.href = CLOAK_PRESETS.docs.faviconSvg;
      }
    } else {
      const preset = CLOAK_PRESETS[settings.cloakPreset] || CLOAK_PRESETS.default;
      document.title = preset.tabTitle;
      if (faviconEl) {
        faviconEl.href = preset.faviconSvg;
      }
    }
  }, [settings.cloakPreset, settings.customCloakTitle, panicActive]);

  // Persist localStorage slices
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.shortcuts, JSON.stringify(customShortcuts));
  }, [customShortcuts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  // Global panic shortcut listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === settings.panicKey) {
        e.preventDefault();
        setPanicActive((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.panicKey]);

  const recordHistory = useCallback((title: string, url: string) => {
    setHistory((prev) => {
      if (prev[0]?.url === url && Date.now() - prev[0].visitedAt < 4000) {
        return prev;
      }
      const next: HistoryEntry[] = [
        {id: createId(), title: title || url, url, visitedAt: Date.now()},
        ...prev,
      ];
      return next.slice(0, 100);
    });
  }, []);

  const navigateTab = useCallback(
    (tabId: string, url: string | null, preferredTitle?: string) => {
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== tabId) return tab;
          const nextHistory = tab.history.slice(0, tab.historyIndex + 1);
          nextHistory.push(url);
          let label = preferredTitle || 'galaxy';
          if (url && !preferredTitle) {
            try {
              label = new URL(url).hostname.replace(/^www\./, '');
            } catch {
              label = url;
            }
          }
          return {
            ...tab,
            url,
            title: url === null ? 'galaxy' : label,
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
            isLoading: url !== null,
          };
        }),
      );
      if (url) {
        recordHistory(preferredTitle || url, url);
      }
    },
    [recordHistory],
  );

  const handleNewTab = useCallback(
    (initialUrl?: string, initialTitle?: string) => {
      const id = `tab-${createId()}`;
      let label = initialTitle || 'galaxy';
      if (initialUrl && !initialTitle) {
        try {
          label = new URL(initialUrl).hostname.replace(/^www\./, '');
        } catch {
          label = initialUrl;
        }
      }
      const newTab: ProxyTab = {
        id,
        title: initialUrl ? label : 'galaxy',
        url: initialUrl || null,
        history: [initialUrl || null],
        historyIndex: 0,
        isLoading: Boolean(initialUrl),
        mode: settings.defaultProxyMode,
      };
      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(id);
      setSection('browser');
      if (initialUrl) {
        recordHistory(label, initialUrl);
      }
    },
    [settings.defaultProxyMode, recordHistory],
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        if (prev.length === 1) {
          const resetId = `tab-${createId()}`;
          setActiveTabId(resetId);
          return [
            {
              id: resetId,
              title: 'galaxy',
              url: null,
              history: [null],
              historyIndex: 0,
              isLoading: false,
              mode: settings.defaultProxyMode,
            },
          ];
        }
        const idx = prev.findIndex((t) => t.id === tabId);
        const filtered = prev.filter((t) => t.id !== tabId);
        if (tabId === activeTabId) {
          const fallback = filtered[Math.max(0, idx - 1)] || filtered[0];
          setActiveTabId(fallback.id);
        }
        return filtered;
      });
    },
    [activeTabId, settings.defaultProxyMode],
  );

  const handleGoBack = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== tabId || tab.historyIndex <= 0) return tab;
        const nextIndex = tab.historyIndex - 1;
        const targetUrl = tab.history[nextIndex];
        let label = 'galaxy';
        if (targetUrl) {
          try {
            label = new URL(targetUrl).hostname.replace(/^www\./, '');
          } catch {
            label = targetUrl;
          }
        }
        return {
          ...tab,
          url: targetUrl,
          title: label,
          historyIndex: nextIndex,
          isLoading: targetUrl !== null,
        };
      }),
    );
  }, []);

  const handleGoForward = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== tabId || tab.historyIndex >= tab.history.length - 1) return tab;
        const nextIndex = tab.historyIndex + 1;
        const targetUrl = tab.history[nextIndex];
        let label = 'galaxy';
        if (targetUrl) {
          try {
            label = new URL(targetUrl).hostname.replace(/^www\./, '');
          } catch {
            label = targetUrl;
          }
        }
        return {
          ...tab,
          url: targetUrl,
          title: label,
          historyIndex: nextIndex,
          isLoading: targetUrl !== null,
        };
      }),
    );
  }, []);

  const handleReloadTab = useCallback((tabId: string) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? {...t, isLoading: true} : t)));
    setReloadNonce((n) => n + 1);
  }, []);

  const handleToggleMode = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId
          ? {
              ...t,
              mode: t.mode === 'standard' ? 'reader' : 'standard',
              isLoading: t.url !== null,
            }
          : t,
      ),
    );
  }, []);

  const handleUpdateTabMeta = useCallback((tabId: string, title: string, url: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === tabId ? {...t, title, isLoading: false} : t)),
    );
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const updated = [...prev];
      if (updated[0].url === url) {
        updated[0] = {...updated[0], title};
      }
      return updated;
    });
  }, []);

  const handleTabLoaded = useCallback((tabId: string) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? {...t, isLoading: false} : t)));
  }, []);

  const handleAddShortcut = useCallback((name: string, url: string) => {
    const monogram = name.slice(0, 2).toUpperCase();
    setCustomShortcuts((prev) => [
      {
        id: `custom-${createId()}`,
        name,
        url,
        category: 'Custom',
        description: 'Custom pinned web shortcut.',
        monogram,
      },
      ...prev,
    ]);
  }, []);

  const handleRemoveShortcut = useCallback((id: string) => {
    setCustomShortcuts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleToggleBookmark = useCallback((title: string, url: string) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.url.toLowerCase() === url.toLowerCase());
      if (exists) {
        return prev.filter((b) => b.url.toLowerCase() !== url.toLowerCase());
      }
      return [{id: createId(), title: title || url, url, createdAt: Date.now()}, ...prev];
    });
  }, []);

  const handleAddBookmark = useCallback((title: string, url: string) => {
    setBookmarks((prev) => [{id: createId(), title, url, createdAt: Date.now()}, ...prev]);
  }, []);

  const handleRemoveBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<VoidSettings>) => {
    setSettings((prev) => ({...prev, ...patch}));
  }, []);

  const handleResetAll = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setCustomShortcuts([]);
    setBookmarks([]);
    setHistory([]);
    localStorage.removeItem(STORAGE_KEYS.settings);
    localStorage.removeItem(STORAGE_KEYS.shortcuts);
    localStorage.removeItem(STORAGE_KEYS.bookmarks);
    localStorage.removeItem(STORAGE_KEYS.history);
  }, []);

  const allShortcuts = [...customShortcuts, ...DEFAULT_SHORTCUTS];

  const navItems: {id: VoidSection; label: string}[] = [
    {id: 'browser', label: 'Browser'},
    {id: 'apps', label: 'Apps'},
    {id: 'games', label: 'Games'},
    {id: 'bookmarks', label: 'Bookmarks'},
    {id: 'settings', label: 'Settings'},
  ];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--void-bg)] text-[var(--void-text)]">
      {/* Three-Zone Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-[var(--void-border)] bg-[var(--void-surface)] px-5">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setSection('browser')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none"
        >
          {!emblemError ? (
            <img
              src={VOID_EMBLEM_IMAGE}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="h-6 w-6 rounded-full border border-[var(--void-border-strong)] object-cover"
            />
          ) : (
            <span className="h-4 w-4 rounded-full border-2 border-[var(--void-accent)]" />
          )}
          <span className="galaxy-wordmark text-2xl leading-none font-normal tracking-normal whitespace-nowrap shrink-0">
            galaxy
          </span>
        </button>

        {/* Zone 2: Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[var(--void-text)]' : 'text-[var(--void-muted)] hover:text-[var(--void-text)]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 -bottom-[17px] left-0 h-0.5 bg-[var(--void-accent)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setPanicActive(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--void-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--void-accent-ink)] transition-colors hover:bg-[var(--void-accent-hover)] whitespace-nowrap shrink-0"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>Panic Cover</span>
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {/* Keep ProxyBrowser mounted to preserve active tab state across section switches */}
        <div className={section === 'browser' ? 'h-full w-full' : 'hidden'}>
          <ProxyBrowser
            tabs={tabs}
            activeTabId={activeTabId}
            onSelectTab={setActiveTabId}
            onNewTab={handleNewTab}
            onCloseTab={handleCloseTab}
            onNavigateTab={navigateTab}
            onGoBack={handleGoBack}
            onGoForward={handleGoForward}
            onReloadTab={handleReloadTab}
            onToggleMode={handleToggleMode}
            onUpdateTabMeta={handleUpdateTabMeta}
            onTabLoaded={handleTabLoaded}
            reloadNonce={reloadNonce}
            searchEngine={settings.searchEngine}
            onChangeSearchEngine={(eng) => handleUpdateSettings({searchEngine: eng})}
            shortcuts={allShortcuts}
            onAddShortcut={handleAddShortcut}
            onRemoveShortcut={handleRemoveShortcut}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        </div>

        {section === 'apps' && (
          <AppsDirectory
            shortcuts={allShortcuts}
            onLaunchUrl={(url, title) => handleNewTab(url, title)}
          />
        )}

        {section === 'games' && <VoidArcade />}

        {section === 'bookmarks' && (
          <BookmarksHistoryView
            bookmarks={bookmarks}
            history={history}
            onOpenUrl={(url, title) => handleNewTab(url, title)}
            onAddBookmark={handleAddBookmark}
            onRemoveBookmark={handleRemoveBookmark}
            onClearHistory={() => setHistory([])}
          />
        )}

        {section === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onActivatePanic={() => setPanicActive(true)}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      {/* Compact Mobile Bottom Navigation (within 15% cap) */}
      <nav
        aria-label="Mobile navigation"
        className="flex h-12 shrink-0 items-center justify-around border-t border-[var(--void-border)] bg-[var(--void-surface)] px-2 md:hidden"
      >
        {navItems.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                active ? 'text-[var(--void-accent)]' : 'text-[var(--void-muted)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {panicActive && (
        <PanicDecoy panicKey={settings.panicKey} onRestore={() => setPanicActive(false)} />
      )}
    </div>
  );
}
