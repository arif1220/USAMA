import { Calendar, MapPin, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';
import { useDealership } from '../context/DealershipContext';
import { formatPKR } from '../data/seedVehicles';

export function CustomerBookingsView({ onBackToShowroom }: { onBackToShowroom: () => void }) {
  const { authUser, bookings, signInWithGoogle } = useDealership();

  const formatTime = (ts: unknown) => {
    const sec = (ts as { seconds?: number })?.seconds;
    if (!sec) return 'Just now';
    return new Date(sec * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (!authUser) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="bg-[#FFFEF9] border border-[#C99A2E]/45 rounded-2xl p-10 text-[#1C1508] shadow-xl">
          <h1 className="font-display text-3xl font-bold text-[#1C1508]">
            Sign in to view your bookings
          </h1>
          <p className="text-sm text-[#4E3D1E] mt-2">
            Track your car rental reservations and live confirmation updates from Usama Motors &amp; Rent a Car.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="mt-6 px-6 py-2.5 bg-gradient-to-r from-[#C89B2B] via-[#E2BE53] to-[#C89B2B] text-[#1C1508] text-sm font-bold rounded-lg hover:brightness-105 cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#1C1508]">My Rental Bookings</h1>
          <p className="text-sm text-[#5A4622] mt-1">
            Live reservation status updates from Usama Motors &amp; Rent a Car, Sahiwal
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToShowroom}
          className="px-4 py-2 text-sm font-semibold text-[#1C1508] bg-[#FFFEF9] border border-[#C99A2E]/50 rounded-lg hover:bg-[#F3E6C3] cursor-pointer"
        >
          Back to Fleet
        </button>
      </div>

      {bookings.length === 0 ? (
        <div className="bg-[#FFFEF9] border border-[#C99A2E]/40 rounded-2xl p-12 text-center shadow-sm">
          <MessageSquare className="w-8 h-8 text-[#9E720B] mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#1C1508]">No bookings found yet</h2>
          <p className="text-sm text-[#5A4622] mt-1">
            Select any vehicle from Our Car Collection to submit a booking request.
          </p>
          <button
            type="button"
            onClick={onBackToShowroom}
            className="mt-5 px-5 py-2.5 bg-[#241A08] text-[#F5DC84] text-sm font-semibold rounded-lg hover:bg-[#38290E] cursor-pointer"
          >
            Browse Car Collection
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFEF9] border border-[#C99A2E]/45 rounded-2xl divide-y divide-[#EEDFA9] shadow-sm">
          {bookings.map((bk, idx) => (
            <motion.div
              key={bk.id}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5629]">
                  <span className="font-mono text-[#855D06] font-bold">
                    #{bk.id.slice(-6).toUpperCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatTime(bk.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5" />
                    {bk.pickupDate} → {bk.returnDate}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#1C1508]">{bk.vehicleName}</h3>
                <p className="text-sm text-[#4E3D1E] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#855D06] shrink-0" />
                  {bk.pickupLocation} → {bk.destination} ({bk.rentalDuration} ·{' '}
                  {bk.driveOption || 'With Driver'})
                </p>
                {typeof bk.estimatedRate === 'number' && bk.estimatedRate > 0 && (
                  <p className="text-xs font-mono text-[#5A4622] tabular-nums">
                    Quoted Rate: {formatPKR(bk.estimatedRate)} / day
                  </p>
                )}
              </div>

              <div className="shrink-0">
                <span
                  className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg border ${
                    bk.status === 'Confirmed'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : bk.status === 'Completed'
                      ? 'bg-sky-50 border-sky-300 text-sky-800'
                      : bk.status === 'Cancelled'
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  Status: {bk.status}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
