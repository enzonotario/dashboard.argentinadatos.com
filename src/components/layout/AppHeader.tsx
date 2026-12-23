import { useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { MagnifyingGlass, Moon, Sun } from '@phosphor-icons/react'
import { AppNavigation } from '@/components/layout/AppNavigation'
import { MobileNavSheet } from '@/components/layout/MobileNavSheet'
import { sectionNavForPath } from '@/components/layout/site-pages'
import { Button } from '@/components/ui/button'
import { CommandPalette } from '@/features/search/CommandPalette'
import { shortcutLabel, useSearchHotkey } from '@/features/search/use-search-hotkey'
import { useTheme } from '@/hooks/use-theme'
import { cn } from '@/lib/utils'

export function AppHeader() {
  const { theme, toggleTheme } = useTheme()
  const [searchOpen, setSearchOpen] = useState(false)
  useSearchHotkey(setSearchOpen)
  const shortcut = shortcutLabel()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const inSection = Boolean(sectionNavForPath(pathname))

  return (
    <header className="border-border bg-panel sticky top-0 z-40 border-b">
      <div
        className={cn(
          'mx-auto flex h-11 items-center gap-2 px-3 md:gap-3',
          inSection ? 'max-w-none' : 'max-w-[1400px]',
        )}
      >
        <Link
          to="/"
          className="min-w-0 truncate font-mono text-[11px] font-medium tracking-tight whitespace-nowrap uppercase"
        >
          ArgentinaDatos <span className="text-dashboard-accent">Dashboard</span>
        </Link>

        <div className="hidden min-w-0 flex-1 md:block">
          <AppNavigation />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            onClick={() => setSearchOpen(true)}
            aria-label="Buscar"
          >
            <MagnifyingGlass />
          </Button>

          <div className="relative hidden w-56 shrink-0 md:block">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Buscar"
              aria-keyshortcuts="Control+K Meta+K"
              className="border-input text-muted-foreground hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-ring/50 flex h-7 w-full items-center gap-1.5 rounded-lg border pr-1.5 pl-2 text-xs outline-none focus-visible:ring-3"
            >
              <MagnifyingGlass className="size-3.5 shrink-0" />
              <span className="flex-1 truncate text-left">Buscar…</span>
              <kbd className="border-border text-muted-foreground rounded border px-1 font-mono text-[10px]">
                {shortcut}
              </kbd>
            </button>
          </div>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'
            }
          >
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>

          <MobileNavSheet />
        </div>

        <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
      </div>
    </header>
  )
}
