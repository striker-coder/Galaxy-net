import {useMemo, useState} from 'react';
import {ArrowUpRight, Bookmark, Clock, Plus, Search, Trash2} from 'lucide-react';
import type {BookmarkItem, HistoryEntry} from '../types/void';

interface BookmarksHistoryViewProps {
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  onOpenUrl: (url: string, title?: string) => void;
  onAddBookmark: (title: string, url: string) => void;
  onRemoveBookmark: (id: string) => void;
  onClearHistory: () => void;
}

export function BookmarksHistoryView({
  bookmarks,
  history,
  onOpenUrl,
  onAddBookmark,
  onRemoveBookmark,
  onClearHistory,
}: BookmarksHistoryViewProps) {
  const [tab, setTab] = useState<'bookmarks' | 'history'>('bookmarks');
  const [filter, setFilter] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [error, setError] = useState('');

  const filteredBookmarks = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return bookmarks;
    return bookmarks.filter(
      (b) => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q),
    );
  }, [bookmarks, filter]);

  const filteredHistory = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) => h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q),
    );
  }, [history, filter]);

  const handleSaveBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    let url = newUrl.trim();
    if (!title || !url) {
      setError('Enter both a title and URL.');
      return;
    }
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('Only HTTP and HTTPS URLs are permitted.');
        return;
      }
      onAddBookmark(title, parsed.toString());
      setNewTitle('');
      setNewUrl('');
      setError('');
    } catch {
      setError('Invalid web address.');
    }
  };

  const formatTimestamp = (ts: number): string => {
    return new Date(ts).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-4 border-b border-[var(--void-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--void-text)] sm:text-3xl">
              Library & Session History
            </h1>
            <p className="mt-1.5 text-sm text-[var(--void-muted)]">
              Saved links and recent proxied pages stored locally in this browser.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] p-1">
            <button
              type="button"
              onClick={() => setTab('bookmarks')}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'bookmarks'
                  ? 'bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
                  : 'text-[var(--void-muted)] hover:text-[var(--void-text)]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Bookmarks</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'history'
                  ? 'bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
                  : 'text-[var(--void-muted)] hover:text-[var(--void-text)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>History</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--void-subtle)]" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`Search ${tab}...`}
              aria-label={`Search ${tab}`}
              className="h-10 w-full rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] pr-3 pl-9 text-sm text-[var(--void-text)] placeholder:text-[var(--void-subtle)] focus:border-[var(--void-accent)] focus:outline-none focus-visible:outline-none"
            />
          </div>

          {tab === 'history' && history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] px-4 text-xs font-medium text-[var(--void-muted)] transition-colors hover:border-red-500/40 hover:text-red-400 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {tab === 'bookmarks' && (
          <form
            onSubmit={handleSaveBookmark}
            className="mt-5 flex flex-col gap-2.5 rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Bookmark title"
              aria-label="Bookmark title"
              className="h-9 flex-1 rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 text-xs text-[var(--void-text)] placeholder:text-[var(--void-subtle)] focus:border-[var(--void-accent)] focus:outline-none"
            />
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://example.org"
              aria-label="Bookmark URL"
              className="h-9 flex-[1.5] rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 font-mono text-xs text-[var(--void-text)] placeholder:text-[var(--void-subtle)] focus:border-[var(--void-accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--void-accent)] px-4 text-xs font-semibold text-[var(--void-accent-ink)] hover:bg-[var(--void-accent-hover)] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Bookmark</span>
            </button>
          </form>
        )}
        {error && tab === 'bookmarks' && <p className="mt-2 text-xs text-red-400">{error}</p>}

        {/* List View */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)]">
          {tab === 'bookmarks' ? (
            filteredBookmarks.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-[var(--void-text)]">No saved bookmarks yet</p>
                <p className="mt-1 text-xs text-[var(--void-muted)]">
                  Click the bookmark icon in the browser address bar or add one above.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--void-border)]">
                {filteredBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-[var(--void-elevated)]"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenUrl(bm.url, bm.title)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left focus:outline-none"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--void-text)]">{bm.title}</p>
                        <p className="truncate font-mono text-xs text-[var(--void-subtle)]">{bm.url}</p>
                      </div>
                      <span className="hidden shrink-0 font-mono text-xs text-[var(--void-muted)] tabular-nums sm:inline">
                        {formatTimestamp(bm.createdAt)}
                      </span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenUrl(bm.url, bm.title)}
                        aria-label={`Open ${bm.title}`}
                        className="rounded-lg p-2 text-[var(--void-muted)] hover:bg-[var(--void-hover)] hover:text-[var(--void-text)]"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.id)}
                        aria-label={`Delete ${bm.title}`}
                        className="rounded-lg p-2 text-[var(--void-subtle)] hover:bg-[var(--void-hover)] hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : filteredHistory.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-[var(--void-text)]">History is empty</p>
              <p className="mt-1 text-xs text-[var(--void-muted)]">
                Pages you browse through the proxy will appear here for quick re-entry.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--void-border)]">
              {filteredHistory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenUrl(item.url, item.title)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[var(--void-elevated)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--void-text)]">{item.title}</p>
                    <p className="truncate font-mono text-xs text-[var(--void-subtle)]">{item.url}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-[var(--void-muted)] tabular-nums">
                    {formatTimestamp(item.visitedAt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
