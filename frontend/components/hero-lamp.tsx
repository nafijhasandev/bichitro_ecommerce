import { HeroCatalogProducts } from "./hero-catalog-products";

export function HeroLamp() {
  return (
    <svg className="hero-lamp" viewBox="38 100 620 490" role="img" aria-labelledby="hero-lamp-title">
      <title id="hero-lamp-title">Desk lamp illuminating a colorful display of stationery and art supplies</title>
      <defs>
        <linearGradient id="desk-lamp-enamel" x2="1" y2=".26">
          <stop stopColor="#9d8e77" />
          <stop offset=".16" stopColor="#d1c2a8" />
          <stop offset=".35" stopColor="#f4ead6" />
          <stop offset=".52" stopColor="#e6d9c0" />
          <stop offset=".79" stopColor="#b5a991" />
          <stop offset=".94" stopColor="#746f5d" />
          <stop offset="1" stopColor="#a49b82" />
        </linearGradient>
        <linearGradient id="desk-lamp-enamel-depth" x2="0" y2="1">
          <stop stopColor="#423728" stopOpacity=".42" />
          <stop offset=".25" stopColor="#423728" stopOpacity="0" />
          <stop offset=".65" stopColor="#fff0ca" stopOpacity="0" />
          <stop offset="1" stopColor="#64533b" stopOpacity=".36" />
        </linearGradient>
        <linearGradient id="desk-lamp-softbox" x1=".1" y1=".1" x2="1" y2=".75">
          <stop stopColor="#fffdf2" stopOpacity=".78" />
          <stop offset=".65" stopColor="#fffbed" stopOpacity=".28" />
          <stop offset="1" stopColor="#fffbed" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="desk-lamp-base-enamel" cx=".34" cy=".24" r=".72">
          <stop stopColor="#fbf1da" />
          <stop offset=".37" stopColor="#ddd0b7" />
          <stop offset=".72" stopColor="#afa38c" />
          <stop offset="1" stopColor="#777464" />
        </radialGradient>
        <linearGradient id="desk-lamp-copper" x2=".85" y2="1">
          <stop stopColor="#73422e" />
          <stop offset=".19" stopColor="#db986e" />
          <stop offset=".32" stopColor="#f6c097" />
          <stop offset=".48" stopColor="#ac6547" />
          <stop offset=".72" stopColor="#c4865f" />
          <stop offset="1" stopColor="#684134" />
        </linearGradient>
        <linearGradient id="desk-lamp-base" x2="0" y2="1">
          <stop stopColor="#77796c" />
          <stop offset=".19" stopColor="#54574e" />
          <stop offset=".63" stopColor="#343d37" />
          <stop offset="1" stopColor="#1b2521" />
        </linearGradient>
        <radialGradient id="desk-lamp-reflector" cx=".49" cy=".35" r=".6">
          <stop className="lamp-reflector-core" />
          <stop className="lamp-reflector-mid" offset=".56" />
          <stop className="lamp-reflector-edge" offset="1" />
        </radialGradient>
        <radialGradient id="desk-lamp-diffuser" cx=".48" cy=".4" r=".65">
          <stop className="lamp-diffuser-center" offset=".15" />
          <stop className="lamp-diffuser-mid" offset=".72" />
          <stop className="lamp-diffuser-edge" offset="1" />
        </radialGradient>
        <radialGradient id="desk-lamp-lens-bloom">
          <stop stopColor="#fffefa" stopOpacity=".95" />
          <stop offset=".66" stopColor="#fafcfe" stopOpacity=".49" />
          <stop offset="1" stopColor="#ecf3fb" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="desk-lamp-pool">
          <stop stopColor="#fffefa" stopOpacity=".96" />
          <stop offset=".31" stopColor="#fbfcfb" stopOpacity=".87" />
          <stop offset=".65" stopColor="#e5eef3" stopOpacity=".45" />
          <stop offset="1" stopColor="#e5eef3" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="desk-lamp-contact">
          <stop stopColor="#07160f" stopOpacity=".55" />
          <stop offset=".52" stopColor="#10241a" stopOpacity=".28" />
          <stop offset="1" stopColor="#10241a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="desk-lamp-beam" x2="0" y2="1">
          <stop stopColor="#fffefa" stopOpacity=".67" />
          <stop offset=".26" stopColor="#fafbfc" stopOpacity=".43" />
          <stop offset=".60" stopColor="#e1edf4" stopOpacity=".21" />
          <stop offset="1" stopColor="#e1edf4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="desk-lamp-cable-fade" gradientUnits="userSpaceOnUse" x1="504" x2="650">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="desk-lamp-cable-mask" maskUnits="userSpaceOnUse" x="470" y="512" width="185" height="64">
          <rect x="470" y="512" width="185" height="64" fill="url(#desk-lamp-cable-fade)" />
        </mask>
        <filter id="desk-lamp-penumbra" x="-.45" y="-.25" width="1.9" height="1.5">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="desk-lamp-enamel-grain" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="8" stitchTiles="stitch" />
          <feColorMatrix values="0.6 1 0.4 0 -0.5  0.6 1 0.4 0 -0.5  0.6 1 0.4 0 -0.5  0 0 0 0 1" />
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
        <filter id="desk-lamp-glint-softness">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <path id="desk-lamp-shell" d="M-30-33c-4 17-17 31-27 48-9 14-14 31-16 45 0 10 33 16 73 16s73-6 73-16c-2-14-7-31-16-45C47-2 34-16 30-33c-14-8-46-8-60 0Z" />
        <path id="desk-lamp-base-top" d="M370 530c0-13 38-24 84-24s85 11 85 24-39 23-85 23-84-10-84-23Z" />
        <path id="desk-lamp-cable" d="M479 527c59 2 43 28 120 27 24 0 36-4 56-12" />
        <path id="desk-lamp-spring" d="M0 0h13l4-5 5 10 5-10 5 10 5-10 5 10 5-10 5 10 5-10 5 10 5-10 5 10 5-10 5 10 5-10 5 10 5-10 5 10 5-5h18" />
        <g id="desk-lamp-hinge">
          <circle r="15" fill="url(#desk-lamp-base)" stroke="#2a352d" strokeWidth="1" />
          <circle r="11.5" fill="url(#desk-lamp-copper)" stroke="#694738" strokeWidth=".7" />
          <circle r="9" fill="none" stroke="#ffe1bf" strokeOpacity=".46" strokeWidth=".6" />
          <circle r="6" fill="none" stroke="#573728" strokeOpacity=".38" strokeWidth=".6" />
          <path d="m-3 2 6-4" stroke="#53362a" strokeWidth="2" strokeLinecap="round" />
          <path d="m-2.5 3 6-4" stroke="#edb68c" strokeOpacity=".8" strokeWidth=".7" strokeLinecap="round" />
        </g>
      </defs>

      {/* The beam shares the shade's pivot and fades into the hero background. */}
      <ellipse className="lamp-emission lamp-light-pool" cx="194" cy="547" rx="146" ry="39" fill="url(#desk-lamp-pool)" />
      <g transform="translate(353 221)">
        <g className="lamp-head-motion">
          <path className="lamp-emission" d="M-47 62Q-71 163-140 338Q0 385 140 338 71 163 47 62Z" fill="url(#desk-lamp-beam)" filter="url(#desk-lamp-penumbra)" />
        </g>
      </g>

      <HeroCatalogProducts />
      <path d="M319 556c0-14 66-27 151-27s154 13 154 27-69 28-154 28-151-13-151-28Z" fill="url(#desk-lamp-contact)" />
      <path d="M354 554c0-9 46-17 101-17 57 0 102 8 102 17s-45 19-102 19c-55 0-101-10-101-19Z" fill="url(#desk-lamp-contact)" />
      <g className="lamp-hardware">
        <g mask="url(#desk-lamp-cable-mask)" fill="none" strokeLinecap="round">
          <use href="#desk-lamp-cable" stroke="#232f2c" strokeWidth="5" />
          <use href="#desk-lamp-cable" stroke="#b8b29d" strokeOpacity=".4" strokeWidth="1" />
        </g>
        <path d="M370 530v13c0 13 37 24 84 24s85-11 85-24v-13Z" fill="url(#desk-lamp-base)" stroke="#29342e" strokeWidth="1.1" />
        <use href="#desk-lamp-base-top" fill="url(#desk-lamp-base-enamel)" stroke="#6e6858" strokeWidth="1.1" />
        <use href="#desk-lamp-base-top" filter="url(#desk-lamp-enamel-grain)" className="lamp-enamel-grain" />
        <path d="M383 537c16 7 43 11 71 11s57-4 72-11" fill="none" stroke="#fcf1d5" strokeOpacity=".66" strokeWidth="1.2" />
        <path d="M381 547c15 9 46 15 73 15 36 0 63-6 75-14" fill="none" stroke="#c2b59e" strokeOpacity=".27" strokeWidth=".8" />
        <path d="M431 526v-21a23 23 0 0 1 46 0v21c0 5-10 9-23 9s-23-4-23-9Z" fill="url(#desk-lamp-base)" />
        <path d="M435 525c2 4 12 6 20 6 5 0 11-1 15-3" fill="none" stroke="#c8c4ae" strokeOpacity=".49" strokeWidth="1.1" />
        <path d="M494 532v-7a4 4 0 0 1 8 0v7Z" fill="url(#desk-lamp-copper)" stroke="#614b3d" strokeWidth="1.5" />

        {/* Twin arms, with a tension spring running between each pair of joints. */}
        <path d="m454 503 65-178-166-104m87 271 58-157-154-98" fill="none" stroke="#33413a" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m454 503 65-178-166-104m87 271 58-157-154-98" fill="none" stroke="url(#desk-lamp-enamel)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m449 492 60-161-155-98" fill="none" stroke="#37423a" strokeWidth="3" strokeLinecap="round" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <use href="#desk-lamp-spring" transform="translate(462 474) rotate(-70)" stroke="#343d36" strokeWidth="4.5" />
          <use href="#desk-lamp-spring" transform="translate(462 474) rotate(-70)" stroke="url(#desk-lamp-copper)" strokeWidth="2.4" />
          <use href="#desk-lamp-spring" transform="translate(379 230) rotate(32)" stroke="#343d36" strokeWidth="4.5" />
          <use href="#desk-lamp-spring" transform="translate(379 230) rotate(32)" stroke="url(#desk-lamp-copper)" strokeWidth="2.4" />
        </g>
        <path d="m439 494 15 10m43-169 22-10" fill="none" stroke="#5d6558" strokeWidth="12" strokeLinecap="round" />
        <use href="#desk-lamp-hinge" x="454" y="503" />
        <use href="#desk-lamp-hinge" x="519" y="325" />
      </g>

      <g transform="translate(353 221)">
        <g className="lamp-head-motion">
          <path d="M9 1C28 6 37-4 36-19S26-39 15-37" fill="none" stroke="#465047" strokeWidth="10" strokeLinecap="round" />
          <path d="M9 1C28 6 37-4 36-19S26-39 15-37" fill="none" stroke="#c8ba9f" strokeWidth="4" strokeLinecap="round" />
          <g className="lamp-shade">
            <path d="M-21-45v-18c0-12 42-12 42 0v18Z" fill="url(#desk-lamp-base)" stroke="#34423a" strokeWidth="1.1" />
            <path d="M-18-61c4-5 23-5 31-2m-31 5c8-4 24-4 34-1" fill="none" stroke="#b5b3a1" strokeOpacity=".37" strokeWidth=".85" />
            <path d="M-26-48c0-7 52-7 52 0l4 20h-60Z" fill="url(#desk-lamp-copper)" stroke="#775443" strokeWidth="1" />
            <path d="M-23-46c12-4 34-4 46 0m-47 3c12-4 37-4 49 0m-50 3c14-3 37-3 51 0" fill="none" stroke="#f3c4a0" strokeOpacity=".52" strokeWidth=".65" />
            <use href="#desk-lamp-shell" fill="url(#desk-lamp-enamel)" stroke="#756a59" strokeWidth="1.1" />
            <use href="#desk-lamp-shell" fill="url(#desk-lamp-enamel-depth)" />
            <path d="M-25-25c-5 18-17 30-26 49-3 7-6 14-7 21 6-4 11-5 17-7 5-16 10-23 19-37 7-11 13-23 14-30Z" fill="url(#desk-lamp-softbox)" filter="url(#desk-lamp-glint-softness)" />
            <use href="#desk-lamp-shell" filter="url(#desk-lamp-enamel-grain)" className="lamp-enamel-grain" />
            <path d="M-21-29c-5 17-18 32-27 50-4 8-8 17-10 26" fill="none" stroke="#fffaeb" strokeOpacity=".66" strokeWidth="1.15" strokeLinecap="round" />
            <path d="M35-18C43 0 62 20 66 48" fill="none" stroke="#f4e4c7" strokeOpacity=".24" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          <path d="M-73 60c0-12 33-23 73-23s73 11 73 23-33 23-73 23-73-11-73-23Z" fill="url(#desk-lamp-copper)" stroke="#71523e" strokeWidth="1.1" />
          <path d="M-70 59c5-12 36-20 70-20s65 8 70 20m-137 6c9 9 36 15 67 15s58-6 67-15" fill="none" stroke="#ffe2bc" strokeOpacity=".57" strokeWidth=".9" />
          <path d="M-66 60c0-9 29-16 66-16s66 7 66 16-29 16-66 16-66-7-66-16Z" fill="url(#desk-lamp-reflector)" />
          {/* The opal lens covers the LED array and sits inside the metal bezel. */}
          <ellipse cx="0" cy="60" rx="55" ry="13" fill="#252b29" />
          <ellipse cx="0" cy="60" rx="51" ry="11.4" fill="url(#desk-lamp-diffuser)" />
          <path className="lamp-lens-edge" d="M-48 59c7-5 23-8 48-8s41 3 48 8" fill="none" strokeWidth=".8" strokeLinecap="round" />
          <ellipse className="lamp-emission" cx="0" cy="63" rx="69" ry="26" fill="url(#desk-lamp-lens-bloom)" />
        </g>
        <use href="#desk-lamp-hinge" />
      </g>
    </svg>
  );
}
