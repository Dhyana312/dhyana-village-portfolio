import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import type { ProfileSettingsRecord } from '../types/portfolio';
import { getApiUrl } from '../services/portfolioApi';
import { soundEngine } from '../utils/soundEffects';
import {
  getAnonymousSessionId,
  getDeviceCategory,
  getSanitizedReferrer,
} from '../utils/analytics';

export function ConnectSection({ profile }: { profile: ProfileSettingsRecord }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const loadedAtRef = useRef<number>(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);

  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedMessage.length < 5) {
      setError('Please write a message (at least 5 characters).');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch(getApiUrl('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          subject: trimmedSubject,
          message: trimmedMessage,
          website: websiteHoneypot,
          loadedAt: loadedAtRef.current,
          sessionId: getAnonymousSessionId(),
          deviceType: getDeviceCategory(),
          referrer: getSanitizedReferrer(),
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;

      if (!response.ok || !result?.ok) {
        setError(
          result?.error ||
            'Could not send your message right now. Please check your connection and try again.'
        );
        return;
      }

      soundEngine.playPopupChime();
      setSent(true);
    } catch {
      setError(
        'Network error while sending your message. Your draft is still here — please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-[0.92fr_1.18fr]">
      <div className="space-y-3">
        <div className="border-3 border-[#493323] bg-[#FFFDF7] p-3.5 shadow-[3px_3px_0_#493323]">
          <p className="text-xs leading-relaxed text-[#493323] sm:text-sm">
            {profile.closingNote}
          </p>
        </div>

        <a
          href={`mailto:${profile.email}`}
          className="flex items-center justify-between gap-2 border-3 border-[#493323] bg-[#F4C542] p-3 text-[#493323] shadow-[3px_3px_0_#493323] transition-transform hover:-translate-y-0.5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Mail className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <p className="font-pixel-label text-[7px]">EMAIL</p>
              <p className="truncate text-xs font-bold sm:text-sm">{profile.email}</p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0" />
        </a>

        <div className="border-2 border-[#493323] bg-[#FFFDF7] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#55B9D5]" />
              <span className="font-pixel-label text-[7px] text-[#493323]">LINKEDIN</span>
            </div>
            {profile.linkedinUrl ? (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="pixel-btn bg-[#55B9D5] px-2.5 py-1 text-[11px] font-bold text-[#493323]"
              >
                Open Profile
              </a>
            ) : (
              <span className="text-[11px] font-semibold text-[#8B542F]">
                Configurable in Supabase
              </span>
            )}
          </div>
        </div>

        <div className="border-2 border-[#493323] bg-[#FFFDF7] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#9463C7]" />
              <span className="font-pixel-label text-[7px] text-[#493323]">GITHUB</span>
            </div>
            {profile.githubUrl ? (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="pixel-btn bg-[#9463C7] px-2.5 py-1 text-[11px] font-bold text-[#FFF2D5]"
              >
                Open Profile
              </a>
            ) : (
              <span className="text-[11px] font-semibold text-[#8B542F]">
                Configurable in Supabase
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="border-3 border-[#493323] bg-[#FFFDF7] p-4 shadow-[3px_3px_0_#493323]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-editorial text-lg font-bold text-[#493323]">
            Station Mailbox
          </h3>
          <span className="font-pixel-label text-[7px] text-[#21833C]">✿ DIRECT NOTE</span>
        </div>

        {sent ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-3 border-2 border-[#493323] bg-[#36A852]/15 p-4"
          >
            <div className="flex items-center gap-2 text-[#21833C]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span className="font-pixel-label text-[8px]">MESSAGE DELIVERED TO INBOX</span>
            </div>
            <p className="mt-2.5 whitespace-pre-line text-sm font-medium leading-relaxed text-[#493323]">
              {'Thank you for contacting me! 🌸\nYour message has been received successfully. Dhyana will get back to you soon!'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setName('');
                setEmail('');
                setSubject('');
                setMessage('');
                setError(null);
                loadedAtRef.current = Date.now();
              }}
              className="pixel-btn mt-4 bg-[#FFF2D5] px-3 py-1.5 text-xs font-bold text-[#493323] hover:bg-[#F4C542]"
            >
              Send Another Message
            </button>
          </motion.div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 space-y-2.5" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 border-2 border-[#493323] bg-[#E96B9A]/25 px-3 py-2 text-xs font-bold text-[#493323]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A8204B]" />
                <span>{error}</span>
              </div>
            )}

            {/* Off-screen honeypot field for spam bots */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="station-website">Website</label>
              <input
                id="station-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHoneypot}
                onChange={(e) => setWebsiteHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="station-name" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                FULL NAME *
              </label>
              <input
                id="station-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <div>
              <label htmlFor="station-email" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                EMAIL ADDRESS *
              </label>
              <input
                id="station-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <div>
              <label htmlFor="station-subject" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                SUBJECT
              </label>
              <input
                id="station-subject"
                type="text"
                maxLength={200}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Opportunity, collaboration, or hello"
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <div>
              <label htmlFor="station-msg" className="mb-1 block font-pixel-label text-[7px] text-[#493323]">
                MESSAGE *
              </label>
              <textarea
                id="station-msg"
                rows={3}
                required
                maxLength={5000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a message for Dhyana..."
                disabled={submitting}
                className="w-full border-2 border-[#493323] bg-[#FFF2D5] px-2.5 py-1.5 text-base text-[#493323] focus:outline-none focus:ring-2 focus:ring-[#36A852] disabled:opacity-60 sm:text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="pixel-btn w-full bg-[#36A852] px-4 py-2 text-xs font-bold text-[#FFF2D5] hover:bg-[#21833C] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Sending Message...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Message</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
