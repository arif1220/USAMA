import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'customer' | 'staff' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type VehicleStatus = 'Available' | 'Booked' | 'Maintenance';
export type VehicleCategory =
  | 'Luxury & Premium Cars'
  | 'SUV & 4x4 Collection'
  | 'Economy & Family Cars'
  | 'Special Vehicles';
export type FuelType = 'Petrol' | 'Hybrid' | 'Diesel' | 'Electric';
export type TransmissionType = 'Automatic' | 'Manual';
export type BodyType =
  | 'Luxury Sedan'
  | 'Sports Coupe'
  | 'SUV'
  | '4x4 Pickup'
  | 'Compact'
  | 'Limousine';
export type BookingStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
export type DriveOption = 'With Driver' | 'Without Driver';
export type NotificationCategory = 'booking' | 'fleet' | 'access' | 'system';

export interface Vehicle {
  id: string;
  title: string;
  make: string;
  model: string;
  year: number;
  dailyRate: number;
  category: VehicleCategory;
  seats: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  bodyType: BodyType;
  color: string;
  city: string;
  engine: string;
  status: VehicleStatus;
  featured: boolean;
  imageUrl: string;
  description: string;
  ownerId: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: UserStatus;
  permissions: string[];
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Booking {
  id: string;
  vehicleId: string;
  vehicleName: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  pickupLocation: string;
  destination: string;
  pickupDate: string;
  returnDate: string;
  rentalDuration: string;
  driveOption?: DriveOption;
  requirements?: string;
  estimatedRate?: number;
  status: BookingStatus;
  assignedTo?: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface AppNotification {
  id: string;
  recipientUid: string;
  targetScope: 'user' | 'admin';
  actorUid: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: 'vehicle' | 'user' | 'booking' | 'settings';
  targetId: string;
  summary: string;
  createdAt?: Timestamp | Date | string;
}

export const ALL_PERMISSIONS = [
  'inventory:read',
  'inventory:write',
  'bookings:manage',
  'users:manage',
  'notifications:broadcast',
] as const;

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  'Luxury & Premium Cars',
  'SUV & 4x4 Collection',
  'Economy & Family Cars',
  'Special Vehicles',
];

export const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled',
];

export const DRIVE_OPTIONS: DriveOption[] = ['With Driver', 'Without Driver'];

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mehararif210@gmail.com';

export const BUSINESS_INFO = {
  brandName: 'USAMA MOTORS & RENT A CAR',
  shortName: 'Usama Motors',
  tagline: 'Your Journey, Our Responsibility.',
  location: 'Near Daewoo Terminal, Sahiwal, Pakistan',
  shortLocation: 'Near Daewoo Terminal, Sahiwal',
  contactPerson: 'Hamza Jutt',
  displayPhone: '+92 313 6407051',
  telHref: 'tel:+923136407051',
  whatsappDigits: '923136407051',
  facebookUrl: 'https://www.facebook.com/share/1B1UsamaMotors/',
  instagramUrl: 'https://www.instagram.com/usamamotors.sahiwal/',
} as const;
