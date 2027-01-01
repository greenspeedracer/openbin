import { ChevronLeft, ChevronRight, LayoutDashboard, Menu, Package, ScanLine, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSlidingIndicator } from '@/lib/useSlidingIndicator';
import { cn } from '@/lib/utils';

const COLLAPSED_KEY = 'openbin-nav-collapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

interface BottomNavProps {
  onNavigate: (path: string) => void;
  onScanClick: () => void;
  onMoreClick: () => void;
  onAskAi?: () => void;
}

export function BottomNav({ onNavigate, onScanClick, onMoreClick, onAskAi }: BottomNavProps) {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(readCollapsed);

  useEffect(() => {
    if (!collapsed) return;
    document.documentElement.dataset.navCollapsed = '';
    return () => {
      delete document.documentElement.dataset.navCollapsed;
    };
  }, [collapsed]);

  function updateCollapsed(next: boolean) {
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
    } catch {}
  }

  const items = [
    { id: 'home', label: 'Home', icon: LayoutDashboard, action: () => onNavigate('/'), active: pathname === '/' },
    { id: 'bins', label: 'Bins', icon: Package, action: () => onNavigate('/bins'), active: pathname === '/bins' || pathname.startsWith('/bin/') },
    { id: 'scan', label: 'Scan', icon: ScanLine, action: () => onScanClick(), active: false },
    ...(onAskAi
      ? [{ id: 'ai', label: 'Ask AI', icon: Sparkles, action: onAskAi, active: false }]
      : []),
    { id: 'more', label: 'More', icon: Menu, action: () => onMoreClick(), active: false },
  ];

  const activeId = items.find((i) => i.active)?.id ?? null;
  const { containerRef, setButtonRef, indicator, animate } = useSlidingIndicator(activeId);

  return (
    <nav
      aria-label="Main navigation"
      className={cn('fixed bottom-0 z-[55] lg:hidden print-hide', collapsed ? 'right-0' : 'left-0 right-0')}
      style={{ paddingBottom: 'var(--safe-bottom)' }}
    >
      {collapsed && (
        <button
          type="button"
          aria-label="Show navigation"
          onClick={() => updateCollapsed(false)}
          className="mr-4 mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--bottom-bar-border)] text-[var(--text-secondary)] shadow-lg"
          style={{ background: 'var(--bottom-bar-bg)' }}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}
      <div
        ref={containerRef}
        className={cn(
          'relative mx-3 mb-1 items-center justify-around px-1.5 rounded-[var(--radius-xl)] border border-[var(--bottom-bar-border)]',
          collapsed ? 'hidden' : 'flex',
        )}
        style={{
          height: 'var(--bottom-bar-height)',
          background: 'var(--bottom-bar-bg)',
        }}
      >
        {/* Sliding active indicator */}
        {indicator && (
          <div
            aria-hidden
            className="absolute top-1.5 bottom-1.5 rounded-[var(--radius-lg)]"
            style={{
              left: indicator.left,
              width: indicator.width,
              background: 'var(--tab-pill-bg)',
              transition: animate ? 'left 200ms ease-out, width 200ms ease-out' : 'none',
            }}
          />
        )}
        {items.map(({ id, label, icon: Icon, action, active }) => (
          <button
            key={id}
            ref={setButtonRef(id)}
            type="button"
            onClick={action}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative z-10 flex flex-col items-center justify-center gap-[1px] flex-1 h-full',
              active ? 'text-[var(--accent)]' : id === 'ai' ? 'text-[var(--text-tertiary)] dark:text-[var(--ai-accent)]' : 'text-[var(--text-tertiary)]',
            )}
          >
            <Icon
              className="h-[22px] w-[22px] transition-colors duration-200 motion-reduce:transition-none"
              strokeWidth={active ? 2.2 : 1.8}
              {...(id === 'ai' ? { stroke: 'url(#ai-icon-gradient)' } : {})}
            />
            <span className="text-[10px] font-medium leading-tight transition-colors duration-200 motion-reduce:transition-none">
              {label}
            </span>
          </button>
        ))}
        <button
          type="button"
          aria-label="Hide navigation"
          onClick={() => updateCollapsed(true)}
          className="relative z-10 flex h-full w-8 shrink-0 items-center justify-center text-[var(--text-tertiary)]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </nav>
  );
}
