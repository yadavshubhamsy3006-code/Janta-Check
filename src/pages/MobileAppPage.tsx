import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  Smartphone,
  Terminal,
} from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { api } from '../lib/api';

export function MobileAppPage() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [apkStatus, setApkStatus] = useState<{
    apkAvailable: boolean;
    apkDownloadUrl: string | null;
    packageId: string;
    manifestUrl: string;
    twaManifestUrl: string;
    pwaReady: boolean;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://janta-check.app';
  const twaCommand = `npx @bubblewrap/cli init --manifest ${origin}/manifest.webmanifest && npx @bubblewrap/cli build`;
  const capacitorCommand = `npm run build && npx cap add android && npx cap sync android && npx cap open android`;

  useEffect(() => {
    api
      .getAppPackageStatus()
      .then((res) => setApkStatus(res))
      .catch(() => {
        setApkStatus({
          apkAvailable: false,
          apkDownloadUrl: null,
          packageId: 'org.jantacheck.civicapp',
          manifestUrl: '/manifest.webmanifest',
          twaManifestUrl: '/twa-manifest.json',
          pwaReady: true,
        });
      });
  }, []);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-20 md:pb-12">
      <PublicNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold tracking-wide text-[#10B981]">
            Access Janta Check Anywhere · Website &amp; Smartphone Options
          </p>
          <h1
            className="font-display font-extrabold tracking-tight text-[#14213D]"
            style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.75rem)', textWrap: 'balance' }}
          >
            Use as a Website or Install as a Mobile App
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Citizens without a laptop can open Janta Check directly in a phone browser, install it on
            their Android or iPhone home screen with 1 tap, or build a signed Android APK package.
          </p>
        </header>

        {/* Three Clear Mode Options */}
        <section className="grid lg:grid-cols-3 gap-6 items-stretch">
          {/* Option 1: Website */}
          <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center">
                <Globe className="w-5 h-5 text-[#14213D]" />
              </div>
              <p className="text-xs font-medium text-slate-500">Option 01 · Instant Browser Access</p>
              <h2 className="font-display text-xl font-bold text-[#14213D]">
                Open as Website
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Works directly in Chrome, Edge, or Safari on desktop and mobile phones with no storage
                download required.
              </p>
              <ul className="space-y-2 pt-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Full 3D Smart City Heatmap &amp; Live Map</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Phone camera photo upload &amp; AI triage</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span>Works on low-storage Android phones</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link
                to="/"
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#14213D] hover:bg-[#1e3159] transition-colors whitespace-nowrap"
              >
                Open Website Home
              </Link>
              <button
                type="button"
                onClick={() => copyText('url', origin)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-[#14213D] border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                {copiedId === 'url' ? (
                  <Check className="w-3.5 h-3.5 text-[#10B981]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'url' ? 'Copied Phone Link' : 'Copy Phone Link'}</span>
              </button>
            </div>
          </article>

          {/* Option 2: Installable Mobile App (PWA) */}
          <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-[#10B981]" />
              </div>
              <p className="text-xs font-medium text-[#10B981]">
                Option 02 · Recommended for Phones (Android &amp; iOS)
              </p>
              <h2 className="font-display text-xl font-bold text-[#14213D]">
                Install Phone App (PWA)
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Adds the Janta Check app icon to your phone’s Home Screen and App Drawer, launches
                full-screen without browser bars, and caches pages offline.
              </p>

              <div className="pt-2 space-y-2 text-xs text-slate-600">
                <p className="font-semibold text-[#14213D]">Android (Chrome):</p>
                <p>Tap Menu (⋮) → <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                <p className="font-semibold text-[#14213D] pt-1">iPhone / iPad (Safari):</p>
                <p>Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.</p>
              </div>
            </div>

            <div className="pt-2">
              {isInstalled ? (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-[#065F46] bg-emerald-50 border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                  <span>Already Running as Installed App</span>
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  onClick={() => {
                    void install();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#10B981] hover:bg-[#059669] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Install Janta Check App Now</span>
                </button>
              ) : (
                <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
                  {isIOS
                    ? 'Open in Safari and use Share → Add to Home Screen above.'
                    : 'Open this link on your Android phone in Chrome to trigger 1-tap installation.'}
                </p>
              )}
            </div>
          </article>

          {/* Option 3: Android APK Form */}
          <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-sky-50 flex items-center justify-center">
                <FileCode2 className="w-5 h-5 text-[#0284C7]" />
              </div>
              <p className="text-xs font-medium text-slate-500">
                Option 03 · Android Package ({apkStatus?.packageId || 'org.jantacheck.civicapp'})
              </p>
              <h2 className="font-display text-xl font-bold text-[#14213D]">
                Android APK Package
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Package Janta Check into a standard installable Android <code>.apk</code> using the
                included Trusted Web Activity (Bubblewrap) and Capacitor configurations.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {apkStatus?.apkAvailable && apkStatus.apkDownloadUrl ? (
                <a
                  href={apkStatus.apkDownloadUrl}
                  download="janta-check.apk"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#10B981] hover:bg-[#059669] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Android APK</span>
                </a>
              ) : (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  No pre-compiled <code>.apk</code> binary is hosted on this sandbox server yet. Use
                  Option 02 on your phone now, or build the APK below using the included Android configs.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <a
                  href="/twa-manifest.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#14213D] border border-slate-300 hover:bg-slate-50 whitespace-nowrap"
                >
                  <span>TWA Manifest</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="/manifest.webmanifest"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#14213D] border border-slate-300 hover:bg-slate-50 whitespace-nowrap"
                >
                  <span>Web Manifest</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </article>
        </section>

        {/* Ready-to-Run Android APK Build Instructions */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14213D] flex items-center gap-2">
                <Terminal className="w-5 h-5 text-[#10B981]" />
                <span>Generate Signed Android APK (`.apk`)</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Repository includes <code>capacitor.config.json</code>, <code>public/twa-manifest.json</code>, and <code>public/.well-known/assetlinks.json</code>.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#14213D]">
                  Method A: Bubblewrap TWA APK (From Live Web URL)
                </p>
                <button
                  type="button"
                  onClick={() => copyText('twa', twaCommand)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:underline"
                >
                  {copiedId === 'twa' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'twa' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-[#091326] text-slate-100 text-xs font-mono overflow-x-auto">
                {twaCommand}
              </pre>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#14213D]">
                  Method B: Capacitor Android Studio APK
                </p>
                <button
                  type="button"
                  onClick={() => copyText('cap', capacitorCommand)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:underline"
                >
                  {copiedId === 'cap' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'cap' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-[#091326] text-slate-100 text-xs font-mono overflow-x-auto">
                {capacitorCommand}
              </pre>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
