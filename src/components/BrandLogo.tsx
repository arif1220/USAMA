import { BUSINESS_INFO } from '../types';

interface BrandLogoProps {
  showTagline?: boolean;
  tone?: 'dark' | 'light';
  layout?: 'navbar' | 'footer';
}

export function BrandLogo({
  showTagline = false,
  tone = 'light',
  layout = 'navbar',
}: BrandLogoProps) {
  const titleColor = tone === 'dark' ? 'text-[#FFFDF5]' : 'text-[#1C1508]';
  const subColor = tone === 'dark' ? 'text-[#F3D77A]' : 'text-[#855D06]';

  const isFooter = layout === 'footer';

  return (
    <div className="inline-flex items-center gap-3 select-none max-w-full min-w-0">
      {/* Luxury Car Silhouette Crest */}
      <svg
        width="44"
        height="26"
        viewBox="0 0 88 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M8 31C10 29 14 27 21 25L31 15C35 11.5 41 10 50 10C58 10 64 12.5 70 18L79 22C82.5 23.5 84 26.5 84 30V33H76C75 28.5 71 25.5 66.5 25.5C62 25.5 58 28.5 57 33H31C30 28.5 26 25.5 21.5 25.5C17 25.5 13 28.5 12 33H5C5 32 6 31.5 8 31Z"
          stroke={tone === 'dark' ? '#E5C453' : '#9E720B'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27 23L34 15.5C37.5 13 42.5 12.5 50 12.5C56 12.5 61 14.5 65.5 19.5H29"
          stroke="#D4AF37"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="21.5" cy="34" r="5" stroke={tone === 'dark' ? '#E5C453' : '#9E720B'} strokeWidth="2.4" />
        <circle cx="66.5" cy="34" r="5" stroke={tone === 'dark' ? '#E5C453' : '#9E720B'} strokeWidth="2.4" />
        <line x1="6" y1="42" x2="82" y2="42" stroke="#D4AF37" strokeOpacity="0.6" strokeWidth="1.6" />
      </svg>

      <div className="text-left min-w-0">
        <p
          className={`font-royal font-bold uppercase ${titleColor} ${
            isFooter
              ? 'text-sm sm:text-base tracking-wide leading-snug break-words'
              : 'text-sm sm:text-base xl:text-lg tracking-wider whitespace-nowrap leading-none'
          }`}
        >
          {BUSINESS_INFO.brandName}
        </p>
        {showTagline && (
          <p
            className={`font-script leading-snug mt-1 ${subColor} ${
              isFooter ? 'text-xl sm:text-2xl' : 'text-xl whitespace-nowrap'
            }`}
          >
            {BUSINESS_INFO.tagline}
          </p>
        )}
      </div>
    </div>
  );
}
