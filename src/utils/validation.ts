import {
  BUSINESS_INFO,
  type BodyType,
  type DriveOption,
  type FuelType,
  type TransmissionType,
  type VehicleCategory,
  type VehicleStatus,
} from '../types';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 && ID_PATTERN.test(cleaned) ? cleaned : `id_${Date.now()}`;
}

export function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function validateVehicleInput(input: {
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
  imageUrl: string;
  description: string;
}): string | null {
  if (input.title.trim().length < 2 || input.title.trim().length > 120) {
    return 'Vehicle name must be between 2 and 120 characters.';
  }
  if (input.make.trim().length < 2 || input.make.trim().length > 60) {
    return 'Make must be between 2 and 60 characters.';
  }
  if (input.model.trim().length < 1 || input.model.trim().length > 60) {
    return 'Model must be between 1 and 60 characters.';
  }
  if (!Number.isInteger(input.year) || input.year < 1980 || input.year > 2030) {
    return 'Year must be a whole number between 1980 and 2030.';
  }
  if (!Number.isFinite(input.dailyRate) || input.dailyRate <= 0 || input.dailyRate > 10000000) {
    return 'Daily rental rate must be between PKR 1 and 10,000,000.';
  }
  if (!Number.isInteger(input.seats) || input.seats < 2 || input.seats > 20) {
    return 'Seating capacity must be between 2 and 20.';
  }
  if (input.color.trim().length < 2 || input.color.trim().length > 40) {
    return 'Color must be between 2 and 40 characters.';
  }
  if (input.city.trim().length < 2 || input.city.trim().length > 60) {
    return 'City must be between 2 and 60 characters.';
  }
  if (input.engine.trim().length < 2 || input.engine.trim().length > 60) {
    return 'Engine specification must be between 2 and 60 characters.';
  }
  if (input.imageUrl.trim().length < 1 || input.imageUrl.trim().length > 250000) {
    return 'Vehicle image is missing or exceeds maximum allowed size (250KB).';
  }
  if (input.description.trim().length < 5 || input.description.trim().length > 2000) {
    return 'Description must be between 5 and 2000 characters.';
  }
  return null;
}

export function validateBookingInput(input: {
  customerName: string;
  customerPhone: string;
  vehicleId: string;
  pickupLocation: string;
  destination: string;
  pickupDate: string;
  returnDate: string;
  rentalDuration: string;
  driveOption: DriveOption;
  requirements: string;
}): string | null {
  if (input.customerName.trim().length < 2 || input.customerName.trim().length > 100) {
    return 'Please enter your full name (2–100 characters).';
  }
  if (input.customerPhone.trim().length < 5 || input.customerPhone.trim().length > 30) {
    return 'Please enter a valid phone / WhatsApp number.';
  }
  if (!input.vehicleId.trim()) {
    return 'Please select a vehicle from our collection.';
  }
  if (input.driveOption !== 'With Driver' && input.driveOption !== 'Without Driver') {
    return 'Please choose With Driver or Without Driver.';
  }
  if (input.pickupLocation.trim().length < 2 || input.pickupLocation.trim().length > 160) {
    return 'Please enter a pickup location.';
  }
  if (input.destination.trim().length < 2 || input.destination.trim().length > 160) {
    return 'Please enter your destination.';
  }
  if (input.pickupDate.trim().length < 4) {
    return 'Please choose a pickup date.';
  }
  if (input.returnDate.trim().length < 4) {
    return 'Please choose a return date.';
  }
  if (input.rentalDuration.trim().length < 1 || input.rentalDuration.trim().length > 60) {
    return 'Please specify the rental duration.';
  }
  if (input.requirements.trim().length > 1000) {
    return 'Additional requirements must be under 1000 characters.';
  }
  return null;
}

export function buildWhatsAppBookingUrl(details: {
  customerName: string;
  customerPhone: string;
  vehicleName: string;
  pickupLocation: string;
  destination: string;
  pickupDate: string;
  returnDate: string;
  rentalDuration: string;
  driveOption: DriveOption;
  requirements?: string;
  estimatedRate?: number;
}): string {
  const driveSummary =
    details.driveOption === 'With Driver'
      ? 'With Driver (Chauffeur Included)'
      : 'Without Driver (Self-Drive)';
  const lines = [
    `*${BUSINESS_INFO.brandName}*`,
    `Assalam-o-Alaikum Hamza Jutt! I would like to book a vehicle:`,
    ``,
    `• *Vehicle:* ${details.vehicleName}`,
    `• *Drive Option:* ${driveSummary}`,
    `• *Customer:* ${details.customerName}`,
    `• *Phone:* ${details.customerPhone}`,
    `• *Pickup Location:* ${details.pickupLocation}`,
    `• *Destination:* ${details.destination}`,
    `• *Pickup Date:* ${details.pickupDate}`,
    `• *Return Date:* ${details.returnDate}`,
    `• *Duration:* ${details.rentalDuration}`,
  ];

  if (typeof details.estimatedRate === 'number' && details.estimatedRate > 0) {
    lines.push(`• *Quoted Daily Rate:* PKR ${details.estimatedRate.toLocaleString('en-PK')}/day`);
  }
  if (details.requirements && details.requirements.trim()) {
    lines.push(`• *Requirements:* ${details.requirements.trim()}`);
  }
  lines.push('', `Sent via Usama Motors Sahiwal Website`);

  return `https://wa.me/${BUSINESS_INFO.whatsappDigits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildDirectWhatsAppUrl(customMessage?: string): string {
  const text =
    customMessage ||
    `Assalam-o-Alaikum Hamza Jutt (${BUSINESS_INFO.brandName}), I would like to inquire about renting a car in Sahiwal.`;
  return `https://wa.me/${BUSINESS_INFO.whatsappDigits}?text=${encodeURIComponent(text)}`;
}
