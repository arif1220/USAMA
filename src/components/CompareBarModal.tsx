import { Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatPKR } from '../data/seedVehicles';
import type { Vehicle } from '../types';
import { VehicleImage } from './VehicleImage';

interface CompareBarModalProps {
  vehicles: Vehicle[];
  open: boolean;
  onClose: () => void;
  onRemove: (id: string) => void;
  onBookNow: (vehicle: Vehicle) => void;
}

export function CompareBarModal({
  vehicles,
  open,
  onClose,
  onRemove,
  onBookNow,
}: CompareBarModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#1C1508]/65 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="bg-[#FFFEF9] border border-[#C99A2E]/50 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 bg-gradient-to-r from-[#F6E9C5] via-[#EFE0B4] to-[#F6E9C5] text-[#1C1508] border-b border-[#C99A2E]/45 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C1508]">Compare Fleet Vehicles</h2>
            <p className="text-xs text-[#5A4622]">Side-by-side daily rates and specifications</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="w-9 h-9 rounded-lg border border-[#C99A2E]/50 bg-[#FFFEF9] inline-flex items-center justify-center text-[#1C1508] hover:bg-[#FBF6E8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-x-auto">
          {vehicles.length === 0 ? (
            <p className="text-sm text-[#5A4622] text-center py-8">
              Select up to 3 vehicles from Our Car Collection to compare.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {vehicles.map((v) => (
                <div
                  key={v.id}
                  className="bg-[#FBF6E8] border border-[#C99A2E]/40 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-[#EFE0B4]">
                      <VehicleImage
                        src={v.imageUrl}
                        alt={v.title}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemove(v.id)}
                        aria-label={`Remove ${v.title}`}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-[#FFFEF9]/95 text-[#3B2E16] hover:text-rose-700 inline-flex items-center justify-center shadow cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-4 space-y-3">
                      <div>
                        <p className="text-[11px] font-semibold text-[#855D06] uppercase">
                          {v.category}
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#1C1508]">{v.title}</h3>
                        <p className="font-mono text-base font-bold text-[#1C1508] tabular-nums mt-1">
                          {formatPKR(v.dailyRate)}{' '}
                          <span className="text-xs font-normal text-[#6E5629]">/ day</span>
                        </p>
                      </div>

                      <dl className="text-xs space-y-1.5 border-t border-[#E5D39E] pt-3">
                        <div className="flex justify-between">
                          <dt className="text-[#6E5629]">Seats</dt>
                          <dd className="font-mono text-[#1C1508]">{v.seats} Seats</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-[#6E5629]">Transmission</dt>
                          <dd className="text-[#1C1508]">{v.transmission}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-[#6E5629]">Fuel</dt>
                          <dd className="text-[#1C1508]">{v.fuelType}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-[#6E5629]">Engine</dt>
                          <dd className="text-[#1C1508] truncate max-w-[140px]">{v.engine}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="p-4 pt-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onBookNow(v);
                      }}
                      className="w-full py-2 text-xs font-semibold bg-[#241A08] text-[#F5DC84] rounded-lg hover:bg-[#38290E] cursor-pointer"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
