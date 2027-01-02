'use client';

import { localDemoWrites } from '@/lib/demoMode';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface TopBarProps {
  onSelectSection?: (section: 'explore' | 'matatu' | 'saved') => void;
  activeSection?: 'explore' | 'matatu' | 'saved';
}

export default function TopBar({ onSelectSection, activeSection }: TopBarProps) {
  const pathname = usePathname();
  const isHome = pathname === '/';

  const linkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
      active
        ? 'text-primary border-accent'
        : 'text-secondary border-transparent hover:text-primary'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-primary whitespace-nowrap shrink-0"
        >
          Smart Soko
        </Link>

        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {isHome && onSelectSection ? (
            <>
              <button
                type="button"
                onClick={() => onSelectSection('explore')}
                className={linkClass(activeSection === 'explore')}
              >
                Explore
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('matatu')}
                className={linkClass(activeSection === 'matatu')}
              >
                Matatu
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('saved')}
                className={linkClass(activeSection === 'saved')}
              >
                Saved
              </button>
            </>
          ) : (
            <>
              <Link href="/" className={linkClass(isHome)}>
                Explore
              </Link>
              <Link href="/?view=matatu" className={linkClass(false)}>
                Matatu
              </Link>
              <Link href="/?view=saved" className={linkClass(false)}>
                Saved
              </Link>
            </>
          )}
          {localDemoWrites && <Link href="/admin" className={linkClass(pathname === '/admin')}>
            Moderation
          </Link>}
        </nav>

        {localDemoWrites && <Link
          href="/submit"
          className="bg-accent text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
        >
          Add Listing
        </Link>}
      </div>
    </header>
  );
}
