import {useEffect, useState} from 'react';
import {ArrowRight, Image, Plus, Search, Trash2, X} from 'lucide-react';
import {SEARCH_ENGINES, VOID_EMBLEM_IMAGE, WALLPAPER_PRESETS} from '../data/voidCatalog';
import type {SearchEngineId, ShortcutItem, VoidSettings} from '../types/void';
import {VoidStarfield} from './VoidStarfield';
import {WallpaperControls} from './WallpaperControls';

interface VoidHomeProps {
  searchEngine: SearchEngineId;
  onChangeSearchEngine: (engine: SearchEngineId) => void;
  onNavigate: (queryOrUrl: string) => void;
  shortcuts: ShortcutItem[];
  onAddShortcut: (name: string, url: string) => void;
  onRemoveShortcut: (id: string) => void;
  settings: VoidSettings;
  onUpdateSettings: (patch: Partial<VoidSettings>) => void;
}

export function VoidHome({
  searchEngine,
  onChangeSearchEngine,
  onNavigate,
  shortcuts,
  onAddShortcut,
  onRemoveShortcut,
  settings,
  onUpdateSettings,
}: VoidHomeProps) {
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [emblemBroken, setEmblemBroken] = useState(false);
  const [backdropBroken, setBackdropBroken] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showWallpaperModal, setShowWallpaperModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const formattedDate = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onNavigate(trimmed);
  };

  const handleCreateShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    let cleanUrl = newUrl.trim();
    if (!cleanName || !cleanUrl) {
      setFormError('Enter both a name and web address.');
      return;
    }
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }
    try {
      const parsed = new URL(cleanUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setFormError('Only HTTP and HTTPS links are supported.');
        return;
      }
      onAddShortcut(cleanName, parsed.toString());
      setNewName('');
      setNewUrl('');
      setFormError('');
      setShowAddModal(false);
    } catch {
      setFormError('Please enter a valid web address.');
    }
  };

  const pinned = shortcuts.slice(0, 8);
  const engine = SEARCH_ENGINES[searchEngine];

  const activeWallpaperSrc =
    settings.wallpaperId === 'custom'
      ? settings.customWallpaperUrl || null
      : WALLPAPER_PRESETS.find((p) => p.id === settings.wallpaperId)?.src ?? null;

  useEffect(() => {
    setBackdropBroken(false);
  }, [activeWallpaperSrc]);

  return (
    <div className="relative flex min-h-full w-full flex-col items-center justify-center overflow-y-auto px-6 py-12">
      {activeWallpaperSrc && !backdropBroken && (
        <img
          src={activeWallpaperSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBackdropBroken(true)}
          style={{
            opacity: settings.wallpaperOpacity / 100,
            filter: settings.wallpaperBlur > 0 ? `blur(${settings.wallpaperBlur}px)` : undefined,
            transform: settings.wallpaperBlur > 0 ? 'scale(1.06)' : undefined,
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-200"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(124,92,255,0.08) 0%, rgba(7,7,10,0.72) 58%, var(--void-bg) 100%)',
        }}
      />
      <VoidStarfield enabled={settings.starfieldEnabled} />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
        {/* Emblem & Brand Anchor */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-[var(--void-border-strong)] bg-[var(--void-surface)]">
            {!emblemBroken ? (
              <img
                src={VOID_EMBLEM_IMAGE}
                alt="galaxy emblem"
                referrerPolicy="no-referrer"
                onError={() => setEmblemBroken(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="h-5 w-5 rounded-full border-2 border-[var(--void-accent)]" />
            )}
          </div>
          <h1
            className="galaxy-wordmark py-1 text-6xl leading-tight font-normal tracking-normal sm:text-7xl"
            style={{textWrap: 'balance'}}
          >
            galaxy
          </h1>
          <p className="mt-2 font-mono text-xs text-[var(--void-muted)] tabular-nums">
            {formattedTime} <span aria-hidden="true">·</span> {formattedDate}
          </p>
        </div>

        {/* Void v6 Omnibox */}
        <form onSubmit={handleSubmit} className="w-full">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--void-border-strong)] bg-[var(--void-surface)] p-1.5 transition-colors focus-within:border-[var(--void-accent)]">
            <label htmlFor="void-home-engine" className="sr-only">
              Search engine
            </label>
            <select
              id="void-home-engine"
              value={searchEngine}
              onChange={(e) => onChangeSearchEngine(e.target.value as SearchEngineId)}
              className="h-10 shrink-0 rounded-lg bg-[var(--void-elevated)] px-3 text-xs font-medium text-[var(--void-text)] transition-colors hover:bg-[var(--void-hover)] focus:outline-none focus-visible:outline-none"
            >
              {Object.values(SEARCH_ENGINES).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>

            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none ml-2 h-4 w-4 shrink-0 text-[var(--void-subtle)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={engine.placeholder}
                aria-label="Search or enter URL"
                className="h-10 w-full bg-transparent px-3 text-sm text-[var(--void-text)] placeholder:text-[var(--void-subtle)] focus:outline-none focus-visible:outline-none"
                autoFocus
              />
            </div>

            <button
              type="submit"
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--void-accent)] px-4 text-xs font-semibold text-[var(--void-accent-ink)] transition-colors hover:bg-[var(--void-accent-hover)] whitespace-nowrap"
            >
              <span>Browse</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>

        {/* Pinned Quick Access */}
        <div className="mt-8 w-full">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-medium text-[var(--void-muted)]">Quick Access</h2>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1 text-xs font-medium text-[var(--void-muted)] transition-colors hover:text-[var(--void-text)] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Shortcut</span>
            </button>
          </div>

          <div
            className={`grid gap-2.5 ${
              pinned.length <= 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {pinned.map((item) => (
              <div
                key={item.id}
                className="group relative flex items-center gap-3 rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-3 transition-colors hover:border-[var(--void-border-strong)] hover:bg-[var(--void-elevated)]"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(item.url)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] font-display text-xs font-semibold text-[var(--void-text)]">
                    {item.monogram}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[var(--void-text)]">
                      {item.name}
                    </span>
                    <span className="block truncate text-xs text-[var(--void-subtle)]">
                      {item.category}
                    </span>
                  </span>
                </button>
                {item.category === 'Custom' && (
                  <button
                    type="button"
                    onClick={() => onRemoveShortcut(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded p-1 text-[var(--void-subtle)] opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom-Right Quick Wallpaper Button */}
      <button
        type="button"
        onClick={() => setShowWallpaperModal(true)}
        className="fixed right-5 bottom-16 z-20 flex items-center gap-1.5 rounded-lg border border-[var(--void-border-strong)] bg-[var(--void-surface)]/90 px-3 py-2 text-xs font-medium text-[var(--void-muted)] backdrop-blur-sm transition-colors hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)] md:bottom-5 whitespace-nowrap"
      >
        <Image className="h-3.5 w-3.5" />
        <span>Wallpaper</span>
      </button>

      {/* Wallpaper Customizer Modal */}
      {showWallpaperModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallpaper-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[var(--void-border-strong)] bg-[var(--void-bg)] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 id="wallpaper-modal-title" className="font-display text-lg font-semibold text-[var(--void-text)]">
                  Customize Background
                </h3>
                <p className="text-xs text-[var(--void-muted)]">
                  Choose a space preset, upload your own image, or tune opacity and blur.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWallpaperModal(false)}
                aria-label="Close wallpaper customizer"
                className="rounded-lg p-1.5 text-[var(--void-muted)] hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <WallpaperControls settings={settings} onUpdateSettings={onUpdateSettings} compact />
          </div>
        </div>
      )}

      {/* Add Shortcut Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-shortcut-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--void-border-strong)] bg-[var(--void-surface)] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 id="add-shortcut-title" className="font-display text-lg font-semibold text-[var(--void-text)]">
                Add Quick Shortcut
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setFormError('');
                }}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[var(--void-muted)] hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateShortcut} className="space-y-4">
              <div>
                <label htmlFor="shortcut-name" className="mb-1.5 block text-xs font-medium text-[var(--void-muted)]">
                  Label
                </label>
                <input
                  id="shortcut-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Khan Academy"
                  className="w-full rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 py-2 text-sm text-[var(--void-text)] placeholder:text-[var(--void-subtle)] focus:border-[var(--void-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="shortcut-url" className="mb-1.5 block text-xs font-medium text-[var(--void-muted)]">
                  Web Address
                </label>
                <input
                  id="shortcut-url"
                  type="text"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://www.khanacademy.org"
                  className="w-full rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 py-2 font-mono text-xs text-[var(--void-text)] placeholder:text-[var(--void-subtle)] focus:border-[var(--void-accent)] focus:outline-none"
                />
              </div>
              {formError && <p className="text-xs text-red-400">{formError}</p>}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setFormError('');
                  }}
                  className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--void-muted)] hover:bg-[var(--void-elevated)] hover:text-[var(--void-text)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--void-accent)] px-4 py-2 text-xs font-semibold text-[var(--void-accent-ink)] hover:bg-[var(--void-accent-hover)]"
                >
                  Save Shortcut
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
