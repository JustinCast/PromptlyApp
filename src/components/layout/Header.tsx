import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/context/GameContext';
import { useStreak } from '@/hooks/useStreak';
import { getRankFromXP, getXPProgress } from '@/lib/scoring';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/score', label: 'Score' },
  { to: '/achievements', label: 'Achievements' },
  { to: '/settings', label: 'Settings' },
];

export function Header() {
  const { state } = useGame();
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
          <span className="rounded bg-accent/20 px-1.5 py-0.5 font-mono text-xs text-accent">
            trainer
          </span>
        </Link>

        {/* Nav Links — desktop */}
        <nav className="hidden items-center gap-1 sm:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                location.pathname === link.to
                  ? 'bg-bg-card-alt text-text-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right side: streak + rank */}
        <div className="flex items-center gap-3">
          {/* Streak */}
          {currentStreak > 0 && (
            <motion.div
              className="flex items-center gap-1 text-sm"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
            >
              <motion.span
                animate={isStreakActive ? { scale: [1, 1.2, 1] } : {}}
                transition={{ repeat: Infinity, duration: 2 }}
                className="text-base"
              >
                🔥
              </motion.span>
              <span className="font-mono font-semibold text-score-orange">
                {currentStreak}
              </span>
            </motion.div>
          )}

          {/* Rank badge — desktop */}
          <div className="hidden items-center gap-2 sm:flex">
            <div className="flex flex-col items-end">
              <span className="text-xs font-medium text-text-secondary">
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
            <span className="font-mono text-xs text-text-muted">
              {state.profile.totalXP} XP
            </span>
          </div>

          {/* Mobile hamburger button */}
          <div className="relative sm:hidden" ref={menuRef}>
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
                    <div className="flex items-center justify-between text-xs">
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
