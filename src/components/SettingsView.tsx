import {useState} from 'react';
import {Check, Copy, Eye, RotateCcw} from 'lucide-react';
import {CLOAK_PRESETS, SEARCH_ENGINES, VOID_THEMES} from '../data/voidCatalog';
import type {ProxyMode, SearchEngineId, VoidSettings, VoidThemeId} from '../types/void';
import {WallpaperControls} from './WallpaperControls';

interface SettingsViewProps {
  settings: VoidSettings;
  onUpdateSettings: (patch: Partial<VoidSettings>) => void;
  onActivatePanic: () => void;
  onResetAll: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onActivatePanic,
  onResetAll,
}: SettingsViewProps) {
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const embedSnippet = `<iframe src="${currentUrl}" style="position:fixed;inset:0;width:100%;height:100%;border:none;margin:0;padding:0;overflow:hidden;z-index:999999;"></iframe>`;

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      setCopiedSnippet(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="border-b border-[var(--void-border)] pb-6">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--void-text)] sm:text-3xl">
            Workspace & Cloaking Settings
          </h1>
          <p className="mt-1.5 text-sm text-[var(--void-muted)]">
            Customize tab appearance, proxy behavior, panic keybinds, and visual themes.
          </p>
        </div>

        {/* Tab Cloaker */}
        <section className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--void-text)]">Tab Cloaker</h2>
              <p className="text-xs text-[var(--void-muted)]">
                Disguise the browser tab title and icon immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={onActivatePanic}
              className="flex items-center gap-1.5 self-start rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] px-3.5 py-2 text-xs font-medium text-[var(--void-text)] hover:bg-[var(--void-elevated)] whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Panic Cover</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {Object.values(CLOAK_PRESETS).map((preset) => {
              const active = settings.cloakPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onUpdateSettings({cloakPreset: preset.id})}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--void-accent)] bg-[var(--void-accent-soft)]'
                      : 'border-[var(--void-border)] bg-[var(--void-surface)] hover:bg-[var(--void-elevated)]'
                  }`}
                >
                  <img
                    src={preset.faviconSvg}
                    alt=""
                    aria-hidden="true"
                    className="h-6 w-6 shrink-0 rounded"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--void-text)]">{preset.label}</p>
                    <p className="truncate text-xs text-[var(--void-subtle)]">{preset.tabTitle}</p>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onUpdateSettings({cloakPreset: 'custom'})}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                settings.cloakPreset === 'custom'
                  ? 'border-[var(--void-accent)] bg-[var(--void-accent-soft)]'
                  : 'border-[var(--void-border)] bg-[var(--void-surface)] hover:bg-[var(--void-elevated)]'
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--void-border-strong)] bg-[var(--void-elevated)] font-mono text-xs text-[var(--void-text)]">
                Aa
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--void-text)]">Custom Title</p>
                <p className="truncate text-xs text-[var(--void-subtle)]">{settings.customCloakTitle || 'Study Notes'}</p>
              </div>
            </button>
          </div>

          {settings.cloakPreset === 'custom' && (
            <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4">
              <label htmlFor="custom-cloak-input" className="mb-1.5 block text-xs font-medium text-[var(--void-muted)]">
                Custom Browser Tab Title
              </label>
              <input
                id="custom-cloak-input"
                type="text"
                value={settings.customCloakTitle}
                onChange={(e) => onUpdateSettings({customCloakTitle: e.target.value})}
                placeholder="Study Notes"
                className="h-9 w-full max-w-sm rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 text-sm text-[var(--void-text)] focus:border-[var(--void-accent)] focus:outline-none"
              />
            </div>
          )}
        </section>

        {/* Panic Key & Embed */}
        <section className="grid grid-cols-1 gap-6 border-t border-[var(--void-border)] pt-6 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-5">
            <h2 className="font-display text-base font-semibold text-[var(--void-text)]">Panic Cover Shortcut</h2>
            <p className="mt-1 text-xs text-[var(--void-muted)]">
              Press this key anywhere outside text inputs to toggle the academic notes cover screen.
            </p>
            <div className="mt-4 flex items-center gap-2">
              {(['\\', ']', 'Escape'] as const).map((keyVal) => {
                const active = settings.panicKey === keyVal;
                return (
                  <button
                    key={keyVal}
                    type="button"
                    onClick={() => onUpdateSettings({panicKey: keyVal})}
                    className={`rounded-lg border px-3.5 py-2 font-mono text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--void-accent)] bg-[var(--void-accent)] text-[var(--void-accent-ink)]'
                        : 'border-[var(--void-border)] bg-[var(--void-elevated)] text-[var(--void-text)] hover:bg-[var(--void-hover)]'
                    }`}
                  >
                    {keyVal === '\\' ? 'Backslash (\\)' : keyVal === ']' ? 'Bracket (])' : 'Escape'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-5">
            <h2 className="font-display text-base font-semibold text-[var(--void-text)]">Cloaked Frame Snippet</h2>
            <p className="mt-1 text-xs text-[var(--void-muted)]">
              Copy this full-viewport frame snippet for embedding inside a blank wrapper page.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <code className="block flex-1 truncate rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 py-2 font-mono text-xs text-[var(--void-muted)]">
                {embedSnippet}
              </code>
              <button
                type="button"
                onClick={handleCopySnippet}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--void-elevated)] px-3 text-xs font-medium text-[var(--void-text)] hover:bg-[var(--void-hover)]"
              >
                {copiedSnippet ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSnippet ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Visual Theme & Wallpaper */}
        <section className="space-y-4 border-t border-[var(--void-border)] pt-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--void-text)]">Theme & Wallpaper</h2>
            <p className="text-xs text-[var(--void-muted)]">
              Select a color theme, pick a backdrop preset, or upload a custom wallpaper.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {VOID_THEMES.map((theme) => {
              const active = settings.theme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onUpdateSettings({theme: theme.id as VoidThemeId})}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--void-accent)] bg-[var(--void-accent-soft)]'
                      : 'border-[var(--void-border)] bg-[var(--void-surface)] hover:bg-[var(--void-elevated)]'
                  }`}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-white/20"
                    style={{backgroundColor: theme.swatch}}
                  />
                  <span className="truncate text-xs font-medium text-[var(--void-text)]">{theme.label}</span>
                </button>
              );
            })}
          </div>

          <WallpaperControls settings={settings} onUpdateSettings={onUpdateSettings} />
        </section>

        {/* Search & Proxy Defaults */}
        <section className="grid grid-cols-1 gap-6 border-t border-[var(--void-border)] pt-6 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-5">
            <label htmlFor="default-engine" className="font-display text-base font-semibold text-[var(--void-text)]">
              Default Search Engine
            </label>
            <p className="mt-1 text-xs text-[var(--void-muted)]">
              Used whenever non-URL queries are entered in the omnibox.
            </p>
            <select
              id="default-engine"
              value={settings.searchEngine}
              onChange={(e) => onUpdateSettings({searchEngine: e.target.value as SearchEngineId})}
              className="mt-3 h-10 w-full rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 text-sm text-[var(--void-text)] focus:border-[var(--void-accent)] focus:outline-none"
            >
              {Object.values(SEARCH_ENGINES).map((eng) => (
                <option key={eng.id} value={eng.id}>
                  {eng.label}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-5">
            <label htmlFor="default-mode" className="font-display text-base font-semibold text-[var(--void-text)]">
              Default Proxy Mode
            </label>
            <p className="mt-1 text-xs text-[var(--void-muted)]">
              Standard keeps layout scripts; Safe Reader strips remote scripts.
            </p>
            <select
              id="default-mode"
              value={settings.defaultProxyMode}
              onChange={(e) => onUpdateSettings({defaultProxyMode: e.target.value as ProxyMode})}
              className="mt-3 h-10 w-full rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] px-3 text-sm text-[var(--void-text)] focus:border-[var(--void-accent)] focus:outline-none"
            >
              <option value="standard">Standard Proxy</option>
              <option value="reader">Safe Reader (No Remote Scripts)</option>
            </select>
          </div>
        </section>

        {/* Reset */}
        <section className="flex flex-col items-start justify-between gap-4 border-t border-[var(--void-border)] pt-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--void-text)]">Restore Defaults</h2>
            <p className="text-xs text-[var(--void-muted)]">
              Reset custom shortcuts, theme preferences, and cloaking presets.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetAll}
            className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Workspace</span>
          </button>
        </section>
      </div>
    </div>
  );
}
