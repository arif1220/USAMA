import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { INITIAL_VEHICLES } from '../data/seedVehicles';
import {
  ALL_PERMISSIONS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  type AppNotification,
  type AuditLog,
  type Booking,
  type BookingStatus,
  type DriveOption,
  type NotificationCategory,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type Vehicle,
} from '../types';
import { buildWhatsAppBookingUrl, clampString, sanitizeId } from '../utils/validation';

interface SubmitBookingInput {
  vehicle: Vehicle;
  customerName: string;
  customerPhone: string;
  pickupLocation: string;
  destination: string;
  pickupDate: string;
  returnDate: string;
  rentalDuration: string;
  driveOption: DriveOption;
  requirements?: string;
}

interface DealershipContextValue {
  authUser: User | null;
  authLoading: boolean;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  isStaffOrAdmin: boolean;
  vehicles: Vehicle[];
  vehiclesFromDb: boolean;
  vehiclesLoading: boolean;
  bookings: Booking[];
  notifications: AppNotification[];
  unreadCount: number;
  usersList: UserProfile[];
  auditLogs: AuditLog[];
  toastMessage: { text: string; type: 'success' | 'error' | 'info' } | null;
  clearToast: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  seedShowroomInventory: () => Promise<void>;
  syncOriginalPhotos: () => Promise<void>;
  saveVehicle: (
    data: Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  deleteVehicle: (vehicleId: string) => Promise<void>;
  submitBooking: (input: SubmitBookingInput) => Promise<{ bookingId: string; whatsappUrl: string }>;
  updateBookingStatus: (booking: Booking, status: BookingStatus, assignedTo?: string) => Promise<void>;
  updateUserAccess: (
    targetUser: UserProfile,
    updates: { role: UserRole; status: UserStatus; permissions: string[] }
  ) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  broadcastNotification: (
    title: string,
    message: string,
    category: NotificationCategory
  ) => Promise<void>;
}

const DealershipContext = createContext<DealershipContextValue | undefined>(undefined);

export function DealershipProvider({ children }: { children: React.ReactNode }) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [dbVehicles, setDbVehicles] = useState<Vehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [personalNotifications, setPersonalNotifications] = useState<AppNotification[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<AppNotification[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  const autoSeededRef = useRef(false);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage({ text, type });
  };

  const clearToast = () => setToastMessage(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const isBootstrappedAdmin =
    Boolean(authUser?.emailVerified) && authUser?.email === BOOTSTRAPPED_ADMIN_EMAIL;

  const isAdmin =
    isBootstrappedAdmin ||
    (Boolean(authUser?.emailVerified) &&
      userProfile?.role === 'admin' &&
      userProfile?.status === 'active');

  const isStaffOrAdmin =
    isAdmin ||
    (Boolean(authUser?.emailVerified) &&
      userProfile?.role === 'staff' &&
      userProfile?.status === 'active');

  // Auth listener + automatic profile creation/sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setUserProfile(null);
        setBookings([]);
        setPersonalNotifications([]);
        setAdminNotifications([]);
        setUsersList([]);
        setAuditLogs([]);
        setAuthLoading(false);
        return;
      }

      const userPath = `users/${user.uid}`;
      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const isSuper = user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL;
          const profilePayload = {
            uid: user.uid,
            displayName: clampString(user.displayName || user.email?.split('@')[0] || 'Client', 100),
            email: clampString(user.email || 'client@usamamotors.pk', 160),
            phone: '',
            role: (isSuper ? 'admin' : 'customer') as UserRole,
            status: 'active' as UserStatus,
            permissions: isSuper ? [...ALL_PERMISSIONS] : ['inventory:read'],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, profilePayload);

          const notifId = sanitizeId(`welcome_${user.uid}_${Date.now()}`);
          await setDoc(doc(db, 'notifications', notifId), {
            id: notifId,
            recipientUid: user.uid,
            targetScope: 'user',
            actorUid: user.uid,
            title: 'Welcome to Usama Motors & Rent a Car',
            message: isSuper
              ? 'Super Admin access is active. Manage your 21-car Sahiwal rental fleet, image uploads, bookings, and staff roles.'
              : 'Your account is active. Track rental reservations and live confirmation updates here.',
            category: 'system',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Subscribe to current user profile document
  useEffect(() => {
    if (!authUser) return;
    const path = `users/${authUser.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
    return () => unsub();
  }, [authUser]);

  // Public vehicles subscription
  useEffect(() => {
    const path = 'vehicles';
    const q = query(
      collection(db, 'vehicles'),
      where('status', 'in', ['Available', 'Booked', 'Maintenance'])
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Vehicle);
        // Preserve canonical catalog order when items match INITIAL_VEHICLES, newest custom first
        const orderIndex = new globalThis.Map<string, number>(
          INITIAL_VEHICLES.map((item, idx) => [item.id, idx])
        );
        list.sort((a, b) => {
          const aIdx = orderIndex.get(a.id);
          const bIdx = orderIndex.get(b.id);
          if (aIdx !== undefined && bIdx !== undefined) return aIdx - bIdx;
          if (aIdx !== undefined) return 1;
          if (bIdx !== undefined) return -1;
          const aTime = (a.createdAt as { seconds?: number })?.seconds ?? 0;
          const bTime = (b.createdAt as { seconds?: number })?.seconds ?? 0;
          return bTime - aTime;
        });
        setDbVehicles(list);
        setVehiclesLoading(false);
      },
      (err) => {
        setVehiclesLoading(false);
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
    return () => unsub();
  }, []);

  // Bookings subscription (staff/admin gets all; signed-in customer gets own)
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) {
      setBookings([]);
      return;
    }
    const path = 'bookings';
    const q = isStaffOrAdmin
      ? query(collection(db, 'bookings'))
      : query(collection(db, 'bookings'), where('userId', '==', authUser.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Booking);
        list.sort((a, b) => {
          const aTime = (a.createdAt as { seconds?: number })?.seconds ?? 0;
          const bTime = (b.createdAt as { seconds?: number })?.seconds ?? 0;
          return bTime - aTime;
        });
        setBookings(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return () => unsub();
  }, [authUser, isStaffOrAdmin]);

  // Personal notifications subscription
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) {
      setPersonalNotifications([]);
      return;
    }
    const path = 'notifications';
    const q = query(collection(db, 'notifications'), where('recipientUid', '==', authUser.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPersonalNotifications(snap.docs.map((d) => d.data() as AppNotification));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return () => unsub();
  }, [authUser]);

  // Admin team notifications subscription
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || !isStaffOrAdmin) {
      setAdminNotifications([]);
      return;
    }
    const path = 'notifications';
    const q = query(collection(db, 'notifications'), where('targetScope', '==', 'admin'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setAdminNotifications(snap.docs.map((d) => d.data() as AppNotification));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return () => unsub();
  }, [authUser, isStaffOrAdmin]);

  // Admin users & audit logs subscriptions
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || !isAdmin) {
      setUsersList([]);
      setAuditLogs([]);
      return;
    }
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as UserProfile);
        list.sort((a, b) => a.displayName.localeCompare(b.displayName));
        setUsersList(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubLogs = onSnapshot(
      collection(db, 'audit_logs'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AuditLog);
        list.sort((a, b) => {
          const aTime = (a.createdAt as { seconds?: number })?.seconds ?? 0;
          const bTime = (b.createdAt as { seconds?: number })?.seconds ?? 0;
          return bTime - aTime;
        });
        setAuditLogs(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
    );

    return () => {
      unsubUsers();
      unsubLogs();
    };
  }, [authUser, isAdmin]);

  const vehiclesFromDb = dbVehicles.length > 0;
  const vehicles: Vehicle[] = useMemo(() => {
    if (dbVehicles.length > 0) return dbVehicles;
    return INITIAL_VEHICLES.map((v) => ({
      ...v,
      ownerId: 'sahiwal_fleet_catalog',
    }));
  }, [dbVehicles]);

  const notifications = useMemo(() => {
    const map = new globalThis.Map<string, AppNotification>();
    for (const n of personalNotifications) map.set(n.id, n);
    for (const n of adminNotifications) map.set(n.id, n);
    return Array.from(map.values()).sort((a, b) => {
      const aTime = (a.createdAt as { seconds?: number })?.seconds ?? 0;
      const bTime = (b.createdAt as { seconds?: number })?.seconds ?? 0;
      return bTime - aTime;
    });
  }, [personalNotifications, adminNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const writeAuditLog = async (
    action: string,
    targetType: AuditLog['targetType'],
    targetId: string,
    summary: string
  ) => {
    if (!authUser) return;
    const logId = sanitizeId(`log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    try {
      await setDoc(doc(db, 'audit_logs', logId), {
        id: logId,
        actorUid: authUser.uid,
        actorEmail: clampString(authUser.email || 'admin@usamamotors.pk', 160),
        action: clampString(action, 80),
        targetType,
        targetId: clampString(targetId, 128),
        summary: clampString(summary, 300),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `audit_logs/${logId}`);
    }
  };

  const seedShowroomInventory = async () => {
    if (!authUser || !isStaffOrAdmin) return;
    try {
      const batch = writeBatch(db);
      for (const item of INITIAL_VEHICLES) {
        const ref = doc(db, 'vehicles', item.id);
        batch.set(ref, {
          ...item,
          ownerId: authUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await writeAuditLog(
        'SEED_FLEET',
        'vehicle',
        'sahiwal_rental_fleet',
        `Published ${INITIAL_VEHICLES.length} Usama Motors & Rent a Car vehicles to Firestore.`
      );
      showToast(`Published all ${INITIAL_VEHICLES.length} Sahiwal fleet vehicles to live inventory.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'vehicles');
    }
  };

  const syncOriginalPhotos = async () => {
    if (!authUser || !isStaffOrAdmin) return;
    try {
      const batch = writeBatch(db);
      let count = 0;
      for (const item of INITIAL_VEHICLES) {
        const existing = dbVehicles.find((v) => v.id === item.id);
        if (existing && !existing.imageUrl.startsWith('data:')) {
          batch.update(doc(db, 'vehicles', item.id), {
            imageUrl: item.imageUrl,
            updatedAt: serverTimestamp(),
          });
          count++;
        }
      }
      if (count === 0) {
        showToast('All catalog vehicles already display updated photos.', 'info');
        return;
      }
      await batch.commit();
      showToast(`Updated ${count} showroom vehicle photos in Firestore.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'vehicles');
    }
  };

  // Auto-seed once when verified staff/admin signs in and Firestore fleet is empty
  useEffect(() => {
    if (!vehiclesLoading && !vehiclesFromDb && isStaffOrAdmin && authUser && !autoSeededRef.current) {
      autoSeededRef.current = true;
      void seedShowroomInventory();
    }
  }, [vehiclesLoading, vehiclesFromDb, isStaffOrAdmin, authUser]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in to Usama Motors & Rent a Car.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      showToast(msg, 'error');
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    showToast('Signed out successfully.', 'info');
  };

  const saveVehicle = async (
    data: Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!authUser || !isStaffOrAdmin) {
      showToast('Staff or Admin access is required to manage fleet vehicles.', 'error');
      return;
    }

    const vehicleId = existingId
      ? sanitizeId(existingId)
      : sanitizeId(`um_${data.make}_${data.model}_${Date.now()}`.toLowerCase());

    const cleanFields = {
      title: clampString(data.title, 120),
      make: clampString(data.make, 60),
      model: clampString(data.model, 60),
      year: Math.round(data.year),
      dailyRate: Number(data.dailyRate),
      category: data.category,
      seats: Math.round(data.seats),
      fuelType: data.fuelType,
      transmission: data.transmission,
      bodyType: data.bodyType,
      color: clampString(data.color, 40),
      city: clampString(data.city, 60),
      engine: clampString(data.engine, 60),
      status: data.status,
      featured: Boolean(data.featured),
      imageUrl: clampString(data.imageUrl, 250000),
      description: clampString(data.description, 2000),
    };

    try {
      if (existingId && dbVehicles.some((v) => v.id === existingId)) {
        await updateDoc(doc(db, 'vehicles', vehicleId), {
          ...cleanFields,
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog(
          'UPDATE_VEHICLE',
          'vehicle',
          vehicleId,
          `Updated ${cleanFields.title} (PKR ${cleanFields.dailyRate}/day · ${cleanFields.status}).`
        );
        showToast('Vehicle listing updated.', 'success');
      } else {
        await setDoc(doc(db, 'vehicles', vehicleId), {
          id: vehicleId,
          ...cleanFields,
          ownerId: authUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await writeAuditLog(
          'CREATE_VEHICLE',
          'vehicle',
          vehicleId,
          `Added ${cleanFields.title} to Sahiwal rental fleet.`
        );
        showToast('New vehicle added to fleet.', 'success');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `vehicles/${vehicleId}`);
    }
  };

  const deleteVehicle = async (vehicleId: string) => {
    if (!authUser || !isAdmin) {
      showToast('Only Admins can delete fleet vehicles.', 'error');
      return;
    }
    try {
      await deleteDoc(doc(db, 'vehicles', vehicleId));
      await writeAuditLog('DELETE_VEHICLE', 'vehicle', vehicleId, `Removed vehicle ${vehicleId}.`);
      showToast('Vehicle removed from fleet.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `vehicles/${vehicleId}`);
    }
  };

  const submitBooking = async (input: SubmitBookingInput) => {
    const bookingId = sanitizeId(`bk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    const userId = authUser && authUser.emailVerified ? authUser.uid : 'guest';

    const whatsappUrl = buildWhatsAppBookingUrl({
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      vehicleName: input.vehicle.title,
      pickupLocation: input.pickupLocation,
      destination: input.destination,
      pickupDate: input.pickupDate,
      returnDate: input.returnDate,
      rentalDuration: input.rentalDuration,
      driveOption: input.driveOption,
      requirements: input.requirements,
      estimatedRate: input.vehicle.dailyRate,
    });

    const payload: Record<string, unknown> = {
      id: bookingId,
      vehicleId: sanitizeId(input.vehicle.id),
      vehicleName: clampString(input.vehicle.title, 120),
      userId,
      customerName: clampString(input.customerName, 100),
      customerPhone: clampString(input.customerPhone, 30),
      pickupLocation: clampString(input.pickupLocation, 160),
      destination: clampString(input.destination, 160),
      pickupDate: clampString(input.pickupDate, 40),
      returnDate: clampString(input.returnDate, 40),
      rentalDuration: clampString(input.rentalDuration, 60),
      driveOption: input.driveOption,
      estimatedRate: Number(input.vehicle.dailyRate),
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (input.requirements && input.requirements.trim().length > 0) {
      payload.requirements = clampString(input.requirements, 1000);
    }

    try {
      await setDoc(doc(db, 'bookings', bookingId), payload);

      if (authUser && authUser.emailVerified) {
        const adminNotifId = sanitizeId(`ntf_adm_${Date.now()}`);
        await setDoc(doc(db, 'notifications', adminNotifId), {
          id: adminNotifId,
          recipientUid: 'admins',
          targetScope: 'admin',
          actorUid: authUser.uid,
          title: `New Booking: ${clampString(input.vehicle.title, 40)}`,
          message: clampString(
            `${input.customerName} (${input.customerPhone}) requested ${input.vehicle.title} · ${input.driveOption} from ${input.pickupDate} to ${input.returnDate}.`,
            400
          ),
          category: 'booking',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      showToast(
        `Booking saved (#${bookingId.slice(-6).toUpperCase()}). Continue on WhatsApp to confirm with Hamza Jutt.`,
        'success'
      );
    } catch (err) {
      console.error('Booking Firestore save error:', err);
      showToast('Booking ready — opening WhatsApp confirmation with Hamza Jutt.', 'info');
    }

    return { bookingId, whatsappUrl };
  };

  const updateBookingStatus = async (
    booking: Booking,
    status: BookingStatus,
    assignedTo?: string
  ) => {
    if (!authUser || !isStaffOrAdmin) return;
    try {
      const updates: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (assignedTo !== undefined) {
        updates.assignedTo = clampString(assignedTo, 128);
      }
      await updateDoc(doc(db, 'bookings', booking.id), updates);

      if (booking.userId !== 'guest') {
        const userNotifId = sanitizeId(`ntf_usr_${Date.now()}`);
        await setDoc(doc(db, 'notifications', userNotifId), {
          id: userNotifId,
          recipientUid: booking.userId,
          targetScope: 'user',
          actorUid: authUser.uid,
          title: `Booking ${status}`,
          message: clampString(
            `Your rental reservation for ${booking.vehicleName} (${booking.pickupDate}) is now ${status}.`,
            400
          ),
          category: 'booking',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await writeAuditLog(
        'UPDATE_BOOKING',
        'booking',
        booking.id,
        `Updated booking for ${booking.customerName} (${booking.vehicleName}) to ${status}.`
      );
      showToast(`Booking status updated to ${status}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${booking.id}`);
    }
  };

  const updateUserAccess = async (
    targetUser: UserProfile,
    updates: { role: UserRole; status: UserStatus; permissions: string[] }
  ) => {
    if (!authUser || !isAdmin) {
      showToast('Only Admins can modify user access.', 'error');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        role: updates.role,
        status: updates.status,
        permissions: updates.permissions.slice(0, 10),
        updatedAt: serverTimestamp(),
      });

      const notifId = sanitizeId(`ntf_acc_${Date.now()}`);
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientUid: targetUser.uid,
        targetScope: 'user',
        actorUid: authUser.uid,
        title: 'Account Access Updated',
        message: `Your Usama Motors role is now ${updates.role.toUpperCase()} (${updates.status}).`,
        category: 'access',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await writeAuditLog(
        'UPDATE_USER_ACCESS',
        'user',
        targetUser.uid,
        `Updated ${targetUser.email} to role=${updates.role}, status=${updates.status}.`
      );
      showToast(`Updated access for ${targetUser.displayName}.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const markNotificationRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
    }
  };

  const markAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'notifications', n.id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast('All notifications marked as read.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  const broadcastNotification = async (
    title: string,
    message: string,
    category: NotificationCategory
  ) => {
    if (!authUser || !isStaffOrAdmin) return;
    const notifId = sanitizeId(`ntf_brd_${Date.now()}`);
    try {
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientUid: 'admins',
        targetScope: 'admin',
        actorUid: authUser.uid,
        title: clampString(title, 120),
        message: clampString(message, 400),
        category,
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Team notification dispatched.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notifications/${notifId}`);
    }
  };

  return (
    <DealershipContext.Provider
      value={{
        authUser,
        authLoading,
        userProfile,
        isAdmin,
        isStaffOrAdmin,
        vehicles,
        vehiclesFromDb,
        vehiclesLoading,
        bookings,
        notifications,
        unreadCount,
        usersList,
        auditLogs,
        toastMessage,
        clearToast,
        showToast,
        signInWithGoogle,
        signOut,
        seedShowroomInventory,
        syncOriginalPhotos,
        saveVehicle,
        deleteVehicle,
        submitBooking,
        updateBookingStatus,
        updateUserAccess,
        markNotificationRead,
        markAllNotificationsRead,
        broadcastNotification,
      }}
    >
      {children}
    </DealershipContext.Provider>
  );
}

export function useDealership() {
  const ctx = useContext(DealershipContext);
  if (!ctx) {
    throw new Error('useDealership must be used inside DealershipProvider');
  }
  return ctx;
}
