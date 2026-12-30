import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrainExpoLogo } from "../assets/brand/BrainExpoLogo";
import { SUPPORT_EMAIL } from "../config";

export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <span className="text-[#2563EB]">
              <BrainExpoLogo size="md" />
            </span>
            Brain Expo
          </Link>
          <nav className="flex items-center gap-4 text-sm text-[#475569]">
            <Link
              to="/terms"
              className="hover:text-[#0F172A] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              Terms
            </Link>
            <Link
              to="/privacy"
              className="hover:text-[#0F172A] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              Privacy
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">{children}</main>
      <footer className="border-t border-[#E2E8F0]">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-8 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 Brain Expo. Operated by Divyam Jha.</p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="hover:text-[#0F172A] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
        </div>
      </footer>
    </div>
  );
}
