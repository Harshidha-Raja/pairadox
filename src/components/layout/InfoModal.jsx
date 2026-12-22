import { useState } from 'react'
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Modal } from '../ui/Modal'

export function InfoModal() {
  const { infoModal, setInfoModal, showToast } = useApp()
  const [contactMsg, setContactMsg] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [sent, setSent] = useState(false)

  const titles = {
    about: 'About RoomSync',
    help: 'Help & Getting Started',
    privacy: 'Privacy & Student Safety',
    contact: 'Contact the Team',
  }

  const handleClose = () => {
    setSent(false)
    setInfoModal(null)
  }

  const handleContact = (e) => {
    e.preventDefault()
    if (!contactEmail.trim() || !contactMsg.trim()) return
    setSent(true)
    showToast('Demo message logged! No external email was sent.', 'success')
  }

  return (
    <Modal isOpen={Boolean(infoModal)} onClose={handleClose} title={titles[infoModal] || 'Info'} maxWidth="max-w-lg">
      {infoModal === 'about' && (
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            <strong className="text-slate-900 dark:text-white">RoomSync</strong> brings together
            two opposite personalities — warm Fire energy and calm Water balance — to help college
            students find compatible roommates around Kattankulathur, Potheri, Guduvanchery, and Urapakkam.
          </p>
          <p>
            This build is a complete frontend hackathon demonstration powered by React, Vite, Tailwind CSS,
            Framer Motion, Three.js, and Lucide icons. All student accounts, room listings, and chat replies
            are fictional and stored safely in your browser&apos;s `localStorage`.
          </p>
        </div>
      )}

      {infoModal === 'help' && (
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p><strong className="text-slate-900 dark:text-white">1. Try Smart Search:</strong> Type natural queries like <em>&ldquo;Find a quiet roommate near SRM under ₹7000&rdquo;</em> in Explore or Find Rooms.</p>
          <p><strong className="text-slate-900 dark:text-white">2. See Same-Score Ties:</strong> Compare <strong>Rohan Verma (80%)</strong> and <strong>Devansh Iyer (80%)</strong> in the Compare page to see how identical scores hide different conflicts.</p>
          <p><strong className="text-slate-900 dark:text-white">3. Test Mutual Messaging:</strong> Switch demo accounts from the top-right avatar menu to accept pending requests and test the chat gate.</p>
          <p><strong className="text-slate-900 dark:text-white">4. Reset Anytime:</strong> Use <strong>Reset Demo</strong> in the account menu or Settings to restore seed data.</p>
        </div>
      )}

      {infoModal === 'privacy' && (
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-ocean/10 text-ocean dark:text-cyan">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-xs font-medium leading-relaxed">
              RoomSync never publicly displays phone numbers, private email addresses, or exact residential home addresses.
            </p>
          </div>
          <p><strong className="text-slate-900 dark:text-white">Under-18 Safety:</strong> Students under 18 are placed in guardian- or institution-managed accommodation flows and blocked from direct messaging with unknown adults.</p>
          <p><strong className="text-slate-900 dark:text-white">Honest Verification:</strong> Demo profiles never display fake verified badges; college email verification remains marked pending until confirmed by a live backend.</p>
          <p><strong className="text-slate-900 dark:text-white">Score Disclaimer:</strong> Compatibility percentages reflect questionnaire agreement on 5 core categories and cannot guarantee successful shared living.</p>
        </div>
      )}

      {infoModal === 'contact' && (
        sent ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-aqua mx-auto" />
            <p className="font-display font-bold text-slate-900 dark:text-white">Thanks for reaching out!</p>
            <p className="text-sm text-slate-500">Your feedback was captured locally in demo mode.</p>
          </div>
        ) : (
          <form onSubmit={handleContact} className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Mail className="w-4 h-4" />
              <span>Demo contact form — no external messages are transmitted.</span>
            </div>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Your student email"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
            <textarea
              required
              rows={3}
              value={contactMsg}
              onChange={(e) => setContactMsg(e.target.value)}
              placeholder="Question, campus partnership idea, or bug report..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm resize-none"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl font-bold text-sm btn-water cursor-pointer">
              Send Feedback (Demo)
            </button>
          </form>
        )
      )}
    </Modal>
  )
}
