import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import jewelleryHero from '../assets/images/kkr_jewellery_hero_1797992982631.jpg';
import maroonDamask from '../assets/images/maroon_damask_bg_1797992983483.jpg';
import { DEMO_WHATSAPP_NUMBER } from '../utils/pos';

const REMEMBER_USER_KEY = 'kkr_remembered_username_v1';

interface LoginPageProps {
  businessName: string;
  needsSetup: boolean;
  isCheckingStatus: boolean;
  onAuthenticated: (token: string, username: string) => void;
}

function loadRememberedUsername(): string {
  try {
    return window.localStorage.getItem(REMEMBER_USER_KEY) || '';
  } catch {
    return '';
  }
}

export const LoginPage: React.FC<LoginPageProps> = ({
  needsSetup,
  isCheckingStatus,
  onAuthenticated,
}) => {
  const [username, setUsername] = useState<string>(() => {
    if (needsSetup) return 'raman';
    return loadRememberedUsername();
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState<boolean>(() => Boolean(loadRememberedUsername()));
  const [showPassword, setShowPassword] = useState(false);
  const [infoNotice, setInfoNotice] = useState<'forgot' | 'contact' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCheckingStatus) return;
    if (needsSetup) {
      setUsername((prev) => prev || 'raman');
      passwordRef.current?.focus();
    } else if (loadRememberedUsername()) {
      passwordRef.current?.focus();
    } else {
      usernameRef.current?.focus();
    }
  }, [needsSetup, isCheckingStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedUser = username.trim();
    if (!trimmedUser) {
      setError('Please enter your username.');
      usernameRef.current?.focus();
      return;
    }

    if (password.length < 3) {
      setError(
        needsSetup
          ? 'Please choose a password with at least 3 characters.'
          : 'Please enter your password.'
      );
      passwordRef.current?.focus();
      return;
    }

    if (needsSetup && password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter to confirm.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setInfoNotice(null);

    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          password,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        token?: string;
        username?: string;
        error?: string;
      };

      if (!response.ok || !data.success || !data.token || !data.username) {
        setError(data.error || 'Unable to sign in. Please check your credentials.');
        return;
      }

      // Only remember the username (never store passwords in browser storage)
      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBER_USER_KEY, trimmedUser);
        } else {
          window.localStorage.removeItem(REMEMBER_USER_KEY);
        }
      } catch {
        // Ignore storage quota errors
      }

      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token, data.username);
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="no-print relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#7f1d1d] lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Left Showroom Showcase Panel (~58% desktop) */}
      <section
        aria-label="K.K.R Sri Raman Covering showcase"
        className="relative flex min-h-[540px] w-full flex-col justify-between overflow-hidden bg-[#f7e7c8] lg:h-full lg:min-h-0 lg:w-[58%]"
      >
        {/* Full-Bleed Crisp Jewellery Studio Photo — Clear & Vivid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[66%] sm:h-[68%] lg:h-[70%]"
        >
          <img
            src={jewelleryHero}
            alt="Ornate South Indian gold temple necklace and pearl jhumka earrings on deep maroon velvet"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-[center_82%] contrast-[1.04] saturate-[1.08]"
          />
          {/* Gentle top edge blend ONLY — leaves necklace, bust, jhumkas & blossoms crystal clear */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-20 sm:h-24"
            style={{
              background:
                'linear-gradient(180deg, #f7e7c8 0%, rgba(247,231,200,0.7) 40%, rgba(247,231,200,0) 100%)',
            }}
          />
        </div>

        {/* Soft Top Luminous Showroom Backdrop for the K.K.R. Logo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[42%]"
          style={{
            background:
              'radial-gradient(ellipse 80% 90% at 50% 35%, #fff9eb 0%, #f8e9cb 65%, #f7e7c8 100%)',
          }}
        />

        {/* Top-Left Royal Maroon & Gold Ribbon Corner */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 200"
          className="pointer-events-none absolute left-0 top-0 z-10 h-24 w-36 sm:h-32 sm:w-52 lg:h-36 lg:w-56"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="cornerGoldEdge" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff3a8" />
              <stop offset="50%" stopColor="#d99f2c" />
              <stop offset="100%" stopColor="#9d640b" />
            </linearGradient>
            <linearGradient id="cornerMaroonFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
          </defs>
          <path
            d="M0,0 L280,0 C190,60 95,120 0,176 Z"
            fill="url(#cornerMaroonFill)"
          />
          <path
            d="M0,176 C95,120 190,60 280,0"
            fill="none"
            stroke="url(#cornerGoldEdge)"
            strokeWidth="7"
          />
          <path
            d="M0,165 C90,111 180,53 262,0"
            fill="none"
            stroke="#f7dc7d"
            strokeWidth="1.5"
            opacity="0.7"
          />
          {/* Delicate Golden Botanical Leaf Sprig */}
          <g
            fill="none"
            stroke="#ecc15a"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.92"
          >
            <path d="M10,112 C42,84 82,48 118,16" />
            <path d="M36,88 C28,68 38,52 54,48 C50,68 44,80 36,88 Z" fill="#e6b84e" fillOpacity="0.3" />
            <path d="M58,69 C49,49 60,34 76,30 C72,50 66,61 58,69 Z" fill="#e6b84e" fillOpacity="0.3" />
            <path d="M46,80 C66,84 82,78 90,66 C70,66 56,72 46,80 Z" fill="#e6b84e" fillOpacity="0.3" />
            <path d="M68,58 C86,62 100,56 108,45 C89,45 77,50 68,58 Z" fill="#e6b84e" fillOpacity="0.3" />
            <path d="M22,102 C14,88 18,74 30,68 C30,84 26,95 22,102 Z" fill="#e6b84e" fillOpacity="0.25" />
          </g>
        </svg>

        {/* Subtle Top-Right Soft White Blossoms Accent (matching reference corner feel) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 90"
          className="pointer-events-none absolute right-0 top-0 z-10 h-16 w-24 opacity-50 sm:h-20 sm:w-28 lg:right-10"
        >
          <circle cx="88" cy="24" r="10" fill="#fffdf6" />
          <circle cx="88" cy="24" r="3" fill="#e5ba56" />
          <circle cx="106" cy="40" r="9" fill="#fffdf6" />
          <circle cx="106" cy="40" r="2.6" fill="#e5ba56" />
          <circle cx="68" cy="14" r="7" fill="#fffdf6" />
          <circle cx="68" cy="14" r="2" fill="#e5ba56" />
        </svg>

        {/* Brand Lockup — Compact Upper Zone Matching Exact K.K.R. Reference */}
        <div className="relative z-20 flex flex-col items-center px-5 pt-4 text-center sm:px-8 sm:pt-5 lg:pr-16 lg:pt-4">
          {/* Exact Reference SVG Logo: Ornate Crown + Needle Lines + Crescent Swoosh + 3D Gold K.K.R. + Pearl Dots + Sparkle + Diamond */}
          <h1 className="sr-only">C K.K.R ஸ்ரீ ராமன் கவரிங்</h1>
          <svg
            aria-hidden="true"
            viewBox="0 0 760 220"
            className="h-auto w-full max-w-[430px] sm:max-w-[500px] lg:max-w-[510px] drop-shadow-[0_3px_5px_rgba(74,22,4,0.28)]"
          >
            <defs>
              <linearGradient id="kkrGoldFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fff7be" />
                <stop offset="22%" stopColor="#f8d264" />
                <stop offset="48%" stopColor="#cf8e16" />
                <stop offset="68%" stopColor="#f7d872" />
                <stop offset="88%" stopColor="#b0700a" />
                <stop offset="100%" stopColor="#7d4804" />
              </linearGradient>
              <linearGradient id="kkrCrownGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fff6b8" />
                <stop offset="32%" stopColor="#f3ca55" />
                <stop offset="68%" stopColor="#bf8111" />
                <stop offset="100%" stopColor="#7e4a04" />
              </linearGradient>
              <linearGradient id="kkrSwooshGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff7c4" />
                <stop offset="25%" stopColor="#f2c44d" />
                <stop offset="55%" stopColor="#b8760d" />
                <stop offset="82%" stopColor="#f0c857" />
                <stop offset="100%" stopColor="#8b5405" />
              </linearGradient>
              <radialGradient id="kkrDotSphere" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fff9cc" />
                <stop offset="38%" stopColor="#f5c953" />
                <stop offset="78%" stopColor="#b5740c" />
                <stop offset="100%" stopColor="#6c3c03" />
              </radialGradient>
              <linearGradient id="kkrDiamondGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="30%" stopColor="#fff3b5" />
                <stop offset="65%" stopColor="#e5ad36" />
                <stop offset="100%" stopColor="#945b06" />
              </linearGradient>
              <filter id="kkrBevelShadow" x="-8%" y="-12%" width="116%" height="128%">
                <feDropShadow dx="1.5" dy="3" stdDeviation="1.8" floodColor="#552204" floodOpacity="0.45" />
              </filter>
            </defs>

            {/* Tapered Gold Needle Lines flanking the crown */}
            <polygon points="150,48 272,44.5 272,51.5" fill="url(#kkrSwooshGrad)" opacity="0.92" />
            <polygon points="602,48 480,44.5 480,51.5" fill="url(#kkrSwooshGrad)" opacity="0.92" />

            {/* Ornate Royal 5-Point Fleur Crown */}
            <g filter="url(#kkrBevelShadow)">
              <path
                d="M313,68
                   C308,54 300,38 288,30
                   C298,32 308,42 320,52
                   C324,38 327,26 328,16
                   C334,26 340,40 347,50
                   C358,34 368,20 376,7
                   C384,20 394,34 405,50
                   C412,40 418,26 424,16
                   C425,26 428,38 432,52
                   C444,42 454,32 464,30
                   C452,38 444,54 439,68
                   Z"
                fill="url(#kkrCrownGrad)"
                stroke="#6b3b03"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Crown Inner Ridges */}
              <path d="M376,12 C370,29 368,45 376,65 C384,45 382,29 376,12 Z" fill="#fff4b5" opacity="0.55" />
              <path d="M328,22 C330,36 334,48 340,62" fill="none" stroke="#fff3b5" strokeWidth="1.6" opacity="0.6" />
              <path d="M424,22 C422,36 418,48 412,62" fill="none" stroke="#fff3b5" strokeWidth="1.6" opacity="0.6" />
              {/* Pearl Finials */}
              <circle cx="288" cy="27" r="5" fill="url(#kkrDotSphere)" stroke="#6b3b03" strokeWidth="1.6" />
              <circle cx="328" cy="14" r="5.5" fill="url(#kkrDotSphere)" stroke="#6b3b03" strokeWidth="1.6" />
              <circle cx="376" cy="7" r="6" fill="url(#kkrDotSphere)" stroke="#6b3b03" strokeWidth="1.6" />
              <circle cx="424" cy="14" r="5.5" fill="url(#kkrDotSphere)" stroke="#6b3b03" strokeWidth="1.6" />
              <circle cx="464" cy="27" r="5" fill="url(#kkrDotSphere)" stroke="#6b3b03" strokeWidth="1.6" />
              {/* Double Curved Crown Base Band */}
              <path
                d="M311,68 Q376,61 441,68 L439,77 Q376,70 313,77 Z"
                fill="url(#kkrCrownGrad)"
                stroke="#6b3b03"
                strokeWidth="2.1"
              />
              <path
                d="M313,79 Q376,72 439,79"
                fill="none"
                stroke="#6b3b03"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>

            {/* Sweeping Golden Crescent Swoosh wrapping left & under K.K.R. */}
            <g filter="url(#kkrBevelShadow)">
              <path
                d="M150,76
                   C54,84 18,125 36,162
                   C58,200 176,204 548,202
                   C322,208 118,206 72,175
                   C34,149 48,104 150,76 Z"
                fill="url(#kkrSwooshGrad)"
                stroke="#6f3f04"
                strokeWidth="1.4"
              />
              {/* Bright outer left edge glint */}
              <path
                d="M142,79 C62,88 30,124 44,158 C56,184 128,198 305,201"
                fill="none"
                stroke="#fff8ce"
                strokeWidth="1.8"
                opacity="0.8"
              />
            </g>

            {/* White 4-Point Sparkle Glint on upper-left Crescent Tip */}
            <g transform="translate(88, 92)">
              <path d="M0,-14 L2.6,-2.6 L14,0 L2.6,2.6 L0,14 L-2.6,2.6 L-14,0 L-2.6,-2.6 Z" fill="#ffffff" />
              <circle cx="0" cy="0" r="3.2" fill="#fff9d6" />
            </g>

            {/* Sculpted 3D Metallic Gold K · K · R. */}
            <g filter="url(#kkrBevelShadow)">
              <text
                x="140"
                y="175"
                fontFamily="'Playfair Display', Georgia, serif"
                fontWeight="700"
                fontSize="118"
                fill="url(#kkrGoldFill)"
                stroke="#6d3d04"
                strokeWidth="3.2"
                paintOrder="stroke fill"
              >
                K
              </text>
              {/* Glossy Gold Sphere Dot 1 */}
              <circle cx="246" cy="166" r="12" fill="url(#kkrDotSphere)" stroke="#683a03" strokeWidth="2.2" />

              <text
                x="278"
                y="175"
                fontFamily="'Playfair Display', Georgia, serif"
                fontWeight="700"
                fontSize="118"
                fill="url(#kkrGoldFill)"
                stroke="#6d3d04"
                strokeWidth="3.2"
                paintOrder="stroke fill"
              >
                K
              </text>
              {/* Glossy Gold Sphere Dot 2 */}
              <circle cx="384" cy="166" r="12" fill="url(#kkrDotSphere)" stroke="#683a03" strokeWidth="2.2" />

              <text
                x="416"
                y="175"
                fontFamily="'Playfair Display', Georgia, serif"
                fontWeight="700"
                fontSize="118"
                fill="url(#kkrGoldFill)"
                stroke="#6d3d04"
                strokeWidth="3.2"
                paintOrder="stroke fill"
              >
                R
              </text>
              {/* Flowing Gold Tail extending cleanly from R */}
              <path
                d="M494,167 Q532,190 594,179 Q548,198 489,174 Z"
                fill="url(#kkrSwooshGrad)"
                stroke="#6d3d04"
                strokeWidth="1.2"
              />
            </g>

            {/* Brilliant Faceted Diamond at bottom right */}
            <g transform="translate(596, 118)" filter="url(#kkrBevelShadow)">
              <polygon
                points="18,4 64,4 80,22 41,62 2,22"
                fill="url(#kkrDiamondGrad)"
                stroke="#6a3b04"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              {/* Facet lines */}
              <polyline points="2,22 80,22" fill="none" stroke="#6a3b04" strokeWidth="2" />
              <polyline points="18,4 28,22 41,62 54,22 64,4" fill="none" stroke="#6a3b04" strokeWidth="1.8" />
              <polyline points="28,22 41,4 54,22" fill="none" stroke="#ffffff" strokeWidth="1.8" opacity="0.9" />
              <polygon points="28,22 41,4 54,22" fill="#ffffff" fillOpacity="0.45" />
              <polygon points="18,4 28,22 2,22" fill="#fff3b5" fillOpacity="0.55" />
              <polygon points="64,4 80,22 54,22" fill="#fff7cc" fillOpacity="0.55" />
            </g>
          </svg>

          {/* Tamil Store Title */}
          <p className="font-tamil-serif -mt-1 text-[clamp(1.45rem,2.9vw,2.35rem)] font-extrabold leading-tight text-[#5e070f] drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
            ஸ்ரீ ராமன் கவரிங்
          </p>

          {/* Ornamental Maroon Banner */}
          <div className="relative mt-2 flex items-center justify-center">
            <div className="rounded-full border-2 border-[#e0aa3a] bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-5 py-1 shadow-[0_6px_14px_rgba(153,27,27,0.35)] sm:px-8 sm:py-1.5">
              <p className="font-tamil-serif text-xs font-semibold tracking-wide text-[#fff7e2] sm:text-sm lg:text-base whitespace-nowrap">
                மொத்தம் மற்றும் சில்லரை விற்பனை
              </p>
            </div>
          </div>

          {/* Tagline + Ornamental Diamond Divider */}
          <p className="font-luxury mt-2 text-xs font-semibold italic tracking-wide text-[#5d2608] sm:text-base drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]">
            Tradition <span aria-hidden="true" className="mx-1.5 text-[#b57913]">•</span> Trust{' '}
            <span aria-hidden="true" className="mx-1.5 text-[#b57913]">•</span> Timeless Beauty
          </p>

          <div aria-hidden="true" className="mt-1 flex w-48 items-center justify-center gap-2 sm:w-64">
            <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-[#c88d1f] to-[#a36809]" />
            <span className="h-2 w-2 rotate-45 border border-[#7c4505] bg-[#efc152]" />
            <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-[#c88d1f] to-[#a36809]" />
          </div>
        </div>

        {/* Dedicated Unobstructed Space for the Necklace Bust & Jhumka Earrings */}
        <div aria-hidden="true" className="h-64 sm:h-72 lg:min-h-0 lg:flex-1" />
      </section>

      {/* Sweeping Double-Bevel Gold S-Wave Divider (Desktop Seam) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 900"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-y-0 left-[58%] z-20 hidden h-full w-24 -translate-x-1/2 lg:block"
      >
        <defs>
          <linearGradient id="waveGold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9f650b" />
            <stop offset="32%" stopColor="#f5d36c" />
            <stop offset="55%" stopColor="#fff7ca" />
            <stop offset="78%" stopColor="#d19622" />
            <stop offset="100%" stopColor="#6f3f04" />
          </linearGradient>
          <linearGradient id="waveMaroonBg" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
        </defs>
        <path
          d="M120,0 L78,0 C20,165 4,340 34,515 C64,690 48,805 6,900 L120,900 Z"
          fill="url(#waveMaroonBg)"
        />
        <path
          d="M78,0 C20,165 4,340 34,515 C64,690 48,805 6,900"
          fill="none"
          stroke="url(#waveGold)"
          strokeWidth="12"
        />
        <path
          d="M84,0 C26,165 10,340 40,515 C70,690 54,805 14,900"
          fill="none"
          stroke="#48060c"
          strokeWidth="2"
          opacity="0.55"
        />
      </svg>

      {/* Right Royal Red Damask Login Panel (~42% desktop) */}
      <section
        aria-label="Counter sign in"
        className="relative flex w-full flex-1 flex-col items-center justify-center overflow-hidden bg-[#7f1d1d] px-5 py-12 sm:px-10 lg:min-h-screen lg:w-[42%] lg:pl-12 lg:pr-10"
      >
        {/* Damask Background Texture */}
        <img
          src={maroonDamask}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 mix-blend-multiply"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#b91c1c]/65 via-[#991b1b]/55 to-[#7f1d1d]/75"
        />

        {/* Top-Right Decorative Gold Diamond Emblem */}
        <svg
          aria-hidden="true"
          viewBox="0 0 64 56"
          className="pointer-events-none absolute right-5 top-5 z-10 h-11 w-12 opacity-90 sm:right-7 sm:top-6 sm:h-12 sm:w-14"
        >
          <polygon
            points="14,6 50,6 60,21 32,50 4,21"
            fill="none"
            stroke="#e0aa3c"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polyline points="4,21 60,21" fill="none" stroke="#e0aa3c" strokeWidth="1.6" />
          <polyline points="14,6 23,21 32,50 41,21 50,6" fill="none" stroke="#e0aa3c" strokeWidth="1.4" />
          <polyline points="23,21 32,6 41,21" fill="none" stroke="#f5d579" strokeWidth="1.4" />
        </svg>

        {/* Ivory & Double-Gold Login Card */}
        <div className="relative z-10 mt-6 w-full max-w-[430px] rounded-[24px] border-2 border-[#e3b046] bg-[#fffaf0] p-1.5 shadow-[0_24px_60px_rgba(16,0,2,0.6)]">
          {/* Inner hairline gold rim */}
          <div className="relative rounded-[18px] border border-[#d69f38]/55 bg-[#fffbf2] px-6 pb-7 pt-12 sm:px-8 sm:pb-8 sm:pt-14">
            {/* Overlapping Maroon & Gold Ribbon "Login" Header */}
            <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">
              <div className="flex items-center gap-3 rounded-full border-2 border-[#f0c65f] bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-8 py-2.5 shadow-[0_10px_24px_rgba(127,29,29,0.45)] sm:px-10">
                <Lock className="h-6 w-6 shrink-0 text-[#f5cc63]" />
                <span className="font-luxury text-2xl font-bold tracking-wide text-white sm:text-[28px]">
                  {needsSetup ? 'Setup' : 'Login'}
                </span>
              </div>
            </div>

            {/* Welcome Heading */}
            <div className="text-center">
              <h2 className="font-luxury text-3xl font-bold tracking-tight text-[#5e070f] sm:text-[34px]">
                {needsSetup ? 'Counter Setup' : 'Welcome Back!'}
              </h2>
              <p className="font-luxury mt-1 text-sm italic text-[#6d262b] sm:text-base">
                {needsSetup
                  ? 'Create your login to open billing'
                  : 'Sign in to your account'}
              </p>

              {/* Thin Gold Ornament Divider */}
              <div aria-hidden="true" className="mx-auto mt-3.5 flex items-center justify-center gap-2">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#d69e32]" />
                <span className="h-2 w-2 rotate-45 border border-[#96610c] bg-[#eebf53]" />
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#d69e32]" />
              </div>
            </div>

            {isCheckingStatus ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#6d262b]">
                <Loader2 className="h-7 w-7 animate-spin text-[#7b0a16]" />
                <p className="mt-3 text-sm font-medium">Checking counter access...</p>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-3.5">
                {needsSetup && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#d69f38]/55 bg-[#fbf1db] p-3 text-xs leading-relaxed text-[#5c161b]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7a0a16]" />
                    <p>
                      First-time setup: create your username and password below to unlock the
                      billing counter.
                    </p>
                  </div>
                )}

                {/* Username Field */}
                <div>
                  <label htmlFor="login-username" className="sr-only">
                    Username
                  </label>
                  <div className="flex h-12 items-center overflow-hidden rounded-xl border border-[#bda493] bg-[#fdfaf3] transition-colors focus-within:border-[#6e0813] focus-within:ring-2 focus-within:ring-[#6e0813]/20">
                    <span className="flex h-full items-center border-r border-[#dfd2c6] px-3.5 text-[#690712]">
                      <User className="h-5 w-5" />
                    </span>
                    <input
                      ref={usernameRef}
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Username"
                      className="h-full w-full bg-transparent px-3.5 text-sm font-medium text-[#2f0d10] placeholder:text-[#7c6662] focus:outline-none sm:text-[15px]"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <label htmlFor="login-password" className="sr-only">
                    Password
                  </label>
                  <div className="flex h-12 items-center overflow-hidden rounded-xl border border-[#bda493] bg-[#fdfaf3] transition-colors focus-within:border-[#6e0813] focus-within:ring-2 focus-within:ring-[#6e0813]/20">
                    <span className="flex h-full items-center border-r border-[#dfd2c6] px-3.5 text-[#690712]">
                      <Lock className="h-5 w-5" />
                    </span>
                    <input
                      ref={passwordRef}
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={needsSetup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder={needsSetup ? 'Create Password' : 'Password'}
                      className="h-full w-full bg-transparent px-3.5 text-sm font-medium text-[#2f0d10] placeholder:text-[#7c6662] focus:outline-none sm:text-[15px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="flex h-full items-center px-3.5 text-[#5b4340] transition-colors hover:text-[#690712]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Confirm Password (First-Run Setup only) */}
                {needsSetup && (
                  <div>
                    <label htmlFor="login-confirm-password" className="sr-only">
                      Confirm Password
                    </label>
                    <div className="flex h-12 items-center overflow-hidden rounded-xl border border-[#bda493] bg-[#fdfaf3] transition-colors focus-within:border-[#6e0813] focus-within:ring-2 focus-within:ring-[#6e0813]/20">
                      <span className="flex h-full items-center border-r border-[#dfd2c6] px-3.5 text-[#690712]">
                        <Lock className="h-5 w-5" />
                      </span>
                      <input
                        id="login-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="Confirm Password"
                        className="h-full w-full bg-transparent px-3.5 text-sm font-medium text-[#2f0d10] placeholder:text-[#7c6662] focus:outline-none sm:text-[15px]"
                      />
                    </div>
                  </div>
                )}

                {/* Remember Me & Forgot Password */}
                {!needsSetup && (
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-xs sm:text-[13px]">
                    <label className="inline-flex cursor-pointer select-none items-center gap-2 font-medium text-[#3b1518]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#a48779] accent-[#690712] focus-visible:outline-2 focus-visible:outline-[#690712]"
                      />
                      <span>Remember Me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setInfoNotice((prev) => (prev === 'forgot' ? null : 'forgot'))
                      }
                      className="font-semibold text-[#6e0a15] underline underline-offset-2 transition-colors hover:text-[#440309]"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900"
                  >
                    {error}
                  </div>
                )}

                {infoNotice === 'forgot' && (
                  <div className="rounded-xl border border-[#d69f38]/55 bg-[#fbf1db] px-3.5 py-2.5 text-xs leading-relaxed text-[#5c161b]">
                    To reset your password, contact the store admin or update{' '}
                    <span className="font-mono font-semibold">ADMIN_PASSWORD</span> in{' '}
                    <strong>Settings → Secrets</strong>.
                  </div>
                )}

                {/* Primary Red Login Button with Black Text */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-6 text-base font-bold tracking-wide text-black shadow-[0_8px_18px_rgba(220,38,38,0.35)] transition-all hover:from-[#ff6b6b] hover:to-[#ef4444] disabled:cursor-wait disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin text-black" />
                      <span>{needsSetup ? 'Saving Login...' : 'Signing In...'}</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-5 w-5 text-black" />
                      <span>{needsSetup ? 'Create Login' : 'Login'}</span>
                    </>
                  )}
                </button>

                {/* Thin Gold Divider + Contact Admin Footer */}
                <div className="pt-2">
                  <div aria-hidden="true" className="mx-auto mb-3 h-px w-full bg-gradient-to-r from-transparent via-[#d8ab4a]/70 to-transparent" />
                  <p className="text-center text-xs text-[#4b2326] sm:text-[13px]">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() =>
                        setInfoNotice((prev) => (prev === 'contact' ? null : 'contact'))
                      }
                      className="font-bold text-[#6e0a15] underline underline-offset-2 transition-colors hover:text-[#440309]"
                    >
                      Contact Admin
                    </button>
                  </p>

                  {infoNotice === 'contact' && (
                    <div className="mt-2.5 rounded-xl border border-[#d69f38]/55 bg-[#fbf1db] px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#5c161b]">
                      Store Admin:{' '}
                      <a
                        href={`https://wa.me/91${DEMO_WHATSAPP_NUMBER}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-bold text-[#6e0a15] underline underline-offset-2"
                      >
                        +91 {DEMO_WHATSAPP_NUMBER}
                      </a>
                    </div>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
