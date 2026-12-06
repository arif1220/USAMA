import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  MapPin,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useDealership } from '../context/DealershipContext';
import {
  formatPKR,
  HERO_SLIDES,
  WHY_CHOOSE_US_PILLARS,
} from '../data/seedVehicles';
import {
  BUSINESS_INFO,
  DRIVE_OPTIONS,
  VEHICLE_CATEGORIES,
  type DriveOption,
  type Vehicle,
  type VehicleCategory,
} from '../types';
import { buildDirectWhatsAppUrl, validateBookingInput } from '../utils/validation';
import { Home3DShowroomStage } from './Home3DShowroomStage';
import { SahiwalLocationMap } from './SahiwalLocationMap';
import { VehicleImage } from './VehicleImage';

interface StorefrontViewProps {
  vehicles: Vehicle[];
  selectedCategoryFilter: 'All' | VehicleCategory;
  onChangeCategoryFilter: (cat: 'All' | VehicleCategory) => void;
  onSelectVehicleModal: (vehicle: Vehicle) => void;
  compareIds: string[];
  onToggleCompare: (vehicleId: string) => void;
  onOpenCompare: () => void;
  bookingTarget: { vehicle: Vehicle; driveOption?: DriveOption } | null;
  onConsumeBookingTarget: () => void;
}

const DURATION_OPTIONS = [
  '1 Day (24 Hours)',
  '2 Days',
  '3 Days',
  '5 Days',
  '1 Week (7 Days)',
  'Wedding / Event (12 Hours)',
  'Monthly Corporate Rental',
];

const SLIDE_TRANSITION = {
  duration: 0.55,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function StorefrontView({
  vehicles,
  selectedCategoryFilter,
  onChangeCategoryFilter,
  onSelectVehicleModal,
  compareIds,
  onToggleCompare,
  onOpenCompare,
  bookingTarget,
  onConsumeBookingTarget,
}: StorefrontViewProps) {
  const { authUser, userProfile, submitBooking, showToast } = useDealership();

  const [searchQuery, setSearchQuery] = useState('');
  const bookingSectionRef = useRef<HTMLElement | null>(null);

  // Automated Hero Slide Showcase State
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [heroAutoPlay, setHeroAutoPlay] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [heroHovered, setHeroHovered] = useState(false);

  // Car Booking System Form State
  const [customerName, setCustomerName] = useState(
    userProfile?.displayName || authUser?.displayName || ''
  );
  const [customerPhone, setCustomerPhone] = useState(userProfile?.phone || '');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(vehicles[0]?.id || '');
  const [pickupLocation, setPickupLocation] = useState('Near Daewoo Terminal, Sahiwal');
  const [destination, setDestination] = useState('');
  const [pickupDate, setPickupDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [returnDate, setReturnDate] = useState(() => {
    const next = new Date();
    next.setDate(next.getDate() + 1);
    return next.toISOString().split('T')[0];
  });
  const [rentalDuration, setRentalDuration] = useState(DURATION_OPTIONS[0]);
  const [driveOption, setDriveOption] = useState<DriveOption>('With Driver');
  const [requirements, setRequirements] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [submittedConfirmation, setSubmittedConfirmation] = useState<{
    bookingId: string;
    vehicleName: string;
    driveOption: DriveOption;
    whatsappUrl: string;
  } | null>(null);

  // Auto-advance hero slider
  useEffect(() => {
    if (!heroAutoPlay || heroHovered) return;
    const timer = window.setInterval(() => {
      setSlideDirection(1);
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [heroAutoPlay, heroHovered]);

  const goToSlide = (nextIdx: number) => {
    const normalized = ((nextIdx % HERO_SLIDES.length) + HERO_SLIDES.length) % HERO_SLIDES.length;
    setSlideDirection(nextIdx >= slideIndex ? 1 : -1);
    setSlideIndex(normalized);
  };

  // Sync user profile defaults when signed in
  useEffect(() => {
    if (!customerName && (userProfile?.displayName || authUser?.displayName)) {
      setCustomerName(userProfile?.displayName || authUser?.displayName || '');
    }
    if (!customerPhone && userProfile?.phone) {
      setCustomerPhone(userProfile.phone);
    }
  }, [userProfile, authUser]);

  // Keep selectedVehicleId valid
  useEffect(() => {
    if (!selectedVehicleId && vehicles.length > 0) {
      setSelectedVehicleId(vehicles[0].id);
    }
  }, [vehicles, selectedVehicleId]);

  // Pre-select vehicle & optional driver choice when triggered from modal or footer
  useEffect(() => {
    if (bookingTarget) {
      setSelectedVehicleId(bookingTarget.vehicle.id);
      if (bookingTarget.driveOption) {
        setDriveOption(bookingTarget.driveOption);
      }
      setSubmittedConfirmation(null);
      bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      onConsumeBookingTarget();
    }
  }, [bookingTarget, onConsumeBookingTarget]);

  const handleBookNowClick = (vehicle: Vehicle, preferredDrive?: DriveOption) => {
    setSelectedVehicleId(vehicle.id);
    if (preferredDrive) {
      setDriveOption(preferredDrive);
    }
    setSubmittedConfirmation(null);
    bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleReserveById = (vehicleId: string) => {
    const match = vehicles.find((v) => v.id === vehicleId) || vehicles[0];
    if (match) handleBookNowClick(match);
  };

  const selectedBookingVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0],
    [vehicles, selectedVehicleId]
  );

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (selectedCategoryFilter !== 'All' && v.category !== selectedCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.make.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.bodyType.toLowerCase().includes(q) ||
        v.fuelType.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    });
  }, [vehicles, selectedCategoryFilter, searchQuery]);

  const groupedByCategory = useMemo(() => {
    return VEHICLE_CATEGORIES.map((category) => ({
      category,
      items: filteredVehicles.filter((v) => v.category === category),
    })).filter((group) => group.items.length > 0);
  }, [filteredVehicles]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: vehicles.length };
    for (const cat of VEHICLE_CATEGORIES) {
      counts[cat] = vehicles.filter((v) => v.category === cat).length;
    }
    return counts;
  }, [vehicles]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetVehicle = selectedBookingVehicle;
    if (!targetVehicle) {
      showToast('Please select a vehicle to book.', 'error');
      return;
    }

    const validationError = validateBookingInput({
      customerName,
      customerPhone,
      vehicleId: targetVehicle.id,
      pickupLocation,
      destination,
      pickupDate,
      returnDate,
      rentalDuration,
      driveOption,
      requirements,
    });
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }

    setSubmittingBooking(true);
    try {
      const result = await submitBooking({
        vehicle: targetVehicle,
        customerName,
        customerPhone,
        pickupLocation,
        destination,
        pickupDate,
        returnDate,
        rentalDuration,
        driveOption,
        requirements,
      });

      setSubmittedConfirmation({
        bookingId: result.bookingId,
        vehicleName: targetVehicle.title,
        driveOption,
        whatsappUrl: result.whatsappUrl,
      });

      // Safe iframe-friendly external link navigation without calling window.open
      const waAnchor = document.createElement('a');
      waAnchor.href = result.whatsappUrl;
      waAnchor.target = '_blank';
      waAnchor.rel = 'noopener noreferrer';
      document.body.appendChild(waAnchor);
      waAnchor.click();
      waAnchor.remove();
    } finally {
      setSubmittingBooking(false);
    }
  };

  const heroWhatsappHref = buildDirectWhatsAppUrl();
  const activeSlide = HERO_SLIDES[slideIndex] || HERO_SLIDES[0];

  const renderVehicleCard = (v: Vehicle, cardIndex: number) => {
    const isCompared = compareIds.includes(v.id);
    const isAvailable = v.status === 'Available';

    return (
      <motion.article
        key={v.id}
        initial={{ opacity: 0, x: 24 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.42, delay: Math.min(cardIndex % 4, 3) * 0.06 }}
        className="group bg-[#FFFEF9] border border-[#C99A2E]/35 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:border-[#B8860B] hover:shadow-[0_22px_42px_-18px_rgba(140,98,8,0.28)]"
      >
        <div>
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4E9CC]">
            <VehicleImage
              src={v.imageUrl}
              alt={`${v.title} rental car in Sahiwal`}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-x-0 top-0 p-3 flex items-center justify-between gap-2 bg-gradient-to-b from-[#1C1508]/65 via-[#1C1508]/20 to-transparent">
              <span
                className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#FFFCF3]/95 ${
                  isAvailable
                    ? 'text-emerald-800'
                    : v.status === 'Booked'
                    ? 'text-[#855D06]'
                    : 'text-[#5A4622]'
                }`}
              >
                {v.status}
              </span>
              <button
                type="button"
                onClick={() => onToggleCompare(v.id)}
                title={isCompared ? 'Remove from comparison' : 'Compare vehicle'}
                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                  isCompared
                    ? 'bg-[#241A08] text-[#F5DC84]'
                    : 'bg-[#FFFCF3]/90 text-[#1C1508] hover:bg-[#241A08] hover:text-[#F5DC84]'
                }`}
              >
                <GitCompareArrows className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#855D06]">
              {v.bodyType} · {v.year}
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1C1508] mt-1 leading-tight">
              {v.title}
            </h3>
            <p className="text-xs text-[#6E5629] mt-1 truncate">{v.engine}</p>

            <div className="mt-3 pt-3 border-t border-[#EEDFA9] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4E3D1E]">
              <span>{v.seats} Seats</span>
              <span aria-hidden="true">·</span>
              <span>{v.transmission}</span>
              <span aria-hidden="true">·</span>
              <span>{v.fuelType}</span>
            </div>

            <p className="text-xs text-[#4E3D1E] mt-3 line-clamp-2 leading-relaxed">
              {v.description}
            </p>
          </div>
        </div>

        <div className="px-5 pb-5 pt-3 border-t border-[#EEDFA9] bg-[#FBF6E8]">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span className="text-[11px] uppercase tracking-wider text-[#6E5629] font-semibold">
              Rental Rate
            </span>
            <p className="font-mono text-lg font-bold text-[#1C1508] tabular-nums">
              {formatPKR(v.dailyRate)}
              <span className="text-xs font-normal text-[#6E5629]"> / day</span>
            </p>
          </div>
          <p className="text-[11px] font-medium text-[#855D06] mb-3">
            With Driver &amp; Without Driver available
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleBookNowClick(v)}
              className="py-2.5 px-3 bg-[#241A08] hover:bg-[#38290E] text-[#F5DC84] text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Book Now
            </button>
            <button
              type="button"
              onClick={() => onSelectVehicleModal(v)}
              className="py-2.5 px-3 bg-[#FFFEF9] hover:bg-[#F3E6C3] text-[#1C1508] border border-[#C99A2E]/50 text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              View Specs
            </button>
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <div>
      {/* ── 1. LIGHT GOLDEN HERO SLIDESHOW ─────────────────────────────────────────── */}
      <section
        id="hero"
        onMouseEnter={() => setHeroHovered(true)}
        onMouseLeave={() => setHeroHovered(false)}
        className="relative gold-foil-surface text-[#1C1508] overflow-hidden border-b border-[#C99A2E]/40"
      >
        {/* Subtle Warm Sunlit Radial Highlights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-28 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.22)_0%,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 w-[440px] h-[440px] rounded-full bg-[radial-gradient(circle,rgba(200,155,43,0.16)_0%,transparent_70%)]"
        />

        <div className="relative max-w-[1440px] mx-auto px-6 sm:px-8 py-12 md:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Sliding Editorial Copy */}
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold tracking-[0.26em] uppercase text-[#855D06]">
                {BUSINESS_INFO.brandName} · SAHIWAL, PAKISTAN
              </p>

              <div className="min-h-[195px] sm:min-h-[225px] flex flex-col justify-center">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeSlide.id}
                    initial={{ opacity: 0, x: slideDirection * 42 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: slideDirection * -42 }}
                    transition={SLIDE_TRANSITION}
                  >
                    <p className="text-xs font-mono font-semibold tracking-[0.2em] uppercase text-[#9E720B]">
                      {activeSlide.eyebrow}
                    </p>
                    <h1 className="font-royal text-4xl sm:text-5xl lg:text-[3.65rem] font-bold tracking-tight text-[#1C1508] mt-2 leading-[1.08]">
                      {activeSlide.title}
                    </h1>
                    <p className="mt-4 text-base sm:text-lg text-[#4E3D1E] max-w-xl leading-relaxed">
                      {activeSlide.subtitle}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <p className="font-script text-3xl sm:text-4xl text-[#855D06] pt-1">
                {BUSINESS_INFO.tagline}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="#booking"
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#241A08] hover:bg-[#38290E] text-[#F5DC84] text-sm font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg"
                >
                  Book Your Car
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href={heroWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-gradient-to-r from-[#C89B2B] via-[#E2BE53] to-[#C89B2B] hover:brightness-105 text-[#1C1508] text-sm font-bold uppercase tracking-wider rounded-xl transition-all shadow-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  Contact on WhatsApp
                </a>
              </div>

              {/* Slide Progress & Controls */}
              <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#C99A2E]/35">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goToSlide(slideIndex - 1)}
                    aria-label="Previous featured slide"
                    className="w-9 h-9 rounded-lg border border-[#C99A2E]/50 bg-[#FFFCF3] text-[#1C1508] hover:bg-[#241A08] hover:text-[#F5DC84] inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSlide(slideIndex + 1)}
                    aria-label="Next featured slide"
                    className="w-9 h-9 rounded-lg border border-[#C99A2E]/50 bg-[#FFFCF3] text-[#1C1508] hover:bg-[#241A08] hover:text-[#F5DC84] inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroAutoPlay((prev) => !prev)}
                    aria-label={heroAutoPlay ? 'Pause slideshow' : 'Play slideshow'}
                    className="w-9 h-9 rounded-lg border border-[#C99A2E]/50 bg-[#FFFCF3] text-[#1C1508] hover:border-[#855D06] inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {heroAutoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex items-center gap-1.5 pl-2" role="tablist" aria-label="Showroom slides">
                    {HERO_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === slideIndex}
                        aria-label={`Slide ${idx + 1}: ${s.vehicleLabel}`}
                        onClick={() => goToSlide(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === slideIndex ? 'w-7 bg-[#855D06]' : 'w-2 bg-[#C99A2E]/45 hover:bg-[#855D06]/70'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4E3D1E]">
                  <span>
                    <strong className="font-mono text-[#855D06]">{vehicles.length}</strong> Cars
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{BUSINESS_INFO.shortLocation}</span>
                  <span aria-hidden="true">·</span>
                  <a href={BUSINESS_INFO.telHref} className="font-mono font-semibold hover:text-[#855D06]">
                    {BUSINESS_INFO.displayPhone}
                  </a>
                </div>
              </div>
            </div>

            {/* Right Animated Photo Slide Viewport */}
            <div className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden border border-[#C99A2E]/55 bg-[#FFFEF9] shadow-[0_26px_65px_-22px_rgba(140,98,8,0.34)]">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4E9CC]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, x: slideDirection * 64, scale: 1.03 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: slideDirection * -64, scale: 0.98 }}
                      transition={SLIDE_TRANSITION}
                      className="w-full h-full"
                    >
                      <VehicleImage
                        src={activeSlide.imageUrl}
                        alt={activeSlide.vehicleLabel}
                        className="w-full h-full object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="bg-[#FFFCF3] border-t border-[#C99A2E]/40 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-base sm:text-lg font-bold text-[#1C1508]">
                      {activeSlide.vehicleLabel}
                    </p>
                    <p className="font-mono text-xs font-semibold text-[#855D06] mt-0.5 tabular-nums">
                      {activeSlide.rateLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReserveById(activeSlide.vehicleId)}
                    className="px-4 py-2 bg-[#241A08] hover:bg-[#38290E] text-[#F5DC84] text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    Reserve Slide Car
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. INTERACTIVE 3D HOME SHOWROOM PAVILION ──────────────────────────────── */}
      <section
        id="showroom-3d"
        className="bg-[#FBF6E8] text-[#1C1508] py-16 md:py-20 border-b border-[#C99A2E]/35"
      >
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8"
          >
            <div>
              <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#855D06]">
                INTERACTIVE 360° HOME PAVILION
              </p>
              <h2 className="font-royal text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1C1508] mt-2">
                Explore Our Fleet in 3D
              </h2>
            </div>
            <p className="text-sm text-[#4E3D1E] max-w-xl">
              Drag to orbit 360°, switch between Luxury Sedan, 4x4 SUV, Sports Coupe, or VIP
              Limousine classes, and preview metallic finishes live inside our Light Golden turntable
              showroom.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55 }}
          >
            <Home3DShowroomStage onReserveClass={handleReserveById} />
          </motion.div>
        </div>
      </section>

      {/* ── 3. OUR CAR COLLECTION ──────────────────────────────────────────────────── */}
      <section id="collection" className="bg-[#FFFDF7] text-[#1C1508] py-20 border-b border-[#C99A2E]/35">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5D39E]"
          >
            <div>
              <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#855D06]">
                SAHIWAL RENTAL FLEET
              </p>
              <h2 className="font-royal text-4xl sm:text-5xl font-bold text-[#1C1508] mt-2">
                Our Car Collection
              </h2>
              <p className="text-sm text-[#4E3D1E] mt-2 max-w-2xl">
                Choose from executive European sedans, commanding 4x4 SUVs, economical family hatchbacks,
                or our VIP wedding limousine—cleanly maintained and ready near Daewoo Terminal.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#855D06] absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search BMW, Prado, Alto..."
                  aria-label="Search rental vehicles"
                  className="w-full sm:w-64 pl-10 pr-8 py-2.5 text-sm bg-[#FBF6E8] border border-[#C99A2E]/50 rounded-lg text-[#1C1508] placeholder:text-[#7D6639] focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-2.5 text-[#6E5629] hover:text-[#1C1508] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#241A08] text-[#F5DC84] text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-[#38290E] cursor-pointer whitespace-nowrap"
                >
                  <GitCompareArrows className="w-4 h-4" />
                  Compare ({compareIds.length})
                </button>
              )}
            </div>
          </motion.div>

          {/* Interactive Category Filter Slide Tabs */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {(['All', ...VEHICLE_CATEGORIES] as const).map((cat) => {
              const active = selectedCategoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeCategoryFilter(cat)}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#241A08] border-[#241A08] text-[#F5DC84] shadow-sm'
                      : 'bg-[#FBF6E8] border-[#C99A2E]/40 text-[#3B2E16] hover:border-[#855D06] hover:bg-[#F4E9CC]'
                  }`}
                >
                  {cat} ({categoryCounts[cat] ?? 0})
                </button>
              );
            })}
          </div>

          {/* Animated Sliding Fleet Grid */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedCategoryFilter}-${searchQuery.trim() ? 'search' : 'all'}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3 }}
            >
              {filteredVehicles.length === 0 ? (
                <div className="mt-12 p-12 border border-dashed border-[#C99A2E]/60 rounded-2xl bg-[#FBF6E8] text-center">
                  <p className="font-display text-2xl font-bold text-[#1C1508]">
                    No matching vehicles
                  </p>
                  <p className="text-sm text-[#5A4622] mt-1">
                    Try clearing your search or switching back to All categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      onChangeCategoryFilter('All');
                    }}
                    className="mt-4 px-5 py-2 bg-[#241A08] text-[#F5DC84] text-xs font-bold uppercase tracking-wider rounded-lg cursor-pointer"
                  >
                    Show Full Fleet
                  </button>
                </div>
              ) : selectedCategoryFilter === 'All' && !searchQuery.trim() ? (
                <div className="mt-10 space-y-14">
                  {groupedByCategory.map((group) => (
                    <div key={group.category}>
                      <div className="flex items-baseline justify-between gap-4 pb-3 mb-6 border-b border-[#E5D39E]">
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#1C1508]">
                          {group.category}
                        </h3>
                        <span className="font-mono text-xs text-[#855D06] font-semibold uppercase tracking-wider">
                          {group.items.length} {group.items.length === 1 ? 'Vehicle' : 'Vehicles'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {group.items.map((v, idx) => renderVehicleCard(v, idx))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredVehicles.map((v, idx) => renderVehicleCard(v, idx))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* ── 4. CAR BOOKING SYSTEM ──────────────────────────────────────────────────── */}
      <section
        id="booking"
        ref={bookingSectionRef}
        className="bg-gradient-to-b from-[#F5E8C3] to-[#EAD7A1] text-[#1C1508] py-20 border-b border-[#C99A2E]/45"
      >
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <motion.div
              initial={{ opacity: 0, x: -28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 space-y-6"
            >
              <div>
                <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#855D06]">
                  INSTANT RESERVATION
                </p>
                <h2 className="font-royal text-4xl sm:text-5xl font-bold text-[#1C1508] mt-2">
                  Car Booking System
                </h2>
                <p className="text-sm text-[#3B2E16] mt-3 leading-relaxed">
                  Complete your trip details below. Your reservation is logged in our dispatch
                  console and opens directly in WhatsApp with{' '}
                  <strong className="text-[#1C1508]">{BUSINESS_INFO.contactPerson}</strong> for
                  immediate confirmation.
                </p>
              </div>

              {selectedBookingVehicle && (
                <div className="bg-[#FFFEF9] border border-[#C99A2E]/55 rounded-2xl overflow-hidden shadow-lg">
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#F4E9CC]">
                    <VehicleImage
                      src={selectedBookingVehicle.imageUrl}
                      alt={selectedBookingVehicle.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#855D06]">
                      Selected Vehicle · {selectedBookingVehicle.category} · {driveOption}
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#1C1508] mt-1">
                      {selectedBookingVehicle.title}
                    </h3>
                    <div className="mt-3 pt-3 border-t border-[#EEDFA9] flex items-baseline justify-between">
                      <span className="text-xs text-[#6E5629]">Quoted Rate ({driveOption})</span>
                      <span className="font-mono text-lg font-bold text-[#855D06] tabular-nums">
                        {formatPKR(selectedBookingVehicle.dailyRate)} / day
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-5 rounded-xl bg-[#FFFCF3] border border-[#C99A2E]/45 space-y-2 text-xs text-[#3B2E16]">
                <p className="font-bold text-[#1C1508]">Direct Booking Hotline</p>
                <a
                  href={BUSINESS_INFO.telHref}
                  className="inline-flex items-center gap-2 font-mono text-sm font-bold text-[#855D06] hover:underline"
                >
                  <Phone className="w-4 h-4" />
                  {BUSINESS_INFO.displayPhone}
                </a>
                <p className="text-[#5A4622]">
                  {BUSINESS_INFO.location} · Managed by {BUSINESS_INFO.contactPerson}
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <div className="bg-[#FFFEF9] text-[#1C1508] rounded-2xl p-6 sm:p-8 border border-[#C99A2E]/55 shadow-2xl">
                {submittedConfirmation ? (
                  <div className="py-8 text-center space-y-5">
                    <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                    <div>
                      <p className="text-xs font-mono uppercase tracking-wider text-[#855D06] font-bold">
                        Reference #{submittedConfirmation.bookingId.slice(-6).toUpperCase()}
                      </p>
                      <h3 className="font-display text-3xl font-bold text-[#1C1508] mt-1">
                        Booking Prepared &amp; Logged
                      </h3>
                      <p className="text-sm text-[#4E3D1E] mt-2 max-w-md mx-auto">
                        Your request for{' '}
                        <strong className="text-[#1C1508]">
                          {submittedConfirmation.vehicleName} ({submittedConfirmation.driveOption})
                        </strong>{' '}
                        is saved as Pending. Click below if WhatsApp did not open automatically.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                      <a
                        href={submittedConfirmation.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#241A08] hover:bg-[#38290E] text-[#F5DC84] text-sm font-semibold rounded-lg"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Confirm on WhatsApp ({BUSINESS_INFO.displayPhone})
                      </a>

                      <button
                        type="button"
                        onClick={() => setSubmittedConfirmation(null)}
                        className="w-full sm:w-auto px-5 py-3 text-sm font-medium text-[#3B2E16] border border-[#C99A2E]/50 rounded-lg hover:bg-[#FBF6E8] cursor-pointer"
                      >
                        Make Another Booking
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleBookingSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                          Customer Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+92 3XX XXXXXXX"
                          className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                        Select Vehicle *
                      </label>
                      <select
                        required
                        value={selectedVehicleId}
                        onChange={(e) => setSelectedVehicleId(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                      >
                        {VEHICLE_CATEGORIES.map((category) => {
                          const catCars = vehicles.filter((v) => v.category === category);
                          if (catCars.length === 0) return null;
                          return (
                            <optgroup key={category} label={category}>
                              {catCars.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.title} — {formatPKR(v.dailyRate)}/day ({v.status})
                                </option>
                              ))}
                            </optgroup>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3B2E16] mb-1.5">
                        Driver Service Option *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {DRIVE_OPTIONS.map((opt) => {
                          const active = driveOption === opt;
                          const isWithDriver = opt === 'With Driver';
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setDriveOption(opt)}
                              className={`text-left px-4 py-3 rounded-xl border transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#241A08] border-[#241A08] text-[#F5DC84] shadow-sm'
                                  : 'bg-[#FBF6E8] border-[#C99A2E]/45 text-[#1C1508] hover:border-[#855D06] hover:bg-[#F3E6C3]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold">{opt}</span>
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 ${
                                    active
                                      ? 'border-[#F5DC84] bg-[#F5DC84]'
                                      : 'border-[#855D06]/60 bg-transparent'
                                  }`}
                                  aria-hidden="true"
                                />
                              </div>
                              <p
                                className={`text-[11px] mt-0.5 ${
                                  active ? 'text-[#EBD9A7]' : 'text-[#6E5629]'
                                }`}
                              >
                                {isWithDriver
                                  ? 'Experienced chauffeur included'
                                  : 'Self-drive (valid CNIC & license required)'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                          Pickup Location *
                        </label>
                        <input
                          type="text"
                          required
                          value={pickupLocation}
                          onChange={(e) => setPickupLocation(e.target.value)}
                          placeholder="Near Daewoo Terminal, Sahiwal"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                          Destination *
                        </label>
                        <input
                          type="text"
                          required
                          value={destination}
                          onChange={(e) => setDestination(e.target.value)}
                          placeholder="Sahiwal / Lahore / Islamabad / Wedding Hall"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                          Pickup Date *
                        </label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-[#855D06] absolute left-3 top-3 pointer-events-none" />
                          <input
                            type="date"
                            required
                            value={pickupDate}
                            onChange={(e) => setPickupDate(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                          Return Date *
                        </label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-[#855D06] absolute left-3 top-3 pointer-events-none" />
                          <input
                            type="date"
                            required
                            value={returnDate}
                            min={pickupDate}
                            onChange={(e) => setReturnDate(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                          Rental Duration *
                        </label>
                        <select
                          value={rentalDuration}
                          onChange={(e) => setRentalDuration(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                        >
                          {DURATION_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3B2E16] mb-1">
                        Additional Requirements
                      </label>
                      <textarea
                        rows={3}
                        value={requirements}
                        onChange={(e) => setRequirements(e.target.value)}
                        placeholder="Chauffeur requested, wedding floral decoration, airport pickup flight time..."
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FBF6E8] border border-[#C99A2E]/45 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C99A2E]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingBooking}
                      className="w-full py-3.5 px-6 bg-[#241A08] hover:bg-[#38290E] disabled:opacity-60 text-[#F5DC84] text-sm font-bold uppercase tracking-wider rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {submittingBooking
                        ? 'Submitting Reservation...'
                        : 'Submit & Book on WhatsApp'}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── 5. WHY CHOOSE US ───────────────────────────────────────────────────────── */}
      <section id="why-us" className="bg-[#FBF6E8] text-[#1C1508] py-20 border-b border-[#C99A2E]/35">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl"
          >
            <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#855D06]">
              THE USAMA MOTORS STANDARD
            </p>
            <h2 className="font-royal text-4xl sm:text-5xl font-bold text-[#1C1508] mt-2">
              Why Choose Us
            </h2>
            <p className="text-sm text-[#4E3D1E] mt-2">
              Every journey from Sahiwal is backed by meticulous maintenance, honest packages, and
              attentive hospitality.
            </p>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_US_PILLARS.map((item, idx) => (
              <motion.div
                key={item.number}
                initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="bg-[#FFFEF9] border border-[#C99A2E]/40 rounded-2xl p-6 transition-all hover:-translate-y-1 hover:border-[#B8860B] hover:shadow-lg"
              >
                <span className="font-mono text-xs font-bold text-[#855D06]">{item.number}</span>
                <h3 className="font-display text-2xl font-bold text-[#1C1508] mt-2">{item.title}</h3>
                <p className="text-sm text-[#4E3D1E] mt-2 leading-relaxed">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 6. ABOUT US ────────────────────────────────────────────────────────────── */}
      <section id="about" className="bg-[#F4E9CC] text-[#1C1508] py-20 border-b border-[#C99A2E]/40">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-5"
            >
              <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#855D06]">
                ABOUT US
              </p>
              <h2 className="font-royal text-4xl sm:text-5xl font-bold text-[#1C1508] leading-tight">
                Sahiwal&apos;s Trusted Luxury &amp; Family Car Rental Showroom
              </h2>
              <p className="text-sm sm:text-base text-[#3B2E16] leading-relaxed">
                <strong className="text-[#1C1508]">{BUSINESS_INFO.brandName}</strong> is Sahiwal&apos;s
                premier car rental destination located conveniently{' '}
                <strong className="text-[#1C1508]">{BUSINESS_INFO.shortLocation}</strong>. Whether you
                need a reliable Suzuki Alto or Honda City for daily family commutes, a commanding
                Toyota Fortuner, Prado, or Land Cruiser V8 for executive tours, or a show-stopping
                Mercedes-Maybach, BMW i8, or Stretch Limousine for weddings, we deliver spotless
                vehicles on time.
              </p>
              <p className="text-sm text-[#4E3D1E] leading-relaxed">
                Led personally by{' '}
                <strong className="text-[#1C1508]">{BUSINESS_INFO.contactPerson}</strong>, our
                showroom stands by one promise:{' '}
                <span className="font-script text-2xl text-[#855D06] pl-1">
                  {BUSINESS_INFO.tagline}
                </span>
              </p>

              <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-6 border-t border-[#C99A2E]/40">
                <div>
                  <p className="font-mono text-2xl font-bold text-[#855D06] tabular-nums">21+</p>
                  <p className="text-xs text-[#4E3D1E] mt-1 font-medium">Showroom Vehicles</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#855D06] tabular-nums">4</p>
                  <p className="text-xs text-[#4E3D1E] mt-1 font-medium">Fleet Categories</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#855D06]">24/7</p>
                  <p className="text-xs text-[#4E3D1E] mt-1 font-medium">WhatsApp Dispatch</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl overflow-hidden border border-[#C99A2E]/55 aspect-[16/10] bg-[#FFFEF9] shadow-xl">
                <VehicleImage
                  src="/src/assets/images/car_oshan_x7_suv_1796589934298.jpg"
                  alt="Usama Motors & Rent a Car Sahiwal Showroom"
                  className="w-full h-full object-cover"
                />
                <div className="bg-[#FFFCF3] border-t border-[#C99A2E]/40 px-5 py-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#855D06]">
                    SHOWROOM STANDARDS
                  </p>
                  <p className="text-sm text-[#1C1508] font-medium mt-0.5">
                    Economy Cars · Family Sedans · 4x4 SUVs · Luxury &amp; Wedding Limousines
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── 7. CONTACT & GOOGLE MAPS SECTION ───────────────────────────────────────── */}
      <section id="contact" className="bg-[#FFFDF7] text-[#1C1508] py-20">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-5 space-y-6"
            >
              <div>
                <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#855D06]">
                  VISIT OR CALL OUR DESK
                </p>
                <h2 className="font-royal text-4xl sm:text-5xl font-bold text-[#1C1508] mt-2">
                  Contact Us
                </h2>
                <p className="text-sm text-[#4E3D1E] mt-2">
                  Walk in at Daewoo Terminal, Sahiwal or message us anytime for instant availability
                  and custom wedding or corporate fleet rates.
                </p>
              </div>

              <div className="border border-[#C99A2E]/45 rounded-2xl divide-y divide-[#EEDFA9] bg-[#FBF6E8]">
                <div className="p-5 flex items-start gap-4">
                  <Sparkles className="w-5 h-5 text-[#855D06] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#6E5629] uppercase tracking-wider">Business</p>
                    <p className="text-sm font-bold text-[#1C1508] mt-0.5">
                      {BUSINESS_INFO.brandName}
                    </p>
                  </div>
                </div>

                <div className="p-5 flex items-start gap-4">
                  <MapPin className="w-5 h-5 text-[#855D06] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#6E5629] uppercase tracking-wider">Location</p>
                    <p className="text-sm font-semibold text-[#1C1508] mt-0.5">
                      {BUSINESS_INFO.location}
                    </p>
                  </div>
                </div>

                <div className="p-5 flex items-start gap-4">
                  <UserCheck className="w-5 h-5 text-[#855D06] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#6E5629] uppercase tracking-wider">Contact Person</p>
                    <p className="text-sm font-semibold text-[#1C1508] mt-0.5">
                      {BUSINESS_INFO.contactPerson}
                    </p>
                  </div>
                </div>

                <div className="p-5 flex items-start gap-4">
                  <Phone className="w-5 h-5 text-[#855D06] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[#6E5629] uppercase tracking-wider">
                      Phone &amp; WhatsApp
                    </p>
                    <a
                      href={BUSINESS_INFO.telHref}
                      className="font-mono text-base font-bold text-[#855D06] hover:underline mt-0.5 inline-block"
                    >
                      {BUSINESS_INFO.displayPhone}
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={heroWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#241A08] hover:bg-[#38290E] text-[#F5DC84] text-sm font-bold uppercase tracking-wider rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Direct Booking
                </a>
                <a
                  href={BUSINESS_INFO.telHref}
                  className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#C99A2E]/60 hover:bg-[#F3E6C3] text-[#1C1508] text-sm font-semibold rounded-lg transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#855D06]" />
                  Call Now
                </a>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#4E3D1E]">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>Verified local showroom · Open 7 days for advance reservations</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <SahiwalLocationMap />
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
