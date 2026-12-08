import Link from "next/link";
export default function NotFound() {
  return (
    <section className="journal-page">
      <span className="eyebrow">404 / OUTSIDE THE SYSTEM</span>
      <h1>Uncharted territory.</h1>
      <p>
        This page could not be found. There is more to explore back at the
        beginning.
      </p>
      <Link className="button primary" href="/">
        Return home ↗
      </Link>
    </section>
  );
}
