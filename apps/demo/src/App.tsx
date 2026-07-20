import { useEffect, useState } from "react";
import { useFlagClient } from "./useFlagClient";

const DOCS_URL = "https://floggy.uk/docs";
const GROUPS = ["A", "B", "C", "D"] as const;
const GROUPS_KEY = "floggy-demo-groups";

function loadSelectedGroups(): string[] {
  try {
    const raw = localStorage.getItem(GROUPS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function Card({
  title,
  badge,
  badgeColor,
  children,
}: {
  title: string;
  badge: string;
  badgeColor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-card-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <span
          className="rounded-md px-2 py-1 text-xs font-semibold text-badge-ink"
          style={{ background: badgeColor }}
        >
          {badge}
        </span>
      </div>
      {children}
    </div>
  );
}

function Nav() {
  return (
    <nav className="mx-auto flex max-w-3xl items-center justify-between px-6 py-6">
      <div className="flex items-center gap-2 font-bold">
        <img src="/favicon.svg" alt="" className="h-6 w-6" />
        Floggy
      </div>
      <a
        href={DOCS_URL}
        className="text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        Docs
      </a>
    </nav>
  );
}

function Hero() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-16 text-center">
      <h1 className="text-4xl font-bold text-balance">
        Feature flags you host yourself
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-ink-muted">
        Floggy is a self-hosted feature-flag server — Redis-backed, with a tiny
        client SDK and a dashboard included. No SaaS bill, no vendor lock-in.
      </p>
      <a
        href={DOCS_URL}
        className="mt-8 inline-block rounded-md bg-primary px-5 py-2.5 font-semibold text-primary-ink transition-opacity hover:opacity-90"
      >
        Read the docs
      </a>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-3xl px-6 py-16 text-center">
      <a
        href={DOCS_URL}
        className="text-sm font-semibold text-primary transition-opacity hover:opacity-80"
      >
        Documentation →
      </a>
    </footer>
  );
}

function Playground() {
  const { client, ready, subjectId, resetSubjectId } = useFlagClient();
  const [selectedGroups, setSelectedGroups] =
    useState<string[]>(loadSelectedGroups);

  useEffect(() => {
    localStorage.setItem(GROUPS_KEY, JSON.stringify(selectedGroups));
  }, [selectedGroups]);

  function toggleGroup(group: string) {
    setSelectedGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group],
    );
  }

  const boolEnabled = ready && !!client?.isEnabled("default");
  const inRollout = ready && !!client?.isEnabled("percentage", subjectId);

  return (
    <section className="mx-auto max-w-3xl px-6 py-16">
      <div className="mb-12 text-center">
        <h2 className="text-3xl font-bold">Playground</h2>
        <p className="mt-2 text-ink-muted">
          This page is a real app fetching real flags from a Floggy server via
          sdk. Toggle the flags in your dashboard and refresh to see it change.
        </p>
      </div>

      {!ready && <p className="text-center text-ink-muted">Loading flags…</p>}

      {ready && (
        <div className="flex flex-col gap-6">
          <Card
            title="Boolean flag"
            badge="default"
            badgeColor="var(--color-badge-boolean)"
          >
            <p className="text-ink-muted">
              A plain on/off switch. Currently:{" "}
              <strong className={boolEnabled ? "text-primary" : "text-danger"}>
                {boolEnabled ? "ON" : "OFF"}
              </strong>
            </p>
            {boolEnabled && (
              <div className="mt-4 rounded-md border border-primary/40 bg-primary/10 p-4">
                This banner only renders when the <code>default</code> flag is
                enabled.
              </div>
            )}
          </Card>

          <Card
            title="Percentage rollout"
            badge="percentage · 60%"
            badgeColor="var(--color-badge-percentage)"
          >
            <p className="text-ink-muted">
              Your visitor id is hashed into a stable bucket (0-99), and you're
              in the rollout if your bucket falls under the configured
              percentage. Every visitor gets a consistent result based on the
              unique ids.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span className="rounded-md border border-card-border bg-input px-3 py-1.5 font-mono text-xs text-ink-muted">
                {subjectId.slice(0, 8)}
              </span>
              <strong className={inRollout ? "text-primary" : "text-danger"}>
                {inRollout ? "In the 60% rollout" : "Not in the rollout"}
              </strong>
              <button
                onClick={resetSubjectId}
                className="ml-auto rounded-md border border-input-border bg-input px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                New random id
              </button>
            </div>
          </Card>

          <Card
            title="Group targeting"
            badge="groups · A/B/C/D"
            badgeColor="var(--color-badge-group)"
          >
            <p className="text-ink-muted">
              Pick which group(s) you belong to. Cards below only show up for
              groups currently targeted by the flag.
            </p>
            <div className="mt-4 flex gap-2">
              {GROUPS.map((group) => (
                <button
                  key={group}
                  onClick={() => toggleGroup(group)}
                  className={
                    "h-10 w-10 rounded-md border font-semibold transition-colors " +
                    (selectedGroups.includes(group)
                      ? "border-primary bg-primary text-primary-ink"
                      : "border-input-border bg-input text-ink-muted")
                  }
                >
                  {group}
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {GROUPS.map((group) => {
                const active =
                  selectedGroups.includes(group) &&
                  client?.isGroupEnabled("groups", { group });

                if (!active) return <div key={group} />;

                return (
                  <div
                    key={group}
                    className="rounded-md border border-card-border bg-input p-4 text-center"
                  >
                    Card for group <strong>{group}</strong>
                  </div>
                );
              })}
            </div>
            {selectedGroups.filter((g) =>
              client?.isGroupEnabled("groups", { group: g }),
            ).length === 0 && (
              <p className="mt-3 text-sm text-ink-muted">
                Select a targeted group above to see its card.
              </p>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}

function App() {
  return (
    <div className="min-h-screen">
      <Nav />
      <Hero />
      <Playground />
      <Footer />
    </div>
  );
}

export default App;
