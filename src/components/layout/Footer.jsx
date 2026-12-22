import { ArrowUp } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { RoomSyncLogo } from '../ui/RoomSyncLogo'
import { Apartment2D } from '../visuals/Apartment2D'

export function Footer() {
  const { setInfoModal, navigate } = useApp()

  return (
    <footer className="relative mt-20 pb-20 lg:pb-0 overflow-hidden bg-slate-900 dark:bg-[#070C18] text-slate-200">
      {/* Subtle orange glowing highlights */}
      <div className="pointer-events-none absolute -top-10 left-10 w-72 h-72 rounded-full bg-fire/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-10 w-80 h-80 rounded-full bg-cyan/15 blur-3xl" />

      {/* Flowing water wave transition top */}
      <div className="relative w-full overflow-hidden leading-none -mt-px bg-softwhite dark:bg-navy">
        <div className="flex w-[200%] animate-wave-shift">
          {[0, 1].map((idx) => (
            <svg
              key={idx}
              viewBox="0 0 1440 90"
              className="w-1/2 h-14 sm:h-20 shrink-0"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0,45 C240,95 480,0 720,45 C960,90 1200,10 1440,45 L1440,90 L0,90 Z"
                fill="rgba(34,211,238,0.22)"
              />
              <path
                d="M0,58 C320,18 520,88 860,44 C1120,12 1280,68 1440,52 L1440,90 L0,90 Z"
                className="fill-slate-900 dark:fill-[#070C18]"
              />
            </svg>
          ))}
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="cursor-pointer inline-flex items-center"
          >
            <RoomSyncLogo size={36} showWordmark={false} />
            <span className="ml-2.5 font-display text-xl font-extrabold text-white tracking-tight">
              Room<span className="text-fire">S</span><span className="text-cyan">ync</span>
            </span>
          </button>

          <p className="text-slate-400 max-w-md text-sm leading-relaxed">
            Helping students balance energy and peace — discover compatible roommates,
            compare lifestyles honestly, find safe flats &amp; PGs, and live together smoothly.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold">
            {[
              { id: 'about', label: 'About' },
              { id: 'help', label: 'Help' },
              { id: 'privacy', label: 'Privacy' },
              { id: 'contact', label: 'Contact' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setInfoModal(item.id)}
                className="text-slate-300 hover:text-cyan transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 text-gold hover:text-fire transition-colors cursor-pointer"
            >
              Back to top
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-500">
            RoomSync Hackathon Demo · All profiles, listings, and AI-style insights run on local fictional data.
            Compatibility scores measure questionnaire agreement only.
          </p>
        </div>

        {/* Both mascots sitting together inside the miniature apartment */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm">
            <Apartment2D showMascots compact scrollClose={1} />
            <p className="text-center text-xs font-medium text-slate-400 mt-1">
              Ember &amp; Ripple — different vibes, one balanced home.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
