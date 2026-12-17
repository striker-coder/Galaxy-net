import {useRef, useState} from 'react';
import {Image, Link2, Trash2, Upload} from 'lucide-react';
import {WALLPAPER_PRESETS} from '../data/voidCatalog';
import type {VoidSettings} from '../types/void';

interface WallpaperControlsProps {
  settings: VoidSettings;
  onUpdateSettings: (patch: Partial<VoidSettings>) => void;
  compact?: boolean;
}

function isSafeImageInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function compressUploadedImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl.startsWith('data:image/')) {
        reject(new Error('Unsupported image format.'));
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 1920;
        const maxHeight = 1080;
        let {width, height} = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => reject(new Error('Failed to decode image.'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function WallpaperControls({settings, onUpdateSettings, compact = false}: WallpaperControlsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState(
    settings.wallpaperId === 'custom' && settings.customWallpaperUrl.startsWith('http')
      ? settings.customWallpaperUrl
      : '',
  );
  const [error, setError] = useState('');
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      setError('Upload a PNG, JPG, WebP, or GIF image.');
      return;
    }
    try {
      const compressed = await compressUploadedImage(file);
      setError('');
      setUrlInput('');
      onUpdateSettings({
        wallpaperId: 'custom',
        customWallpaperUrl: compressed,
      });
    } catch {
      setError('Could not process that image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!isSafeImageInput(trimmed)) {
      setError('Enter a valid HTTPS or HTTP image URL.');
      return;
    }
    setError('');
    onUpdateSettings({
      wallpaperId: 'custom',
      customWallpaperUrl: trimmed,
    });
  };

  const handleClearCustom = () => {
    setUrlInput('');
    setError('');
    onUpdateSettings({
      wallpaperId: 'obsidian-horizon',
      customWallpaperUrl: '',
    });
  };

  return (
    <div className="space-y-4">
      {/* Preset Grid */}
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-5'}`}>
        {WALLPAPER_PRESETS.map((preset) => {
          const active = settings.wallpaperId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setError('');
                onUpdateSettings({wallpaperId: preset.id});
              }}
              className={`group overflow-hidden rounded-xl border text-left transition-colors ${
                active
                  ? 'border-[var(--void-accent)] bg-[var(--void-accent-soft)]'
                  : 'border-[var(--void-border)] bg-[var(--void-surface)] hover:border-[var(--void-border-strong)]'
              }`}
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[var(--void-bg)]">
                {preset.src && !brokenThumbs[preset.id] ? (
                  <img
                    src={preset.src}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenThumbs((prev) => ({...prev, [preset.id]: true}))}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#07070a] text-[var(--void-subtle)]">
                    <Image className="h-4 w-4" />
                  </div>
                )}
              </div>
              <div className="px-2.5 py-2">
                <p className="truncate text-xs font-medium text-[var(--void-text)]">{preset.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Upload & Image URL */}
      <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[var(--void-text)]">Custom Wallpaper</p>
            <p className="text-xs text-[var(--void-muted)]">Upload an image from your device or link an image URL.</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--void-border-strong)] bg-[var(--void-elevated)] px-3 text-xs font-medium text-[var(--void-text)] transition-colors hover:bg-[var(--void-hover)] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Image</span>
            </button>
            {settings.wallpaperId === 'custom' && settings.customWallpaperUrl && (
              <button
                type="button"
                onClick={handleClearCustom}
                aria-label="Remove custom wallpaper"
                className="flex h-8 items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleApplyUrl} className="flex items-center gap-2">
          <div className="relative flex flex-1 items-center">
            <Link2 className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--void-subtle)]" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/wallpaper.jpg"
              aria-label="Custom wallpaper URL"
              className="h-9 w-full rounded-lg border border-[var(--void-border)] bg-[var(--void-elevated)] pr-3 pl-8 font-mono text-xs text-[var(--void-text)] placeholder:font-sans placeholder:text-[var(--void-subtle)] focus:border-[var(--void-accent)] focus:outline-none focus-visible:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-9 shrink-0 rounded-lg bg-[var(--void-accent)] px-3.5 text-xs font-semibold text-[var(--void-accent-ink)] hover:bg-[var(--void-accent-hover)] whitespace-nowrap"
          >
            Apply URL
          </button>
        </form>
        {error && <p className="text-xs text-red-400">{error}</p>}
      </div>

      {/* Opacity & Blur Sliders */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--void-text)]">Wallpaper Brightness</span>
            <span className="font-mono text-[var(--void-muted)] tabular-nums">{settings.wallpaperOpacity}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={90}
            step={5}
            value={settings.wallpaperOpacity}
            onChange={(e) => onUpdateSettings({wallpaperOpacity: Number(e.target.value)})}
            aria-label="Wallpaper brightness"
            className="w-full accent-[var(--void-accent)]"
          />
        </div>

        <div className="rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--void-text)]">Backdrop Blur</span>
            <span className="font-mono text-[var(--void-muted)] tabular-nums">{settings.wallpaperBlur}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={16}
            step={2}
            value={settings.wallpaperBlur}
            onChange={(e) => onUpdateSettings({wallpaperBlur: Number(e.target.value)})}
            aria-label="Backdrop blur"
            className="w-full accent-[var(--void-accent)]"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4">
        <div>
          <p className="text-sm font-medium text-[var(--void-text)]">Ambient Starfield Overlay</p>
          <p className="text-xs text-[var(--void-muted)]">
            Render subtle drifting stars over the home backdrop.
          </p>
        </div>
        <input
          type="checkbox"
          checked={settings.starfieldEnabled}
          onChange={(e) => onUpdateSettings({starfieldEnabled: e.target.checked})}
          className="h-4 w-4 accent-[var(--void-accent)]"
        />
      </label>
    </div>
  );
}
