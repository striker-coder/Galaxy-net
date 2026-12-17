import {useMemo, useState} from 'react';
import {ArrowUpRight, Search} from 'lucide-react';
import type {ShortcutItem} from '../types/void';

interface AppsDirectoryProps {
  shortcuts: ShortcutItem[];
  onLaunchUrl: (url: string, title?: string) => void;
}

const CATEGORIES = ['All', 'Media', 'Custom'] as const;

export function AppsDirectory({shortcuts, onLaunchUrl}: AppsDirectoryProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shortcuts.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q)
      );
    });
  }, [shortcuts, search, category]);

  const extractDomain = (rawUrl: string): string => {
    try {
      return new URL(rawUrl).hostname.replace(/^www\./, '');
    } catch {
      return rawUrl;
    }
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 border-b border-[var(--void-border)] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--void-text)] sm:text-3xl">
              Web Apps Directory
            </h1>
            <p className="mt-1.5 text-sm text-[var(--void-muted)]">
              Launch reference libraries, lightweight search engines, and reading portals inside a proxied tab.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--void-subtle)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter apps..."
              aria-label="Filter web apps"
              className="h-10 w-full rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] pr-3 pl-9 text-sm text-[var(--void-text)] placeholder:text-[var(--void-subtle)] focus:border-[var(--void-accent)] focus:outline-none focus-visible:outline-none"
            />
          </div>
        </div>

        {/* Category Segmented Controls */}
        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
                    : 'bg-[var(--void-surface)] text-[var(--void-muted)] border border-[var(--void-border)] hover:text-[var(--void-text)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Apps Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-10 text-center">
            <p className="text-sm font-medium text-[var(--void-text)]">No matching apps found</p>
            <p className="mt-1 text-xs text-[var(--void-muted)]">
              Adjust your search filter or add a custom shortcut from galaxy Home.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
              }}
              className="mt-4 rounded-lg bg-[var(--void-elevated)] px-4 py-2 text-xs font-medium text-[var(--void-text)] hover:bg-[var(--void-hover)]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onLaunchUrl(app.url, app.name)}
                className="group flex flex-col justify-between rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-5 text-left transition-colors hover:border-[var(--void-border-strong)] hover:bg-[var(--void-elevated)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] font-display text-sm font-semibold text-[var(--void-text)]">
                        {app.monogram}
                      </span>
                      <div>
                        <h2 className="font-display text-base font-semibold text-[var(--void-text)]">
                          {app.name}
                        </h2>
                        <p className="text-xs text-[var(--void-subtle)]">
                          {app.category} <span aria-hidden="true">·</span> {extractDomain(app.url)}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--void-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--void-text)]" />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--void-muted)]">
                    {app.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
