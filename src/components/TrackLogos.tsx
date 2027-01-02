import type { StudyTrack } from '../data/studyCases';

const SVG_INNER: Record<StudyTrack['id'], string> = {
  'python-coder': `
    <defs>
      <linearGradient id="pyBlue" x1="42" y1="24" x2="132" y2="118" gradientUnits="userSpaceOnUse">
        <stop stop-color="#4B9CD3" />
        <stop offset="1" stop-color="#2E6798" />
      </linearGradient>
      <linearGradient id="pyGold" x1="68" y1="82" x2="160" y2="176" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFE45E" />
        <stop offset="1" stop-color="#F0B823" />
      </linearGradient>
    </defs>
    <path d="M99 24C64 24 66 39 66 39V57H101V63H51C51 63 26 60 26 97C26 134 48 132 48 132H62V114C62 114 61 92 84 92H121C121 92 141 92 141 72V42C141 42 144 24 99 24Z" fill="url(#pyBlue)" stroke="#0B1320" stroke-width="3" stroke-linejoin="miter" />
    <rect x="78" y="36" width="10" height="10" fill="#FFFFFF" />
    <path d="M101 176C136 176 134 161 134 161V143H99V137H149C149 137 174 140 174 103C174 66 152 68 152 68H138V86C138 86 139 108 116 108H79C79 108 59 108 59 128V158C59 158 56 176 101 176Z" fill="url(#pyGold)" stroke="#0B1320" stroke-width="3" stroke-linejoin="miter" />
    <rect x="112" y="154" width="10" height="10" fill="#0B1320" />
  `,
  'python-gamedev': `
    <defs>
      <linearGradient id="padBlue" x1="20" y1="48" x2="130" y2="156" gradientUnits="userSpaceOnUse">
        <stop stop-color="#4B9CD3" />
        <stop offset="1" stop-color="#2B6291" />
      </linearGradient>
      <linearGradient id="padGold" x1="100" y1="54" x2="180" y2="156" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFE45E" />
        <stop offset="1" stop-color="#F0B823" />
      </linearGradient>
    </defs>
    <polygon points="42,54 108,54 94,126 74,126 52,154 24,154 18,120" fill="url(#padBlue)" stroke="#0B1320" stroke-width="3" stroke-linejoin="miter" />
    <polygon points="108,54 158,54 182,120 176,154 148,154 126,126 94,126" fill="url(#padGold)" stroke="#0B1320" stroke-width="3" stroke-linejoin="miter" />
    <polygon points="48,44 78,44 82,54 44,54" fill="#FFE45E" stroke="#0B1320" stroke-width="2.5" />
    <polygon points="122,44 152,44 156,54 118,54" fill="#4B9CD3" stroke="#0B1320" stroke-width="2.5" />
    <path d="M55 72H69V85H82V99H69V112H55V99H42V85H55V72Z" fill="#FFE45E" stroke="#0B1320" stroke-width="2.8" stroke-linejoin="miter" />
    <rect x="136" y="69" width="14" height="14" fill="#2E6798" stroke="#0B1320" stroke-width="2.5" />
    <rect x="136" y="101" width="14" height="14" fill="#0B1320" />
    <rect x="120" y="85" width="14" height="14" fill="#2E6798" stroke="#0B1320" stroke-width="2.5" />
    <rect x="152" y="85" width="14" height="14" fill="#FFFFFF" stroke="#0B1320" stroke-width="2.5" />
    <rect x="91" y="96" width="9" height="4" fill="#0B1320" />
    <rect x="104" y="96" width="9" height="4" fill="#0B1320" />
  `,
  'js-dev': `
    <rect x="24" y="24" width="152" height="152" rx="3" fill="#F7DF1E" stroke="#0B1320" stroke-width="3" />
    <path d="M103 90V143C103 159 92 166 76 166C62 166 54 159 50 149L64 141C66 146 69 151 75 151C82 151 86 148 86 138V90H103Z" fill="#111215" />
    <path d="M142 166C126 166 116 158 111 147L125 139C129 146 134 151 143 151C150 151 155 148 155 142C155 136 149 133 139 129L133 126C119 120 112 113 112 99C112 86 123 76 140 76C153 76 162 81 167 92L153 101C150 95 146 92 140 92C134 92 130 95 130 99C130 105 134 107 145 112L151 114C167 121 172 129 172 142C172 158 159 166 142 166Z" fill="#111215" />
  `,
};

export type VinylIconId =
  | StudyTrack['id']
  | 'submission'
  | 'users'
  | 'profile'
  | 'achievement'
  | 'help';

const EXTRA_SVG_INNER: Record<
  'submission' | 'users' | 'profile' | 'achievement' | 'help',
  string
> = {
  submission: `
    <rect x="26" y="54" width="108" height="78" rx="3" fill="#F5EAD4" stroke="#0B1320" stroke-width="3.5" />
    <polyline points="28,56 80,98 132,56" fill="none" stroke="#0B1320" stroke-width="3.5" stroke-linejoin="miter" />
    <circle cx="80" cy="92" r="11" fill="#E0352B" stroke="#0B1320" stroke-width="2.5" />
    <rect x="145" y="42" width="18" height="10" rx="2" fill="#C98A4B" stroke="#0B1320" stroke-width="2.5" />
    <path d="M146 52V68L132 84V146C132 151.5 136.5 156 142 156H166C171.5 156 176 151.5 176 146V84L162 68V52H146Z" fill="#5CE1E6" fill-opacity="0.78" stroke="#0B1320" stroke-width="3.5" stroke-linejoin="miter" />
    <rect x="147" y="92" width="14" height="44" rx="4" fill="#FAF3E0" stroke="#0B1320" stroke-width="2" />
  `,
  users: `
    <circle cx="76" cy="68" r="24" fill="#FB923C" stroke="#0B1320" stroke-width="3.5" />
    <path d="M32 150C32 124 51.7 104 76 104C100.3 104 120 124 120 150H32Z" fill="#FB923C" stroke="#0B1320" stroke-width="3.5" stroke-linejoin="miter" />
    <circle cx="132" cy="74" r="19" fill="#FDE047" stroke="#0B1320" stroke-width="3.5" />
    <path d="M106 150C108 130 121 114 138 114C155.5 114 169 130 169 150H106Z" fill="#FDE047" stroke="#0B1320" stroke-width="3.5" stroke-linejoin="miter" />
  `,
  profile: `
    <rect x="34" y="36" width="132" height="128" rx="6" fill="#C084FC" fill-opacity="0.22" stroke="#E9D5FF" stroke-width="3" />
    <circle cx="100" cy="78" r="24" fill="#E9D5FF" stroke="#0B1320" stroke-width="3.5" />
    <path d="M54 152C54 126.5 74.6 108 100 108C125.4 108 146 126.5 146 152H54Z" fill="#C084FC" stroke="#0B1320" stroke-width="3.5" />
  `,
  achievement: `
    <path d="M30 62H170V84C161 84 154 91 154 100C154 109 161 116 170 116V138H30V116C39 116 46 109 46 100C46 91 39 84 30 84V62Z" fill="#FFCA1A" stroke="#0B1320" stroke-width="4" stroke-linejoin="miter" />
    <rect x="48" y="74" width="104" height="52" rx="2" fill="#F59E0B" fill-opacity="0.35" stroke="#0B1320" stroke-width="2.5" stroke-dasharray="6 4" />
    <polygon points="100,77 106,91 122,92 110,102 114,117 100,109 86,117 90,102 78,92 94,91" fill="#FF85D0" stroke="#0B1320" stroke-width="3" stroke-linejoin="round" />
  `,
  help: `
    <path d="M28 50C28 43.4 33.4 38 40 38H116C122.6 38 128 43.4 128 50V96C128 102.6 122.6 108 116 108H66L40 128V108C33.4 108 28 102.6 28 96V50Z" fill="#FB7185" stroke="#0B1320" stroke-width="4" stroke-linejoin="round" />
    <path d="M68 62C68 55.9 72.7 52 79 52C85.3 52 90 55.8 90 61.5C90 66.2 86.7 68.7 82.5 71.1C79.8 72.7 79 74.2 79 77.5V79" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" />
    <circle cx="79" cy="90" r="3.4" fill="#FFFFFF" />
    <path d="M84 94C84 88.5 88.5 84 94 84H162C167.5 84 172 88.5 172 94V132C172 137.5 167.5 142 162 142H150V159L129 142H94C88.5 142 84 137.5 84 132V94Z" fill="#FDE047" stroke="#0B1320" stroke-width="4" stroke-linejoin="round" />
    <circle cx="112" cy="113" r="5" fill="#0B1320" />
    <circle cx="128" cy="113" r="5" fill="#0B1320" />
    <circle cx="144" cy="113" r="5" fill="#0B1320" />
  `,
};

export function getTrackSvgMarkup(trackId: StudyTrack['id']): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200" fill="none">${SVG_INNER[trackId]}</svg>`;
}

export function TrackLogo({ trackId }: { trackId: VinylIconId }) {
  const inner =
    trackId in SVG_INNER
      ? SVG_INNER[trackId as StudyTrack['id']]
      : EXTRA_SVG_INNER[
          trackId as
            | 'submission'
            | 'users'
            | 'profile'
            | 'achievement'
            | 'help'
        ];

  return (
    <svg
      viewBox="0 0 200 200"
      className="w-full h-full select-none"
      fill="none"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}
