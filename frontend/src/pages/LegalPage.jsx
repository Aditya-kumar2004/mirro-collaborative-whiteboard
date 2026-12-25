import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Cookie, FileText, ShieldCheck } from 'lucide-react'
import Navbar from '../components/landing/Navbar'
import Footer from '../components/landing/Footer'

const legalContent = {
  terms: {
    icon: FileText,
    eyebrow: 'Legal',
    title: 'Terms of Service',
    updated: 'Last updated: December 25, 2026',
    intro:
      'These Terms of Service govern your access to and use of Mirro, our real-time collaborative whiteboard platform and AI Facilitator features. By creating an account or using Mirro, you agree to these terms.',
    highlights: [
      'You keep full ownership of your boards, notes, and diagrams.',
      'Four clear access roles: Owner, Editor, Commenter, and Viewer.',
      'AI-generated changes stay editable and undoable at any time.',
    ],
    sections: [
      {
        id: 'account',
        heading: '1. Accounts & Eligibility',
        body: 'You must provide accurate information when registering for Mirro and verify your email address through our one-time passcode flow before activating your account. You are responsible for keeping your password and access tokens confidential and for all activity performed under your account.',
      },
      {
        id: 'workspaces',
        heading: '2. Workspaces, Boards & Roles',
        body: 'Mirro supports four access roles: Owner, Editor, Commenter, and Viewer. Workspace Owners control membership, role assignments, and board deletion. Editors may create, modify, and delete whiteboard objects. Commenters may add comments and replies. Viewers have read-only access.',
      },
      {
        id: 'content',
        heading: '3. Your Content',
        body: 'You retain full ownership of all sticky notes, diagrams, frames, comments, and other content you create on Mirro boards. You grant Mirro a limited license solely to store, synchronize, persist version history, and process your content when you explicitly invoke AI Facilitator features.',
      },
      {
        id: 'ai-features',
        heading: '4. AI Facilitator Features',
        body: 'When you request smart clustering, text-to-diagram generation, or board summarization, selected board content is processed asynchronously by our AI worker. AI-generated changes are applied as editable whiteboard objects and may be reviewed or undone at any time. Always verify critical architecture or project decisions.',
      },
      {
        id: 'acceptable-use',
        heading: '5. Acceptable Use',
        body: 'You agree not to misuse Mirro, attempt to bypass role-based access controls, interfere with real-time synchronization servers, upload unlawful content, or abuse automated evaluation endpoints. We may suspend accounts that violate these terms.',
      },
      {
        id: 'contact',
        heading: '6. Contact',
        body: 'If you have questions about these Terms of Service, contact us at support@mirro.app.',
      },
    ],
  },
  privacy: {
    icon: ShieldCheck,
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    updated: 'Last updated: December 25, 2026',
    intro:
      'Your privacy matters to us. This Privacy Policy explains what information Mirro collects, how we store and protect your whiteboard data, and the choices you have over your account.',
    highlights: [
      'Passwords hashed with bcrypt & single-use expiring OTPs.',
      'Live cursor positions are never saved as permanent history.',
      'AI runs only when you explicitly click an AI Facilitator action.',
    ],
    sections: [
      {
        id: 'collect',
        heading: '1. Information We Collect',
        body: 'We collect account details you provide during registration (first name, last name, email address, and securely hashed password), workspace membership and role assignments, comments and mentions, and binary CRDT board snapshots and updates required for real-time collaboration and version history.',
      },
      {
        id: 'use',
        heading: '2. How We Use Information',
        body: 'We use your data to authenticate sessions, send email verification and password reset OTPs, synchronize boards across collaborators in real time, deliver comment and @mention notifications, maintain version history, and run AI Facilitator jobs when you trigger them.',
      },
      {
        id: 'offline-data',
        heading: '3. Offline & Presence Data',
        body: 'To support uninterrupted offline editing, Mirro caches your active board locally in your browser using IndexedDB. Temporary presence data such as live cursor positions and collaborator names is shared via Yjs Awareness and is not stored as permanent board history.',
      },
      {
        id: 'security',
        heading: '4. Data Security',
        body: 'Passwords are hashed using bcrypt. Authentication relies on signed JWT tokens. One-time verification codes are single-use and expire automatically. Role-based access control is enforced strictly on the backend API and real-time servers.',
      },
      {
        id: 'ai-privacy',
        heading: '5. AI Processing',
        body: 'Board content is sent to an LLM API only when you explicitly request an AI Facilitator action such as clustering, diagram generation, or summarization. All outputs are validated before being applied to your collaborative board.',
      },
      {
        id: 'rights',
        heading: '6. Your Rights & Contact',
        body: 'You may update your account details or request deletion of your workspaces and personal data at any time. For privacy inquiries, reach us at support@mirro.app.',
      },
    ],
  },
  cookies: {
    icon: Cookie,
    eyebrow: 'Legal',
    title: 'Cookie Policy',
    updated: 'Last updated: December 25, 2026',
    intro:
      'This Cookie Policy explains how Mirro uses cookies and browser storage technologies to keep your account secure, remember your preferences, and support offline whiteboard editing.',
    highlights: [
      'Essential cookies keep your login session protected.',
      'IndexedDB caches active boards for seamless offline editing.',
      'No third-party advertising trackers or sold browsing data.',
    ],
    sections: [
      {
        id: 'essential',
        heading: '1. Essential Storage & Authentication',
        body: 'Mirro uses essential browser storage and cookies to manage authenticated sessions, protect against unauthorized access, and keep you signed in when you select "Remember me". These cannot be disabled if you want to log in and use workspaces.',
      },
      {
        id: 'indexeddb',
        heading: '2. Local Storage for Offline Editing',
        body: 'When you open a whiteboard, Mirro stores CRDT document state locally in IndexedDB (via y-indexeddb). This allows you to keep editing even when your internet connection drops and automatically merges your updates once you reconnect.',
      },
      {
        id: 'preferences',
        heading: '3. Preference Cookies',
        body: 'We may store lightweight UI preferences such as active workspace selection or dismissed notices to make your experience smoother across visits.',
      },
      {
        id: 'no-ads',
        heading: '4. No Third-Party Advertising Cookies',
        body: 'Mirro does not sell your browsing data or place invasive third-party advertising trackers on your boards.',
      },
      {
        id: 'manage',
        heading: '5. Managing Cookies & Local Data',
        body: 'You can clear cookies and IndexedDB storage at any time through your browser settings. Please note that clearing local IndexedDB before reconnecting while offline may remove unsynced local board edits.',
      },
      {
        id: 'contact',
        heading: '6. Contact',
        body: 'If you have questions about how Mirro uses cookies or local storage, contact support@mirro.app.',
      },
    ],
  },
}

const navTabs = [
  { key: 'terms', label: 'Terms of Service', to: '/terms', icon: FileText },
  { key: 'privacy', label: 'Privacy Policy', to: '/privacy', icon: ShieldCheck },
  { key: 'cookies', label: 'Cookie Policy', to: '/cookies', icon: Cookie },
]

function LegalPage({ type = 'terms' }) {
  const doc = legalContent[type] || legalContent.terms
  const Icon = doc.icon

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [type])

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#222222] flex flex-col">
      <Navbar />

      {/* Editorial Hero Strip */}
      <section className="relative bg-[#F3F5F0] border-b border-[#DCE2D8] overflow-hidden">
        <div
          className="hidden lg:block absolute -right-16 -top-16 w-72 h-72 rounded-full bg-[#DCE9D9]/65 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative w-full px-6 sm:px-10 lg:px-14 xl:px-20 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4D3A] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>

            <span className="inline-flex items-center gap-2 rounded-md border border-[#C9D6C5] bg-white/80 px-3 py-1 text-xs font-medium text-[#3F4A3E]">
              {doc.updated}
            </span>
          </div>

          <div className="mt-5 pb-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2.5 mb-2">
                <Icon className="w-4 h-4 text-[#B5563A]" strokeWidth={2} />
                <span className="text-xs font-bold tracking-[0.14em] uppercase text-[#B5563A]">
                  {doc.eyebrow} Documentation
                </span>
              </div>

              <h1 className="font-heading text-[2.2rem] sm:text-[2.85rem] font-bold leading-[1.08] tracking-[-0.02em] text-[#222222]">
                {doc.title}
              </h1>
              <span className="mt-2 block h-[3px] w-16 bg-[#B5563A] rounded-full" />

              <p className="mt-3.5 text-[15.5px] leading-[1.6] text-[#3F3F3A] max-w-2xl">
                {doc.intro}
              </p>
            </div>

            {/* Right: Key Highlights Card */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-[#D4DFD0] bg-white/95 p-5 shadow-[0_8px_24px_rgba(31,77,58,0.05)]">
                <div className="flex items-center justify-between border-b border-[#E8E6E0] pb-2.5 mb-3">
                  <span className="text-xs font-bold tracking-[0.12em] uppercase text-[#1F4D3A]">
                    Key Highlights
                  </span>
                  <Icon className="w-4 h-4 text-[#1F4D3A]" strokeWidth={1.8} />
                </div>
                <ul className="space-y-2.5">
                  {doc.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[13.5px] leading-[1.5] text-[#353531]"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#B5563A] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Clean Underline Document Switcher */}
          <nav className="flex items-center gap-6 sm:gap-8 overflow-x-auto">
            {navTabs.map((tab) => {
              const TabIcon = tab.icon
              const isActive = type === tab.key
              return (
                <Link
                  key={tab.key}
                  to={tab.to}
                  className={`relative pb-3 inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-[#1F4D3A]'
                      : 'text-[#5A5E58] hover:text-[#1F4D3A]'
                  }`}
                >
                  <TabIcon className="w-4 h-4" strokeWidth={1.8} />
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#1F4D3A] rounded-t-full" />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 xl:px-20 py-9 lg:py-11">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Minimal Table of Contents */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-28 lg:pr-6 lg:border-r lg:border-[#E8E6E0]">
              <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#6B6B65] mb-3.5">
                Contents
              </p>
              <ul className="space-y-2">
                {doc.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block py-1 text-[14px] text-[#4A4A46] hover:text-[#1F4D3A] hover:translate-x-0.5 transition-all"
                    >
                      {section.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Editorial Clauses */}
          <div className="lg:col-span-9 divide-y divide-[#E8E6E0]">
            {doc.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-28 py-6 first:pt-0 last:pb-0"
              >
                <h2 className="font-heading text-[1.35rem] sm:text-[1.5rem] font-bold text-[#1F4D3A]">
                  {section.heading}
                </h2>
                <p className="mt-2.5 text-[15.5px] leading-[1.72] text-[#353531] max-w-4xl">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default LegalPage
