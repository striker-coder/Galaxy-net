import {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Globe,
  Home,
  Lock,
  Plus,
  RotateCw,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import {SEARCH_ENGINES} from '../data/voidCatalog';
import type {
  BookmarkItem,
  ProxyMode,
  ProxyTab,
  SearchEngineId,
  ShortcutItem,
  VoidSettings,
} from '../types/void';
import {VoidHome} from './VoidHome';

interface ProxyBrowserProps {
  tabs: ProxyTab[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  onNewTab: (initialUrl?: string) => void;
  onCloseTab: (tabId: string) => void;
  onNavigateTab: (tabId: string, url: string | null) => void;
  onGoBack: (tabId: string) => void;
  onGoForward: (tabId: string) => void;
  onReloadTab: (tabId: string) => void;
  onToggleMode: (tabId: string) => void;
  onUpdateTabMeta: (tabId: string, title: string, url: string) => void;
  onTabLoaded: (tabId: string) => void;
  reloadNonce: number;
  searchEngine: SearchEngineId;
  onChangeSearchEngine: (engine: SearchEngineId) => void;
  shortcuts: ShortcutItem[];
  onAddShortcut: (name: string, url: string) => void;
  onRemoveShortcut: (id: string) => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (title: string, url: string) => void;
  settings: VoidSettings;
  onUpdateSettings: (patch: Partial<VoidSettings>) => void;
}

export function resolveOmniboxInput(raw: string, searchEngine: SearchEngineId): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return `${SEARCH_ENGINES[searchEngine].searchUrl}${encodeURIComponent(trimmed)}`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const looksLikeDomain =
    !/\s/.test(trimmed) &&
    /^[a-z0-9.-]+\.[a-z]{2,}(?:[/:?#].*)?$/i.test(trimmed);

  if (looksLikeDomain) {
    return `https://${trimmed}`;
  }

  return `${SEARCH_ENGINES[searchEngine].searchUrl}${encodeURIComponent(trimmed)}`;
}

export function buildProxySrc(url: string, mode: ProxyMode, nonce: number): string {
  return `/api/proxy?url=${encodeURIComponent(url)}&mode=${mode}&frame=1&_r=${nonce}`;
}

export function ProxyBrowser({
  tabs,
  activeTabId,
  onSelectTab,
  onNewTab,
  onCloseTab,
  onNavigateTab,
  onGoBack,
  onGoForward,
  onReloadTab,
  onToggleMode,
  onUpdateTabMeta,
  onTabLoaded,
  reloadNonce,
  searchEngine,
  onChangeSearchEngine,
  shortcuts,
  onAddShortcut,
  onRemoveShortcut,
  bookmarks,
  onToggleBookmark,
  settings,
  onUpdateSettings,
}: ProxyBrowserProps) {
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const [addressInput, setAddressInput] = useState(activeTab?.url || '');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setAddressInput(activeTab?.url || '');
  }, [activeTab?.id, activeTab?.url]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'void-navigate' && typeof data.url === 'string') {
        if (/^https?:\/\//i.test(data.url)) {
          onNavigateTab(activeTab.id, data.url);
        }
      } else if (data.type === 'void-meta' && typeof data.url === 'string') {
        const cleanTitle = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : data.url;
        onUpdateTabMeta(activeTab.id, cleanTitle, data.url);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [activeTab.id, onNavigateTab, onUpdateTabMeta]);

  const handleOmniboxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolved = resolveOmniboxInput(addressInput, searchEngine);
    if (!resolved) return;
    onNavigateTab(activeTab.id, resolved);
  };

  const handleHomeOmnibox = (input: string) => {
    const resolved = resolveOmniboxInput(input, searchEngine);
    if (!resolved) return;
    onNavigateTab(activeTab.id, resolved);
  };

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const isBookmarked = Boolean(
    activeTab.url && bookmarks.some((b) => b.url.toLowerCase() === activeTab.url?.toLowerCase()),
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--void-bg)]">
      {/* Multi-Tab Strip */}
      <div className="flex h-10 shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--void-border)] bg-[var(--void-surface)] px-3">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              className={`group flex h-8 max-w-[200px] min-w-[120px] shrink-0 items-center gap-2 rounded-lg px-2.5 text-xs transition-colors ${
                isActive
                  ? 'bg-[var(--void-elevated)] text-[var(--void-text)] border border-[var(--void-border-strong)]'
                  : 'text-[var(--void-muted)] hover:bg-[var(--void-hover)] hover:text-[var(--void-text)]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left focus:outline-none"
              >
                <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--void-subtle)]" />
                <span className="truncate font-medium">{tab.title}</span>
              </button>
              <button
                type="button"
                onClick={() => onCloseTab(tab.id)}
                aria-label={`Close ${tab.title}`}
                className="shrink-0 rounded p-0.5 text-[var(--void-subtle)] transition-colors hover:bg-[var(--void-hover)] hover:text-[var(--void-text)]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => onNewTab()}
          aria-label="Open new tab"
          className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--void-muted)] transition-colors hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Browser Address & Control Bar */}
      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--void-border)] bg-[var(--void-surface)] px-3 py-2">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={() => onGoBack(activeTab.id)}
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--void-muted)] transition-colors hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)] disabled:opacity-35 disabled:pointer-events-none"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={() => onGoForward(activeTab.id)}
            aria-label="Forward"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--void-muted)] transition-colors hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)] disabled:opacity-35 disabled:pointer-events-none"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!activeTab.url}
            onClick={() => onReloadTab(activeTab.id)}
            aria-label="Reload page"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--void-muted)] transition-colors hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)] disabled:opacity-35 disabled:pointer-events-none"
          >
            <RotateCw className={`h-4 w-4 ${activeTab.isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab(activeTab.id, null)}
            aria-label="Void Home"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--void-muted)] transition-colors hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)]"
          >
            <Home className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleOmniboxSubmit} className="flex min-w-0 flex-1 items-center">
          <div className="flex h-9 w-full items-center gap-2 rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 transition-colors focus-within:border-[var(--void-accent)]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--void-subtle)]" />
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder={SEARCH_ENGINES[searchEngine].placeholder}
              aria-label="Web address or search query"
              className="w-full min-w-0 bg-transparent font-mono text-xs text-[var(--void-text)] placeholder:font-sans placeholder:text-[var(--void-subtle)] focus:outline-none focus-visible:outline-none"
            />
            {activeTab.url && (
              <button
                type="button"
                onClick={() => onToggleBookmark(activeTab.title, activeTab.url!)}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
                className={`shrink-0 rounded p-1 transition-colors ${
                  isBookmarked
                    ? 'text-[var(--void-accent)]'
                    : 'text-[var(--void-subtle)] hover:text-[var(--void-text)]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>
        </form>

        <button
          type="button"
          onClick={() => onToggleMode(activeTab.id)}
          title={
            activeTab.mode === 'reader'
              ? 'Safe Reader strips page scripts for clean reading'
              : 'Standard mode preserves full page layout'
          }
          className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab.mode === 'reader'
              ? 'border-[var(--void-accent)] bg-[var(--void-accent-soft)] text-[var(--void-text)]'
              : 'border-[var(--void-border)] bg-[var(--void-elevated)] text-[var(--void-muted)] hover:text-[var(--void-text)]'
          }`}
        >
          {activeTab.mode === 'reader' ? (
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--void-accent)]" />
          ) : (
            <Shield className="h-3.5 w-3.5" />
          )}
          <span>{activeTab.mode === 'reader' ? 'Safe Reader' : 'Standard'}</span>
        </button>
      </div>

      {/* Main Browser Viewport */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {activeTab.isLoading && activeTab.url && (
          <div className="absolute top-0 right-0 left-0 z-20 h-0.5 bg-[var(--void-border)]">
            <div className="h-full w-1/3 animate-pulse bg-[var(--void-accent)]" />
          </div>
        )}

        {activeTab.url === null ? (
          <VoidHome
            searchEngine={searchEngine}
            onChangeSearchEngine={onChangeSearchEngine}
            onNavigate={handleHomeOmnibox}
            shortcuts={shortcuts}
            onAddShortcut={onAddShortcut}
            onRemoveShortcut={onRemoveShortcut}
            settings={settings}
            onUpdateSettings={onUpdateSettings}
          />
        ) : (
          <iframe
            ref={iframeRef}
            key={`${activeTab.id}-${activeTab.url}-${activeTab.mode}-${reloadNonce}`}
            src={buildProxySrc(activeTab.url, activeTab.mode, reloadNonce)}
            title={activeTab.title}
            sandbox="allow-scripts allow-forms allow-popups"
            referrerPolicy="no-referrer"
            onLoad={() => onTabLoaded(activeTab.id)}
            className="h-full w-full border-0 bg-[#0b0c10]"
          />
        )}
      </div>
    </div>
  );
}
