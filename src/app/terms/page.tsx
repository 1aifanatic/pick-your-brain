import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms · Pick Your Brain",
  description: "The terms for using Pick Your Brain, a free live Q&A tool.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-2xl px-6 py-16 text-ink">
      <h1 className="font-display text-4xl font-bold">Terms</h1>
      <p className="mt-2 text-ink-soft">Last updated: August 2026</p>

      <div className="prose mt-8 max-w-none space-y-4 leading-relaxed">
        <p>
          By using Pick Your Brain you agree to these terms. They&apos;re short on purpose.
          This is a draft. Review it with your own counsel for your use case.
        </p>

        <h2 className="font-display text-2xl font-bold">The service</h2>
        <p>
          Pick Your Brain is a free, provided-as-is tool for running live Q&amp;A during
          meetings and events. We may change or discontinue features at any time.
        </p>

        <h2 className="font-display text-2xl font-bold">Your content</h2>
        <p>
          You&apos;re responsible for the questions and reactions you submit. Don&apos;t post
          content that is unlawful, harassing, or that you don&apos;t have the right to share.
          Hosts control their own rooms and are responsible for what appears on their screen.
        </p>

        <h2 className="font-display text-2xl font-bold">Acceptable use</h2>
        <p>
          Don&apos;t attempt to disrupt the service, overload it, or access it in ways it
          wasn&apos;t designed for. We may limit or block activity that harms the service or
          other users.
        </p>

        <h2 className="font-display text-2xl font-bold">No warranty</h2>
        <p>
          The service is provided &quot;as is&quot; without warranties of any kind. We&apos;re
          not liable for any loss resulting from its use or unavailability.
        </p>

        <h2 className="font-display text-2xl font-bold">Contact</h2>
        <p>Open an issue on the project repository for any questions about these terms.</p>
      </div>

      <p className="mt-10 text-sm text-ink-soft">
        <a href="/" className="font-semibold text-primary underline">
          ← Back to Pick Your Brain
        </a>
      </p>
    </article>
  );
}
