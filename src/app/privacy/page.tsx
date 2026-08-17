import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy · Pick Your Brain",
  description: "How Pick Your Brain handles data: anonymous Q&A, no accounts, minimal data.",
};

const SITE = "https://pickyourbrain.aifanatic.pro";

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl px-6 py-16 text-ink">
      <h1 className="font-display text-4xl font-bold">Privacy</h1>
      <p className="mt-2 text-ink-soft">Last updated: August 2026</p>

      <div className="prose mt-8 max-w-none space-y-4 leading-relaxed">
        <p>
          Pick Your Brain is a free live Q&amp;A tool for team meetings. This page explains,
          plainly, what we do and don&apos;t collect. It&apos;s a draft summary. Review it
          with your own counsel before relying on it for compliance.
        </p>

        <h2 className="font-display text-2xl font-bold">No accounts</h2>
        <p>
          There is no sign-up. Hosts and participants never create an account, and we don&apos;t
          collect names, emails, or passwords. A host link carries a secret token in the URL;
          that token is the only credential.
        </p>

        <h2 className="font-display text-2xl font-bold">What gets stored</h2>
        <p>
          When a room is active we store, in our database, only what the room needs to work:
          the room code and title, the questions you submit (with an optional nickname you
          choose to enter), upvote tallies, and emoji reactions. Participants are identified
          only by a random, per-browser id stored locally in your own browser, used solely to
          remember which questions you upvoted.
        </p>

        <h2 className="font-display text-2xl font-bold">Anonymous by default</h2>
        <p>
          Questions are anonymous unless you choose to type a nickname. Even with a nickname,
          we have no way to tie it back to you: there is no account, email, or device
          identifier behind it.
        </p>

        <h2 className="font-display text-2xl font-bold">No tracking or analytics</h2>
        <p>
          We don&apos;t run third-party analytics, advertising pixels, or cross-site tracking
          on this site today.
        </p>

        <h2 className="font-display text-2xl font-bold">Data retention</h2>
        <p>
          Questions and rooms persist so a host can revisit a meeting&apos;s Q&amp;A. Emoji
          reactions are ephemeral and are automatically removed within minutes. Rooms created
          for one-off meetings can be cleared by the host by ending the session.
        </p>

        <h2 className="font-display text-2xl font-bold">Contact</h2>
        <p>
          Questions about this policy? Open an issue on the project repository.
        </p>
      </div>

      <p className="mt-10 text-sm text-ink-soft">
        <a href="/" className="font-semibold text-primary underline">
          ← Back to Pick Your Brain
        </a>
      </p>
    </article>
  );
}
