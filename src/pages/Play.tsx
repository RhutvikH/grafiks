import { PlayArena } from '@/play/PlayArena'
import { ChromeLinks, Wordmark } from '@/components/shell/ChromeLinks'

export function Play() {
  return (
    <div className="flex h-full flex-col bg-ink">
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
        <Wordmark />
        <span className="hidden text-sm text-muted sm:inline">Match vs AI · WebGL · click to lock mouse</span>
        <ChromeLinks current="/play" />
      </header>
      <div className="min-h-0 flex-1">
        <PlayArena height="100%" />
      </div>
    </div>
  )
}
