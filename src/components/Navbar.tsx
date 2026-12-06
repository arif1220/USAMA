import { useState } from 'react';
import { Bell, ChevronDown, LogOut, Menu, Phone, ShieldCheck, User, X } from 'lucide-react';
import { useDealership } from '../context/DealershipContext';
import { BUSINESS_INFO } from '../types';
import { BrandLogo } from './BrandLogo';

export type ActivePage = 'storefront' | 'admin' | 'bookings';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
  onOpenNotifications: () => void;
}

export function Navbar({ activePage, onNavigate, onOpenNotifications }: NavbarProps) {
  const { authUser, userProfile, isStaffOrAdmin, unreadCount, signInWithGoogle, signOut } =
    useDealership();
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (page: ActivePage, sectionId?: string) => {
    setMobileOpen(false);
    setAccountOpen(false);
    onNavigate(page, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF7] border-b border-[#C99A2E]/40 shadow-[0_4px_24px_-12px_rgba(140,98,8,0.2)]">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-[74px] flex items-center justify-between gap-6">
        {/* Zone 1: Luxury Car Silhouette Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('storefront', 'hero')}
          className="cursor-pointer shrink-0 text-left"
        >
          <BrandLogo tone="light" />
        </button>

        {/* Zone 2: Clean Single-Line Navigation */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#3B2E16]">
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'showroom-3d')}
            className="whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9E720B] transition-colors"
          >
            3D Showroom
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'collection')}
            className="whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9E720B] transition-colors"
          >
            Our Collection
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'booking')}
            className="whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9E720B] transition-colors"
          >
            Book a Car
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'about')}
            className="whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9E720B] transition-colors"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'contact')}
            className="whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9E720B] transition-colors"
          >
            Contact
          </button>
          {authUser && (
            <button
              type="button"
              onClick={() => handleNavClick(isStaffOrAdmin ? 'admin' : 'bookings')}
              className={`whitespace-nowrap shrink-0 cursor-pointer font-semibold transition-colors ${
                activePage === 'admin' || activePage === 'bookings'
                  ? 'text-[#855D06] underline underline-offset-8 decoration-[#B8860B]'
                  : 'text-[#855D06] hover:text-[#1C1508]'
              }`}
            >
              {isStaffOrAdmin ? 'Admin Dashboard' : 'My Bookings'}
            </button>
          )}
        </nav>

        {/* Zone 3: Direct Call / Account & Notifications */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href={BUSINESS_INFO.telHref}
            className="hidden xl:inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#3B2E16] hover:text-[#855D06] whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5 text-[#B8860B]" />
            {BUSINESS_INFO.displayPhone}
          </a>

          {authUser ? (
            <>
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Open notifications"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#C99A2E]/45 bg-[#FBF6E8] text-[#241A08] hover:border-[#855D06] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#241A08] text-[#F5DC84] text-[11px] font-mono font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#1C1508] bg-[#FBF6E8] hover:bg-[#F3E6C3] border border-[#C99A2E]/50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#9E720B]" />
                  <span className="max-w-[120px] truncate">
                    {userProfile?.displayName || authUser.displayName || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#6E5629]" />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-[#FFFEF9] border border-[#C99A2E]/50 rounded-xl py-2 z-50 shadow-xl">
                    <div className="px-4 py-2 border-b border-[#EEDFA9]">
                      <p className="text-sm font-semibold text-[#1C1508] truncate">
                        {userProfile?.displayName || authUser.displayName}
                      </p>
                      <p className="text-xs text-[#6E5629] truncate">{authUser.email}</p>
                      <p className="text-xs font-semibold text-[#855D06] mt-1 capitalize">
                        Role: {userProfile?.role || 'customer'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavClick('bookings')}
                      className="w-full text-left px-4 py-2.5 text-sm text-[#3B2E16] hover:bg-[#FBF6E8] flex items-center gap-2 cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#9E720B]" />
                      My Rental Bookings
                    </button>
                    {isStaffOrAdmin && (
                      <button
                        type="button"
                        onClick={() => handleNavClick('admin')}
                        className="w-full text-left px-4 py-2.5 text-sm text-[#3B2E16] hover:bg-[#FBF6E8] flex items-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#9E720B]" />
                        Admin Dashboard
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        void signOut();
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-rose-700 hover:bg-rose-50 flex items-center gap-2 border-t border-[#EEDFA9] mt-1 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-xs sm:text-sm font-bold text-[#1C1508] bg-gradient-to-r from-[#C89B2B] via-[#E2BE53] to-[#C89B2B] hover:brightness-105 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#C99A2E]/45 text-[#1C1508] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#C99A2E]/35 bg-[#FFFDF7] px-6 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'showroom-3d')}
            className="block w-full text-left py-2 text-sm font-medium text-[#1C1508]"
          >
            3D Showroom
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'collection')}
            className="block w-full text-left py-2 text-sm font-medium text-[#1C1508]"
          >
            Our Collection
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'booking')}
            className="block w-full text-left py-2 text-sm font-medium text-[#1C1508]"
          >
            Book a Car
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'why-us')}
            className="block w-full text-left py-2 text-sm font-medium text-[#1C1508]"
          >
            Why Choose Us
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'about')}
            className="block w-full text-left py-2 text-sm font-medium text-[#1C1508]"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('storefront', 'contact')}
            className="block w-full text-left py-2 text-sm font-medium text-[#1C1508]"
          >
            Contact &amp; Map
          </button>
          <a
            href={BUSINESS_INFO.telHref}
            className="block w-full text-left py-2 text-sm font-mono font-semibold text-[#855D06]"
          >
            Call {BUSINESS_INFO.displayPhone}
          </a>
          {authUser && (
            <>
              <button
                type="button"
                onClick={() => handleNavClick('bookings')}
                className="block w-full text-left py-2 text-sm font-medium text-[#1C1508]"
              >
                My Rental Bookings
              </button>
              {isStaffOrAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavClick('admin')}
                  className="block w-full text-left py-2 text-sm font-semibold text-[#855D06]"
                >
                  Admin Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOut();
                }}
                className="block w-full text-left py-2 text-sm font-medium text-rose-700"
              >
                Sign Out
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
