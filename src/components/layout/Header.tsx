import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { useTheme } from '@/context/ThemeContext';
import { useStreak } from '@/hooks/useStreak';
import { getRankFromXP, getXPProgress } from '@/lib/scoring';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/learn', label: 'Learn' },
  { to: '/score', label: 'Score' },
  { to: '/achievements', label: 'Achievements' },
  { to: '/settings', label: 'Settings' },
];

export function Header() {
  const { state } = useGame();
  const { theme, toggleTheme } = useTheme();
  const { currentStreak, isStreakActive } = useStreak();
  const rank = getRankFromXP(state.profile.totalXP);
  const xpProgress = getXPProgress(state.profile.totalXP);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    }
    if (mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <span className="font-display text-xl font-bold text-text-primary">
            Promptly
          </span>
          <span className="rounded bg-accent/20 px-1.5 py-0.5 font-mono text-sm text-accent">
            trainer
          </span>
        </Link>

        {/* Nav Links — desktop (md+ to fit 5 links comfortably) */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                location.pathname === link.to || (link.to !== '/' && location.pathname.startsWith(link.to))
                  ? 'bg-bg-card-alt text-text-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right side: streak + rank + theme toggle */}
        <div className="flex items-center gap-3">
          {/* Streak */}
          {currentStreak > 0 && (
            <div className="flex items-center gap-1 text-sm">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-score-orange">
                <path d="M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10z" fill="currentColor" opacity="0.25" />
                <path d="M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10z" />
              </svg>
              <span className="font-mono font-semibold text-score-orange">
                {currentStreak}
              </span>
            </div>
          )}

          {/* Rank badge — desktop */}
          <div className="hidden items-center gap-2 md:flex">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium text-text-secondary">
                {rank.title}
              </span>
              <div className="mt-0.5 h-1 w-16 overflow-hidden rounded-full bg-bg-card-alt">
                <motion.div
                  className="h-full rounded-full bg-accent"
                  initial={{ width: 0 }}
                  animate={{ width: `${xpProgress.percentage}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </div>
            <span className="font-mono text-sm text-text-muted">
              {state.profile.totalXP} XP
            </span>
          </div>

          {/* Theme toggle — always last */}
          <button
            onClick={toggleTheme}
            className="rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-bg-card-alt hover:text-text-primary"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            <motion.svg
              key={theme}
              initial={{ rotate: -30, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 0.2 }}
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {theme === 'dark' ? (
                <>
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </>
              ) : (
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              )}
            </motion.svg>
          </button>

          {/* Mobile hamburger button */}
          <div className="relative md:hidden" ref={menuRef}>
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-lg p-1.5 text-text-secondary hover:text-text-primary"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {mobileMenuOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </>
                )}
              </svg>
            </button>

            {/* Mobile dropdown menu */}
            <AnimatePresence>
              {mobileMenuOpen && (
                <motion.nav
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-48 origin-top-right overflow-hidden rounded-xl border border-border bg-bg-card shadow-lg"
                >
                  {navLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className={`block px-4 py-3 text-sm transition-colors ${
                        location.pathname === link.to
                          ? 'bg-accent/10 text-accent font-medium'
                          : 'text-text-secondary hover:bg-bg-card-alt hover:text-text-primary'
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}

                  {/* Rank info in mobile menu */}
                  <div className="border-t border-border px-4 py-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-text-secondary">{rank.title}</span>
                      <span className="font-mono text-text-muted">{state.profile.totalXP} XP</span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-bg-card-alt">
                      <motion.div
                        className="h-full rounded-full bg-accent"
                        initial={{ width: 0 }}
                        animate={{ width: `${xpProgress.percentage}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  </div>
                </motion.nav>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
