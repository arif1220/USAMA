import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle, Phone, X } from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { BrandLogo } from './components/BrandLogo';
import { CompareBarModal } from './components/CompareBarModal';
import { CustomerBookingsView } from './components/CustomerBookingsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type ActivePage } from './components/Navbar';
import { NotificationDrawer } from './components/NotificationDrawer';
import { StorefrontView } from './components/StorefrontView';
import { VehicleDetailModal } from './components/VehicleDetailModal';
import { DealershipProvider, useDealership } from './context/DealershipContext';
import { BUSINESS_INFO, VEHICLE_CATEGORIES, type DriveOption, type Vehicle, type VehicleCategory } from './types';
import { buildDirectWhatsAppUrl } from './utils/validation';

function DealershipShell() {
  const { vehicles, toastMessage, clearToast, showToast } = useDealership();

  const [activePage, setActivePage] = useState<ActivePage>('storefront');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'All' | VehicleCategory>('All');
  const [selectedVehicleModal, setSelectedVehicleModal] = useState<Vehicle | null>(null);
  const [bookingTarget, setBookingTarget] = useState<{
    vehicle: Vehicle;
    driveOption?: DriveOption;
  } | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Listen for Google Maps Platform Demo Key quota exhaustion events
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const handleNavigate = useCallback((page: ActivePage, sectionId?: string) => {
    setActivePage(page);
    if (page === 'storefront' && sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleConsumeBookingTarget = useCallback(() => {
    setBookingTarget(null);
  }, []);

  const handleToggleCompare = (vehicleId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(vehicleId)) {
        return prev.filter((id) => id !== vehicleId);
      }
      if (prev.length >= 3) {
        showToast('You can compare up to 3 vehicles side by side.', 'info');
        return prev;
      }
      return [...prev, vehicleId];
    });
  };

  const comparedVehicles = useMemo(
    () => vehicles.filter((v) => compareIds.includes(v.id)),
    [vehicles, compareIds]
  );

  const footerWhatsappUrl = buildDirectWhatsAppUrl();

  return (
    <div className="relative min-h-screen flex flex-col bg-[#FBF6E8] text-[#1C1508]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      <main className="flex-1">
        {activePage === 'storefront' && (
          <StorefrontView
            vehicles={vehicles}
            selectedCategoryFilter={selectedCategoryFilter}
            onChangeCategoryFilter={setSelectedCategoryFilter}
            onSelectVehicleModal={(v) => setSelectedVehicleModal(v)}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onOpenCompare={() => setCompareOpen(true)}
            bookingTarget={bookingTarget}
            onConsumeBookingTarget={handleConsumeBookingTarget}
          />
        )}

        {activePage === 'bookings' && (
          <CustomerBookingsView onBackToShowroom={() => handleNavigate('storefront')} />
        )}

        {activePage === 'admin' && (
          <AdminPanelView onExitAdmin={() => handleNavigate('storefront')} />
        )}
      </main>

      {/* ── 7. LIGHT GOLDEN FOOTER ─────────────────────────────────────────────────── */}
      {activePage !== 'admin' && (
        <footer className="bg-gradient-to-b from-[#F5E8C3] to-[#EAD69E] text-[#241A08] border-t border-[#C99A2E]/50">
          <div className="max-w-[1440px] mx-auto px-6 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr] gap-10">
            {/* Brand & Tagline */}
            <div className="space-y-4 min-w-0">
              <BrandLogo showTagline tone="light" layout="footer" />
              <p className="text-xs text-[#4E3D1E] leading-relaxed max-w-sm">
                Premium cars on rent in Sahiwal — luxury sedans, 4x4 SUVs, family cars, and VIP
                wedding limousines near Daewoo Terminal.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <a
                  href={BUSINESS_INFO.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="px-3 py-1.5 text-xs font-semibold border border-[#C99A2E]/60 bg-[#FFFCF3] text-[#1C1508] rounded-lg hover:bg-[#241A08] hover:text-[#F5DC84] transition-colors"
                >
                  Facebook
                </a>
                <a
                  href={BUSINESS_INFO.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="px-3 py-1.5 text-xs font-semibold border border-[#C99A2E]/60 bg-[#FFFCF3] text-[#1C1508] rounded-lg hover:bg-[#241A08] hover:text-[#F5DC84] transition-colors"
                >
                  Instagram
                </a>
              </div>
            </div>

            {/* Quick Navigation */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#855D06] mb-4">
                Quick Navigation
              </h3>
              <ul className="space-y-2.5 text-sm font-medium text-[#3B2E16]">
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavigate('storefront', 'hero')}
                    className="hover:text-[#855D06] transition-colors cursor-pointer"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavigate('storefront', 'showroom-3d')}
                    className="hover:text-[#855D06] transition-colors cursor-pointer"
                  >
                    3D Virtual Showroom
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavigate('storefront', 'collection')}
                    className="hover:text-[#855D06] transition-colors cursor-pointer"
                  >
                    Our Car Collection
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavigate('storefront', 'booking')}
                    className="hover:text-[#855D06] transition-colors cursor-pointer"
                  >
                    Car Booking System
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavigate('storefront', 'why-us')}
                    className="hover:text-[#855D06] transition-colors cursor-pointer"
                  >
                    Why Choose Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleNavigate('storefront', 'contact')}
                    className="hover:text-[#855D06] transition-colors cursor-pointer"
                  >
                    Contact &amp; Map
                  </button>
                </li>
              </ul>
            </div>

            {/* Vehicle Categories */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#855D06] mb-4">
                Vehicle Categories
              </h3>
              <ul className="space-y-2.5 text-sm font-medium text-[#3B2E16]">
                {VEHICLE_CATEGORIES.map((category) => (
                  <li key={category}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategoryFilter(category);
                        handleNavigate('storefront', 'collection');
                      }}
                      className="hover:text-[#855D06] transition-colors cursor-pointer text-left"
                    >
                      {category}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Details & WhatsApp */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#855D06] mb-4">
                Contact Details
              </h3>
              <p className="text-sm text-[#1C1508] font-bold">{BUSINESS_INFO.contactPerson}</p>
              <p className="text-xs text-[#4E3D1E]">{BUSINESS_INFO.location}</p>
              <a
                href={BUSINESS_INFO.telHref}
                className="inline-flex items-center gap-2 font-mono text-sm font-bold text-[#855D06] hover:underline"
              >
                <Phone className="w-4 h-4" />
                {BUSINESS_INFO.displayPhone}
              </a>
              <div className="pt-2">
                <a
                  href={footerWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#241A08] hover:bg-[#38290E] text-[#F5DC84] text-xs font-bold uppercase tracking-wider rounded-lg transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  Book on WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-[#C99A2E]/40 px-6 py-5 text-center text-xs text-[#4E3D1E]">
            © {new Date().getFullYear()} {BUSINESS_INFO.brandName} · Sahiwal, Pakistan · &ldquo;
            {BUSINESS_INFO.tagline}&rdquo;
          </div>
        </footer>
      )}

      <VehicleDetailModal
        vehicle={selectedVehicleModal}
        onClose={() => setSelectedVehicleModal(null)}
        onBookNow={(v, driveOption) => {
          setBookingTarget({ vehicle: v, driveOption });
          setActivePage('storefront');
        }}
      />

      <NotificationDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      <CompareBarModal
        vehicles={comparedVehicles}
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
        onBookNow={(v) => {
          setBookingTarget({ vehicle: v });
          setActivePage('storefront');
        }}
      />

      {toastMessage && (
        <div
          role="status"
          className={`fixed top-20 right-6 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-xl flex items-start gap-3 text-sm ${
            toastMessage.type === 'error'
              ? 'bg-rose-50 border-rose-300 text-rose-950'
              : toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-[#FFFEF9] border-[#C99A2E]/60 text-[#1C1508]'
          }`}
        >
          <span className="flex-1 leading-snug font-medium">{toastMessage.text}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Dismiss message"
            className="text-[#5A4622] hover:text-[#1C1508] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DealershipProvider>
        <DealershipShell />
      </DealershipProvider>
    </ErrorBoundary>
  );
}
