import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGE_LABELS } from '../lib/i18n';
import type { SupportedLanguage } from '../types/civic';
import { PWAInstallButton } from './PWAInstallButton';

export function PublicNavbar() {
  const { user } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: t.nav.home, to: '/' },
    { label: t.nav.explore, to: '/explore' },
    { label: t.nav.liveMap, to: '/map' },
    { label: t.nav.analytics, to: '/analytics' },
    { label: t.nav.projects, to: '/projects' },
  ];

  const isActive = (to: string) => location.pathname === to;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#091326]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-3 lg:gap-5">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 shrink-0"
        >
          <img
            src="/assets/aistudio/janta_check_logo_under_1mb_152579a9.jpg"
            alt="Janta Check Official Logo"
            referrerPolicy="no-referrer"
            className="h-10 lg:h-12 w-auto object-contain rounded-md shrink-0"
          />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#14213D] dark:text-white whitespace-nowrap">
            Janta Check
          </span>
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                isActive(item.to)
                  ? 'text-[#14213D] dark:text-white border-[#10B981]'
                  : 'border-transparent hover:text-[#14213D] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {item.label}
            </Link>
          ))}
          {location.pathname === '/' && (
            <>
              <a
                href="#how-it-works"
                className="hidden xl:inline-block whitespace-nowrap shrink-0 hover:text-[#14213D] dark:hover:text-white transition-colors py-1"
              >
                {t.nav.howItWorks}
              </a>
              <a
                href="#about-us"
                className="hidden xl:inline-block whitespace-nowrap shrink-0 hover:text-[#14213D] dark:hover:text-white transition-colors py-1"
              >
                {t.nav.aboutUs}
              </a>
            </>
          )}
          <Link
            to={user ? '/dashboard' : '/login'}
            className="whitespace-nowrap shrink-0 hover:text-[#14213D] dark:hover:text-white transition-colors py-1"
          >
            {user ? t.nav.dashboard : t.nav.login}
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            data-testid="theme-toggle-btn"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to Light Day Mode' : 'Switch to Dark Night Mode'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 text-[#14213D] dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700/90 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <div className="inline-flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-slate-50 dark:bg-slate-800/90">
            <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 shrink-0" aria-hidden="true" />
            <select
              aria-label="Select platform language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="text-xs font-medium text-[#14213D] dark:text-slate-100 bg-transparent focus:outline-none cursor-pointer"
            >
              {(['en', 'hi', 'kn'] as SupportedLanguage[]).map((lang) => (
                <option key={lang} value={lang} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {LANGUAGE_LABELS[lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden sm:inline-flex">
            <PWAInstallButton variant="navbar" />
          </div>
          <Link
            to="/report"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#14213D] dark:bg-[#0ea5e9] hover:bg-[#1e3159] dark:hover:bg-[#0284c7] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.reportIssue}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091326] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to={user ? '/dashboard' : '/login'}
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {user ? t.nav.dashboard : t.nav.login}
          </Link>
          <button
            type="button"
            onClick={() => {
              toggleTheme();
              setMobileOpen(false);
            }}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Night Mode'}</span>
          </button>
          <Link
            to="/mobile-app"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#10B981] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Phone App &amp; Android APK
          </Link>
          <Link
            to="/report"
            onClick={() => setMobileOpen(false)}
            className="block w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#14213D] dark:bg-[#0ea5e9]"
          >
            {t.nav.reportIssue}
          </Link>
        </div>
      )}
    </header>
  );
}
