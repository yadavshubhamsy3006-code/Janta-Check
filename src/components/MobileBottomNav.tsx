import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Camera, Home, MapPin, Smartphone } from 'lucide-react';

export function MobileBottomNav() {
  const location = useLocation();

  const publicPaths = ['/', '/explore', '/map', '/analytics', '/projects', '/mobile-app', '/login', '/register'];
  const showBar =
    publicPaths.includes(location.pathname) || location.pathname.startsWith('/report/');

  if (!showBar) return null;

  const tabs = [
    { label: 'Home', to: '/', icon: Home },
    { label: 'Live Map', to: '/map', icon: MapPin },
    { label: 'Report', to: '/report', icon: Camera },
    { label: 'App / APK', to: '/mobile-app', icon: Smartphone },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200"
    >
      <div className="grid grid-cols-4 h-full">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = location.pathname === tab.to;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors ${
                active ? 'text-[#10B981] font-semibold' : 'text-slate-600 hover:text-[#14213D]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px] leading-tight mt-0.5 whitespace-nowrap">
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
