import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Calendar,
  Car,
  Check,
  Database,
  Edit3,
  LayoutDashboard,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Shield,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useDealership } from '../context/DealershipContext';
import {
  formatPKR,
  STUDIO_IMAGE_PRESETS,
} from '../data/seedVehicles';
import {
  ALL_PERMISSIONS,
  BOOKING_STATUSES,
  BOOTSTRAPPED_ADMIN_EMAIL,
  VEHICLE_CATEGORIES,
  type BodyType,
  type BookingStatus,
  type FuelType,
  type NotificationCategory,
  type TransmissionType,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type Vehicle,
  type VehicleCategory,
  type VehicleStatus,
} from '../types';
import { compressVehicleImageFile } from '../utils/imageUpload';
import { validateVehicleInput } from '../utils/validation';
import { VehicleImage } from './VehicleImage';

type AdminTab = 'overview' | 'vehicles' | 'bookings' | 'users' | 'notifications' | 'audit';

export function AdminPanelView({ onExitAdmin }: { onExitAdmin: () => void }) {
  const {
    authUser,
    isAdmin,
    isStaffOrAdmin,
    vehicles,
    vehiclesFromDb,
    bookings,
    notifications,
    unreadCount,
    usersList,
    auditLogs,
    showToast,
    seedShowroomInventory,
    syncOriginalPhotos,
    saveVehicle,
    deleteVehicle,
    updateBookingStatus,
    updateUserAccess,
    markNotificationRead,
    markAllNotificationsRead,
    broadcastNotification,
  } = useDealership();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [adminSearch, setAdminSearch] = useState('');

  // Vehicle Modal State
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingVehicle, setSavingVehicle] = useState(false);

  const [vForm, setVForm] = useState({
    title: '',
    make: '',
    model: '',
    year: 2024,
    dailyRate: 15000,
    category: 'SUV & 4x4 Collection' as VehicleCategory,
    seats: 5,
    fuelType: 'Petrol' as FuelType,
    transmission: 'Automatic' as TransmissionType,
    bodyType: 'SUV' as BodyType,
    color: 'Obsidian Black',
    city: 'Sahiwal',
    engine: '2.0L Turbocharged',
    status: 'Available' as VehicleStatus,
    featured: true,
    imageUrl: STUDIO_IMAGE_PRESETS[0].url,
    description: '',
  });

  // Inline quick price edit state
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [editingRateValue, setEditingRateValue] = useState<string>('');

  // Broadcast notification state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [notifCat, setNotifCat] = useState<NotificationCategory>('system');

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setVForm({
      title: '',
      make: '',
      model: '',
      year: 2024,
      dailyRate: 18000,
      category: 'Luxury & Premium Cars',
      seats: 5,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      bodyType: 'Luxury Sedan',
      color: 'Obsidian Black',
      city: 'Sahiwal',
      engine: '2.0L TwinPower Turbo',
      status: 'Available',
      featured: true,
      imageUrl: STUDIO_IMAGE_PRESETS[1].url,
      description: '',
    });
    setVehicleModalOpen(true);
  };

  const openEditVehicle = (v: Vehicle) => {
    setEditingVehicle(v);
    setVForm({
      title: v.title,
      make: v.make,
      model: v.model,
      year: v.year,
      dailyRate: v.dailyRate,
      category: v.category,
      seats: v.seats,
      fuelType: v.fuelType,
      transmission: v.transmission,
      bodyType: v.bodyType,
      color: v.color,
      city: v.city,
      engine: v.engine,
      status: v.status,
      featured: v.featured,
      imageUrl: v.imageUrl,
      description: v.description,
    });
    setVehicleModalOpen(true);
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const compressedDataUrl = await compressVehicleImageFile(file);
      setVForm((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
      showToast('Vehicle photo uploaded & optimized.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      showToast(msg, 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateVehicleInput(vForm);
    if (err) {
      showToast(err, 'error');
      return;
    }
    setSavingVehicle(true);
    try {
      await saveVehicle(vForm, editingVehicle?.id);
      setVehicleModalOpen(false);
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleQuickStatusChange = async (vehicle: Vehicle, nextStatus: VehicleStatus) => {
    await saveVehicle(
      {
        title: vehicle.title,
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        dailyRate: vehicle.dailyRate,
        category: vehicle.category,
        seats: vehicle.seats,
        fuelType: vehicle.fuelType,
        transmission: vehicle.transmission,
        bodyType: vehicle.bodyType,
        color: vehicle.color,
        city: vehicle.city,
        engine: vehicle.engine,
        status: nextStatus,
        featured: vehicle.featured,
        imageUrl: vehicle.imageUrl,
        description: vehicle.description,
      },
      vehicle.id
    );
  };

  const handleSaveQuickRate = async (vehicle: Vehicle) => {
    const parsed = Number(editingRateValue);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 10000000) {
      showToast('Enter a valid daily rental rate in PKR.', 'error');
      return;
    }
    setEditingRateId(null);
    await saveVehicle(
      {
        title: vehicle.title,
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        dailyRate: parsed,
        category: vehicle.category,
        seats: vehicle.seats,
        fuelType: vehicle.fuelType,
        transmission: vehicle.transmission,
        bodyType: vehicle.bodyType,
        color: vehicle.color,
        city: vehicle.city,
        engine: vehicle.engine,
        status: vehicle.status,
        featured: vehicle.featured,
        imageUrl: vehicle.imageUrl,
        description: vehicle.description,
      },
      vehicle.id
    );
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (notifTitle.trim().length < 2 || notifMsg.trim().length < 2) {
      showToast('Please provide a notification title and message.', 'error');
      return;
    }
    await broadcastNotification(notifTitle, notifMsg, notifCat);
    setNotifTitle('');
    setNotifMsg('');
  };

  const filteredVehicles = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.make.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.status.toLowerCase().includes(q)
    );
  }, [vehicles, adminSearch]);

  const filteredBookings = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.vehicleName.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q) ||
        (b.driveOption || 'With Driver').toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q)
    );
  }, [bookings, adminSearch]);

  const filteredUsers = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [usersList, adminSearch]);

  const pendingBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'Pending').length,
    [bookings]
  );

  const confirmedBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'Confirmed').length,
    [bookings]
  );

  if (!authUser || !isStaffOrAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 space-y-4">
          <Shield className="w-10 h-10 text-amber-700 mx-auto" />
          <h1 className="font-display text-3xl font-bold text-zinc-950">
            Admin &amp; Staff Access Required
          </h1>
          <p className="text-sm text-zinc-600">
            Sign in with your verified Usama Motors administrator or staff Google account to manage
            the rental fleet, prices, vehicle photos, and customer bookings.
          </p>
          <button
            type="button"
            onClick={onExitAdmin}
            className="px-6 py-2.5 bg-[#09090B] text-[#D4AF37] text-sm font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer"
          >
            Return to Showroom
          </button>
        </div>
      </div>
    );
  }

  const togglePermission = (user: UserProfile, perm: string) => {
    const exists = user.permissions.includes(perm);
    const nextPerms = exists
      ? user.permissions.filter((p) => p !== perm)
      : [...user.permissions, perm].slice(0, 10);
    void updateUserAccess(user, {
      role: user.role,
      status: user.status,
      permissions: nextPerms,
    });
  };

  const customerWhatsappReplyHref = (
    phone: string,
    vehicleName: string,
    name: string,
    driveOption?: string
  ) => {
    const digits = phone.replace(/[^0-9]/g, '');
    const normalized = digits.startsWith('0') ? `92${digits.slice(1)}` : digits;
    const optionText = driveOption ? ` (${driveOption})` : '';
    const text = `Assalam-o-Alaikum ${name}, thank you for booking ${vehicleName}${optionText} with Usama Motors & Rent a Car (Sahiwal).`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="min-h-[calc(100vh-4.6rem)] bg-[#FBF6E8] text-[#1C1508] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#F4E9CC] text-[#1C1508] border-b lg:border-b-0 lg:border-r border-[#C99A2E]/40 shrink-0 p-4 flex flex-col justify-between">
        <div className="space-y-1">
          <div className="px-3 py-2 mb-2">
            <p className="text-[11px] font-bold text-[#855D06] uppercase tracking-[0.18em]">
              Rental Admin Panel
            </p>
          </div>

          {(
            [
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'vehicles', label: `Fleet & Rates (${vehicles.length})`, icon: Car },
              { id: 'bookings', label: `Bookings (${bookings.length})`, icon: Calendar },
              ...(isAdmin
                ? [{ id: 'users' as const, label: 'User Access & Roles', icon: Users }]
                : []),
              { id: 'notifications', label: `Notifications (${unreadCount})`, icon: Bell },
              ...(isAdmin ? [{ id: 'audit' as const, label: 'Audit Trail', icon: Activity }] : []),
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#241A08] text-[#F5DC84] font-semibold shadow-sm'
                    : 'text-[#3B2E16] hover:bg-[#EBDAAB]/60 hover:text-[#1C1508]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 pt-4 border-t border-[#C99A2E]/35 px-3 space-y-2.5">
          {!vehiclesFromDb ? (
            <button
              type="button"
              onClick={() => void seedShowroomInventory()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold bg-gradient-to-r from-[#C89B2B] via-[#E2BE53] to-[#C89B2B] text-[#1C1508] rounded-lg transition-all cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Sync 21 Vehicles to DB
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void syncOriginalPhotos()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-[#FFFEF9] border border-[#C99A2E]/50 hover:bg-[#FFF8E3] text-[#1C1508] rounded-lg transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-[#855D06]" />
              Sync Original Photos
            </button>
          )}
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full px-3 py-2 text-xs font-semibold text-[#3B2E16] border border-[#C99A2E]/45 rounded-lg hover:bg-[#FFFEF9] cursor-pointer"
          >
            Back to Storefront
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 p-6 lg:p-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-zinc-200">
          <div>
            <p className="text-xs text-zinc-500">
              Usama Motors &amp; Rent a Car / Admin /{' '}
              <span className="capitalize text-zinc-950 font-semibold">{activeTab}</span>
            </p>
            <h1 className="font-display text-3xl font-bold text-zinc-950 mt-1">
              {activeTab === 'overview' && 'Sahiwal Fleet Operations Overview'}
              {activeTab === 'vehicles' && 'Fleet Inventory, Pricing & Photos'}
              {activeTab === 'bookings' && 'Customer Rental Bookings'}
              {activeTab === 'users' && 'User Access Control (RBAC)'}
              {activeTab === 'notifications' && 'Real-Time Notifications Center'}
              {activeTab === 'audit' && 'Immutable Activity Audit Log'}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="search"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Search fleet, phone, name..."
                className="pl-9 pr-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg w-52 sm:w-64 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              />
            </div>

            {activeTab === 'vehicles' && (
              <button
                type="button"
                onClick={openAddVehicle}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#09090B] hover:bg-zinc-800 text-[#D4AF37] text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Vehicle
              </button>
            )}
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {!vehiclesFromDb && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-amber-950">
                    Sync Initial 21-Car Rental Fleet to Firestore
                  </h2>
                  <p className="text-xs text-amber-900 mt-1">
                    Publish all 21 catalog vehicles (Luxury, SUV &amp; 4x4, Economy, Limousine) to
                    Firestore so you can edit rates, availability, and photos directly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void seedShowroomInventory()}
                  className="px-4 py-2 bg-[#09090B] hover:bg-zinc-800 text-[#D4AF37] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Publish 21 Vehicles Now
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">Total Rental Fleet</p>
                <p className="font-mono text-3xl font-bold text-zinc-950 tabular-nums mt-2">
                  {vehicles.length}
                </p>
                <p className="text-xs text-emerald-700 mt-1">
                  {vehicles.filter((v) => v.status === 'Available').length} Available for booking
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">Pending Bookings</p>
                <p className="font-mono text-3xl font-bold text-amber-700 tabular-nums mt-2">
                  {pendingBookingsCount}
                </p>
                <p className="text-xs text-zinc-500 mt-1">Awaiting confirmation</p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">Confirmed Rentals</p>
                <p className="font-mono text-3xl font-bold text-emerald-700 tabular-nums mt-2">
                  {confirmedBookingsCount}
                </p>
                <p className="text-xs text-zinc-500 mt-1">Total requests: {bookings.length}</p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">Registered Users</p>
                <p className="font-mono text-3xl font-bold text-zinc-950 tabular-nums mt-2">
                  {isAdmin ? usersList.length : 'Staff'}
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Unread Alerts: <span className="font-mono tabular-nums">{unreadCount}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-bold text-zinc-950">
                    Recent Booking Requests
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
                  >
                    Manage all
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <p className="text-sm text-zinc-500 py-6 text-center">
                    No customer booking requests received yet.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {bookings.slice(0, 6).map((bk) => (
                      <div key={bk.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-950 truncate">
                            {bk.customerName} · {bk.vehicleName}
                          </p>
                          <p className="text-xs text-zinc-500 truncate">
                            {bk.pickupDate} → {bk.destination} ({bk.rentalDuration} ·{' '}
                            {bk.driveOption || 'With Driver'})
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-amber-800 shrink-0">
                          {bk.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-bold text-zinc-950">
                    Latest Notifications
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('notifications')}
                    className="text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
                  >
                    Open center
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-sm text-zinc-500 py-6 text-center">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-950 truncate">{n.title}</p>
                          <p className="text-xs text-zinc-500 line-clamp-1">{n.message}</p>
                        </div>
                        {!n.read && (
                          <span className="text-xs font-semibold text-amber-800 shrink-0">New</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VEHICLES CRUD & RATES TAB */}
        {activeTab === 'vehicles' && (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase">
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Specs</th>
                    <th className="py-3 px-4 text-right">Daily Rate (PKR)</th>
                    <th className="py-3 px-4">Availability</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {filteredVehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-11 rounded-md overflow-hidden bg-zinc-100 shrink-0">
                            <VehicleImage
                              src={v.imageUrl}
                              alt={v.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-950 truncate max-w-[220px]">
                              {v.title}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {v.year} · {v.bodyType}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-700">{v.category}</td>
                      <td className="py-3 px-4 text-xs text-zinc-600">
                        {v.seats} Seats · {v.transmission} · {v.fuelType}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {editingRateId === v.id ? (
                          <div className="inline-flex items-center gap-1 justify-end">
                            <input
                              type="number"
                              min={500}
                              step={500}
                              value={editingRateValue}
                              onChange={(e) => setEditingRateValue(e.target.value)}
                              className="w-24 px-2 py-1 text-xs font-mono border border-[#D4AF37] rounded text-right"
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveQuickRate(v)}
                              className="p-1 bg-[#09090B] text-[#D4AF37] rounded cursor-pointer"
                              title="Save rate"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingRateId(null)}
                              className="p-1 border border-zinc-200 rounded text-zinc-500 cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRateId(v.id);
                              setEditingRateValue(String(v.dailyRate));
                            }}
                            title="Click to update daily rate"
                            className="font-mono font-semibold text-zinc-950 tabular-nums hover:text-amber-800 hover:underline cursor-pointer"
                          >
                            {formatPKR(v.dailyRate)}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={v.status}
                          onChange={(e) =>
                            void handleQuickStatusChange(v, e.target.value as VehicleStatus)
                          }
                          aria-label={`Availability for ${v.title}`}
                          className={`px-2.5 py-1 text-xs font-semibold border rounded-lg bg-white cursor-pointer ${
                            v.status === 'Available'
                              ? 'border-emerald-300 text-emerald-700'
                              : v.status === 'Booked'
                              ? 'border-amber-300 text-amber-800'
                              : 'border-zinc-300 text-zinc-600'
                          }`}
                        >
                          <option value="Available">Available</option>
                          <option value="Booked">Booked</option>
                          <option value="Maintenance">Maintenance</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditVehicle(v)}
                            className="p-1.5 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                            title="Edit vehicle & photo"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {isAdmin && vehiclesFromDb && (
                            <button
                              type="button"
                              onClick={() => void deleteVehicle(v.id)}
                              className="p-1.5 rounded-lg border border-zinc-200 text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Delete vehicle"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {activeTab === 'bookings' && (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            {filteredBookings.length === 0 ? (
              <div className="p-12 text-center text-sm text-zinc-500">
                No customer booking requests match the current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase">
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Vehicle &amp; Route</th>
                      <th className="py-3 px-4">Schedule &amp; Notes</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Quick Reply</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-sm">
                    {filteredBookings.map((bk) => (
                      <tr key={bk.id} className="hover:bg-zinc-50/70 align-top">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-zinc-950">{bk.customerName}</p>
                          <a
                            href={`tel:${bk.customerPhone}`}
                            className="inline-flex items-center gap-1 text-xs font-mono text-amber-800 hover:underline mt-0.5"
                          >
                            <Phone className="w-3 h-3" />
                            {bk.customerPhone}
                          </a>
                          <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                            Ref #{bk.id.slice(-6).toUpperCase()}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-zinc-950">{bk.vehicleName}</p>
                          <p className="text-xs text-zinc-600 mt-0.5">
                            Pickup: {bk.pickupLocation}
                          </p>
                          <p className="text-xs text-zinc-600">Destination: {bk.destination}</p>
                          {typeof bk.estimatedRate === 'number' && bk.estimatedRate > 0 && (
                            <p className="text-xs font-mono text-zinc-800 mt-1 tabular-nums">
                              {formatPKR(bk.estimatedRate)} / day
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-xs font-mono text-zinc-800">
                            {bk.pickupDate} → {bk.returnDate}
                          </p>
                          <p className="text-xs font-semibold text-amber-800 mt-0.5">
                            {bk.rentalDuration} · {bk.driveOption || 'With Driver'}
                          </p>
                          {bk.requirements && (
                            <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                              {bk.requirements}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={bk.status}
                            onChange={(e) =>
                              void updateBookingStatus(bk, e.target.value as BookingStatus)
                            }
                            aria-label={`Status for ${bk.customerName}`}
                            className={`px-2.5 py-1.5 text-xs font-semibold bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37] ${
                              bk.status === 'Confirmed'
                                ? 'border-emerald-300 text-emerald-700'
                                : bk.status === 'Completed'
                                ? 'border-sky-300 text-sky-700'
                                : bk.status === 'Cancelled'
                                ? 'border-rose-300 text-rose-700'
                                : 'border-amber-300 text-amber-800'
                            }`}
                          >
                            {BOOKING_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <a
                            href={customerWhatsappReplyHref(
                              bk.customerPhone,
                              bk.vehicleName,
                              bk.customerName,
                              bk.driveOption
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#09090B] text-[#D4AF37] text-xs font-semibold rounded-lg hover:bg-zinc-800 whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* USER ACCESS & RBAC TAB */}
        {activeTab === 'users' && isAdmin && (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Permissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {filteredUsers.map((u) => {
                    const isRootAdmin = u.email === BOOTSTRAPPED_ADMIN_EMAIL;
                    return (
                      <tr key={u.uid} className="hover:bg-zinc-50/70 align-top">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-zinc-950">{u.displayName}</p>
                          <p className="text-xs text-zinc-500">{u.email}</p>
                          {isRootAdmin && (
                            <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
                              Primary Owner
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            disabled={isRootAdmin}
                            value={u.role}
                            onChange={(e) => {
                              const nextRole = e.target.value as UserRole;
                              const nextPerms =
                                nextRole === 'admin'
                                  ? [...ALL_PERMISSIONS]
                                  : nextRole === 'staff'
                                  ? ['inventory:read', 'inventory:write', 'bookings:manage']
                                  : ['inventory:read'];
                              void updateUserAccess(u, {
                                role: nextRole,
                                status: u.status,
                                permissions: nextPerms,
                              });
                            }}
                            aria-label={`Role for ${u.displayName}`}
                            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg disabled:opacity-60"
                          >
                            <option value="customer">Customer</option>
                            <option value="staff">Staff</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            disabled={isRootAdmin}
                            value={u.status}
                            onChange={(e) =>
                              void updateUserAccess(u, {
                                role: u.role,
                                status: e.target.value as UserStatus,
                                permissions: u.permissions,
                              })
                            }
                            aria-label={`Status for ${u.displayName}`}
                            className={`px-2.5 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-lg disabled:opacity-60 ${
                              u.status === 'suspended' ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-2">
                            {ALL_PERMISSIONS.map((perm) => {
                              const enabled = u.permissions.includes(perm);
                              return (
                                <button
                                  key={perm}
                                  type="button"
                                  disabled={isRootAdmin}
                                  onClick={() => togglePermission(u, perm)}
                                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer disabled:opacity-60 ${
                                    enabled
                                      ? 'bg-[#09090B] border-[#09090B] text-[#D4AF37]'
                                      : 'bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300'
                                  }`}
                                >
                                  {perm}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 h-fit">
              <h2 className="font-display text-xl font-bold text-zinc-950">Broadcast Team Alert</h2>
              <p className="text-xs text-zinc-500 mt-1">
                Dispatch a live alert to all Usama Motors Sahiwal staff and admins.
              </p>

              <form onSubmit={handleBroadcast} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Category</label>
                  <select
                    value={notifCat}
                    onChange={(e) => setNotifCat(e.target.value as NotificationCategory)}
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg"
                  >
                    <option value="system">System Announcement</option>
                    <option value="fleet">Fleet Alert</option>
                    <option value="booking">Booking Desk Alert</option>
                    <option value="access">Security / Access</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="Weekend wedding booking dispatch"
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Message</label>
                  <textarea
                    required
                    rows={3}
                    value={notifMsg}
                    onChange={(e) => setNotifMsg(e.target.value)}
                    placeholder="Prepare Mercedes-Maybach and Stretch Limousine for Saturday pickup..."
                    className="w-full px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#09090B] hover:bg-zinc-800 text-[#D4AF37] text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Send Real-Time Notification
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-100">
              <div className="px-6 py-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-zinc-950">
                  Live Notification Feed ({notifications.length})
                </h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllNotificationsRead()}
                    className="text-xs font-semibold text-amber-800 hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="p-10 text-center text-sm text-zinc-500">
                  No notifications recorded yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-6 py-4 flex items-start justify-between gap-4 ${
                      n.read ? '' : 'bg-amber-50/40'
                    }`}
                  >
                    <div>
                      <p className="text-xs text-amber-800 font-medium capitalize">{n.category}</p>
                      <h3 className="text-sm font-semibold text-zinc-950 mt-0.5">{n.title}</h3>
                      <p className="text-sm text-zinc-600 mt-1">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => void markNotificationRead(n.id)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-white cursor-pointer shrink-0"
                        title="Mark read"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* AUDIT TRAIL TAB */}
        {activeTab === 'audit' && isAdmin && (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            {auditLogs.length === 0 ? (
              <div className="p-12 text-center text-sm text-zinc-500">
                Audit logs appear here as vehicles, bookings, and user roles are modified.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-500 uppercase">
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Actor</th>
                      <th className="py-3 px-4">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-sm">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-zinc-950">
                          {log.action}
                        </td>
                        <td className="py-3 px-4 text-xs text-zinc-600">{log.actorEmail}</td>
                        <td className="py-3 px-4 text-sm text-zinc-700">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add / Edit Vehicle Modal with Photo Upload */}
      {vehicleModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-[#09090B] text-white border-b border-[#D4AF37]/30 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white">
                {editingVehicle ? `Edit ${editingVehicle.title}` : 'Add New Rental Vehicle'}
              </h2>
              <button
                type="button"
                onClick={() => setVehicleModalOpen(false)}
                className="w-9 h-9 rounded-lg border border-zinc-800 inline-flex items-center justify-center text-zinc-300 hover:bg-zinc-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Vehicle Name / Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={vForm.title}
                    onChange={(e) => setVForm({ ...vForm, title: e.target.value })}
                    placeholder="e.g. Mercedes-Benz S-Class"
                    className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={vForm.category}
                    onChange={(e) =>
                      setVForm({ ...vForm, category: e.target.value as VehicleCategory })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    {VEHICLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Make *</label>
                  <input
                    type="text"
                    required
                    value={vForm.make}
                    onChange={(e) => setVForm({ ...vForm, make: e.target.value })}
                    placeholder="Mercedes-Benz"
                    className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Model *</label>
                  <input
                    type="text"
                    required
                    value={vForm.model}
                    onChange={(e) => setVForm({ ...vForm, model: e.target.value })}
                    placeholder="S580"
                    className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Year *</label>
                  <input
                    type="number"
                    required
                    min={1980}
                    max={2030}
                    value={vForm.year}
                    onChange={(e) => setVForm({ ...vForm, year: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Daily Rental Rate (PKR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    step={500}
                    value={vForm.dailyRate}
                    onChange={(e) => setVForm({ ...vForm, dailyRate: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Seats *</label>
                  <input
                    type="number"
                    required
                    min={2}
                    max={20}
                    value={vForm.seats}
                    onChange={(e) => setVForm({ ...vForm, seats: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Availability Status *
                  </label>
                  <select
                    value={vForm.status}
                    onChange={(e) =>
                      setVForm({ ...vForm, status: e.target.value as VehicleStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="Available">Available</option>
                    <option value="Booked">Booked</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Body Style
                  </label>
                  <select
                    value={vForm.bodyType}
                    onChange={(e) => setVForm({ ...vForm, bodyType: e.target.value as BodyType })}
                    className="w-full px-2.5 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="Luxury Sedan">Luxury Sedan</option>
                    <option value="Sports Coupe">Sports Coupe</option>
                    <option value="SUV">SUV</option>
                    <option value="4x4 Pickup">4x4 Pickup</option>
                    <option value="Compact">Compact</option>
                    <option value="Limousine">Limousine</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Fuel</label>
                  <select
                    value={vForm.fuelType}
                    onChange={(e) => setVForm({ ...vForm, fuelType: e.target.value as FuelType })}
                    className="w-full px-2.5 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Transmission
                  </label>
                  <select
                    value={vForm.transmission}
                    onChange={(e) =>
                      setVForm({ ...vForm, transmission: e.target.value as TransmissionType })
                    }
                    className="w-full px-2.5 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="Automatic">Automatic</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Color</label>
                  <input
                    type="text"
                    required
                    value={vForm.color}
                    onChange={(e) => setVForm({ ...vForm, color: e.target.value })}
                    className="w-full px-2.5 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Engine *</label>
                  <input
                    type="text"
                    required
                    value={vForm.engine}
                    onChange={(e) => setVForm({ ...vForm, engine: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={vForm.city}
                    onChange={(e) => setVForm({ ...vForm, city: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Vehicle Image Upload & Studio Presets */}
              <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">Vehicle Photo</p>
                    <p className="text-[11px] text-zinc-500">
                      Upload a photo from your device, choose a studio preset, or paste an image URL.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#09090B] hover:bg-zinc-800 text-[#D4AF37] text-xs font-semibold rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage ? 'Optimizing...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleImageFileUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-4 aspect-[4/3] rounded-lg overflow-hidden border border-zinc-200 bg-zinc-950">
                    <VehicleImage
                      src={vForm.imageUrl}
                      alt={vForm.title || 'Vehicle preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-8 space-y-2">
                    <select
                      value={
                        STUDIO_IMAGE_PRESETS.some((p) => p.url === vForm.imageUrl)
                          ? vForm.imageUrl
                          : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) setVForm({ ...vForm, imageUrl: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg bg-white"
                    >
                      <option value="">Select a Showroom Studio Preset...</option>
                      {STUDIO_IMAGE_PRESETS.map((preset) => (
                        <option key={preset.label} value={preset.url}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={vForm.imageUrl.startsWith('data:') ? 'Uploaded Custom Photo (Ready)' : vForm.imageUrl}
                      onChange={(e) => {
                        if (!e.target.value.startsWith('Uploaded Custom Photo')) {
                          setVForm({ ...vForm, imageUrl: e.target.value });
                        }
                      }}
                      placeholder="/src/assets/images/... or https://..."
                      className="w-full px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={vForm.description}
                  onChange={(e) => setVForm({ ...vForm, description: e.target.value })}
                  placeholder="Describe chauffeur options, wedding packages, AC comfort, and specs..."
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setVehicleModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 border border-zinc-300 rounded-lg hover:bg-zinc-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVehicle || uploadingImage}
                  className="px-6 py-2 text-sm font-semibold bg-[#09090B] hover:bg-zinc-800 text-[#D4AF37] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {savingVehicle ? 'Saving...' : editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
