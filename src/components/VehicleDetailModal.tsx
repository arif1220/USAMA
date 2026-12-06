import { useState } from 'react';
import { MapPin, MessageCircle, Phone, ShieldCheck, Users, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatPKR } from '../data/seedVehicles';
import { BUSINESS_INFO, DRIVE_OPTIONS, type DriveOption, type Vehicle } from '../types';
import { buildDirectWhatsAppUrl } from '../utils/validation';
import { VehicleImage } from './VehicleImage';

interface VehicleDetailModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onBookNow: (vehicle: Vehicle, driveOption: DriveOption) => void;
}

export function VehicleDetailModal({ vehicle, onClose, onBookNow }: VehicleDetailModalProps) {
  const [driveOption, setDriveOption] = useState<DriveOption>('With Driver');

  if (!vehicle) return null;

  const waUrl = buildDirectWhatsAppUrl(
    `Assalam-o-Alaikum Hamza Jutt (${BUSINESS_INFO.brandName}), I want to book ${vehicle.title} (${driveOption}, ${formatPKR(
      vehicle.dailyRate
    )}/day) in Sahiwal.`
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#1C1508]/65 flex items-center justify-center p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, x: 28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.28 }}
        className="bg-[#FFFEF9] border border-[#C99A2E]/50 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 bg-gradient-to-r from-[#F6E9C5] via-[#EFE0B4] to-[#F6E9C5] text-[#1C1508] border-b border-[#C99A2E]/45 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A4622]">
              <span className="text-[#855D06] font-bold uppercase tracking-wider">
                {vehicle.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.year}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.city}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  vehicle.status === 'Available'
                    ? 'text-emerald-800'
                    : vehicle.status === 'Booked'
                    ? 'text-amber-800'
                    : 'text-[#5A4622]'
                }`}
              >
                {vehicle.status}
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#1C1508] truncate mt-0.5">
              {vehicle.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close vehicle details"
            className="w-10 h-10 rounded-lg border border-[#C99A2E]/50 bg-[#FFFEF9] inline-flex items-center justify-center text-[#1C1508] hover:bg-[#FBF6E8] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 lg:border-r border-[#EEDFA9] space-y-5">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F4E9CC] border border-[#C99A2E]/35">
              <VehicleImage
                src={vehicle.imageUrl}
                alt={vehicle.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-[#EEDFA9]">
              <div>
                <p className="text-xs text-[#6E5629] uppercase tracking-wider">Daily Rental Rate</p>
                <p className="font-mono text-2xl font-bold text-[#1C1508] tabular-nums mt-0.5">
                  {formatPKR(vehicle.dailyRate)}{' '}
                  <span className="text-xs font-normal text-[#6E5629]">/ day</span>
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#4E3D1E]">
                <ShieldCheck className="w-4 h-4 text-[#855D06]" />
                <span>With Driver or Self-Drive Available</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#1C1508] mb-1.5">Vehicle Overview</h3>
              <p className="text-sm text-[#4E3D1E] leading-relaxed">{vehicle.description}</p>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 bg-[#FBF6E8] flex flex-col justify-between space-y-6">
            <div>
              <h3 className="font-display text-xl font-bold text-[#1C1508]">Specifications</h3>
              <p className="text-xs text-[#5A4622] mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#855D06]" />
                {BUSINESS_INFO.shortLocation}
              </p>

              <dl className="mt-5 divide-y divide-[#E7D6A2] text-sm">
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#6E5629]">Make / Model</dt>
                  <dd className="font-medium text-[#1C1508] text-right">
                    {vehicle.make} {vehicle.model}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#6E5629]">Body Style</dt>
                  <dd className="font-medium text-[#1C1508]">{vehicle.bodyType}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#6E5629]">Seats</dt>
                  <dd className="font-mono font-medium text-[#1C1508] inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#855D06]" />
                    {vehicle.seats} Passengers
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#6E5629]">Engine</dt>
                  <dd className="font-medium text-[#1C1508] text-right">{vehicle.engine}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#6E5629]">Transmission</dt>
                  <dd className="font-medium text-[#1C1508]">{vehicle.transmission}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#6E5629]">Fuel Type</dt>
                  <dd className="font-medium text-[#1C1508]">{vehicle.fuelType}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[#6E5629]">Exterior Color</dt>
                  <dd className="font-medium text-[#1C1508]">{vehicle.color}</dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5629] mb-1.5">
                  Driver Service Option
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DRIVE_OPTIONS.map((opt) => {
                    const active = driveOption === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setDriveOption(opt)}
                        className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#241A08] border-[#241A08] text-[#F5DC84] shadow-sm'
                            : 'bg-[#FFFEF9] border-[#C99A2E]/50 text-[#3B2E16] hover:bg-[#F3E6C3]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookNow(vehicle, driveOption);
                }}
                className="w-full py-3 px-4 bg-[#241A08] hover:bg-[#38290E] text-[#F5DC84] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Book Now ({driveOption})
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-gradient-to-r from-[#C89B2B] via-[#E2BE53] to-[#C89B2B] hover:brightness-105 text-[#1C1508] text-sm font-bold rounded-lg transition-all inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Instant Book on WhatsApp
              </a>

              <a
                href={BUSINESS_INFO.telHref}
                className="w-full py-2.5 px-4 border border-[#C99A2E]/50 text-[#1C1508] hover:bg-[#F3E6C3] text-xs font-mono font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2"
              >
                <Phone className="w-3.5 h-3.5 text-[#855D06]" />
                Call {BUSINESS_INFO.contactPerson}: {BUSINESS_INFO.displayPhone}
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
