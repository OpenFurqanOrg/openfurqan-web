import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you're looking for doesn't exist. Return to OpenFurqan to continue reading the Quran.",
  robots: { index: false, follow: true }
};

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "2rem"
      }}
    >
      <div style={{ fontSize: "5rem", fontWeight: 700, color: "var(--accent)", lineHeight: 1 }}>
        404
      </div>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 600, margin: "1rem 0 0.5rem" }}>
        Page Not Found
      </h1>
      <p style={{ color: "var(--muted)", maxWidth: 420, lineHeight: 1.6, margin: "0 0 2rem" }}>
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 24px",
            background: "color-mix(in srgb, var(--accent) 15%, transparent)",
            color: "var(--accent)",
            borderRadius: 12,
            textDecoration: "none",
            fontWeight: 600,
            border: "1px solid color-mix(in srgb, var(--accent) 25%, transparent)",
            transition: "background 0.2s"
          }}
        >
          Read Quran
        </Link>
        <Link
          href="/surah/al-fatiha"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 24px",
            background: "color-mix(in srgb, var(--text) 6%, transparent)",
            color: "var(--text)",
            borderRadius: 12,
            textDecoration: "none",
            fontWeight: 500,
            border: "1px solid var(--stroke)",
            transition: "background 0.2s"
          }}
        >
          Start with Al-Fatiha
        </Link>
      </div>
    </div>
  );
}
