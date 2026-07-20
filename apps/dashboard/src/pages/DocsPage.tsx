import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FrogMascot } from '../components/FrogMascot';
import { CodeBlock } from '../components/CodeBlock';

const DARK = {
  bg: '#0b1512',
  border: '#1c2a22',
  text: '#eef4f0',
  muted: '#93a89e',
  primary: '#34d399',
  primaryText: '#052015',
  codeBg: '#0d1310',
  codeBorder: '#1c2a22',
  codeText: '#d7e6dd',
};

const LIGHT = {
  bg: '#fbfdfb',
  border: '#e4ece7',
  text: '#12201a',
  muted: '#5b6b62',
  primary: '#16a34a',
  primaryText: '#ffffff',
  codeBg: '#f3f6f4',
  codeBorder: '#e4ece7',
  codeText: '#1a231e',
};

const SECTIONS = [
  { id: 'introduction', label: 'Introduction', indent: 0 },
  { id: 'self-hosting', label: 'Self-hosting', indent: 0 },
  { id: 'env-vars', label: 'Environment variables', indent: 14 },
  { id: 'installation', label: 'Installation', indent: 0 },
  { id: 'quickstart', label: 'Quick start', indent: 0 },
  { id: 'configuration', label: 'Configuration', indent: 0 },
  { id: 'api-reference', label: 'API Reference', indent: 0 },
  { id: 'api-init', label: 'init()', indent: 14 },
  { id: 'api-isenabled', label: 'isEnabled()', indent: 14 },
  { id: 'api-isgroupenabled', label: 'isGroupEnabled()', indent: 14 },
  { id: 'api-destroy', label: 'destroy()', indent: 14 },
  { id: 'types', label: 'Types', indent: 0 },
  { id: 'type-flagrule', label: 'FlagRule', indent: 14 },
  { id: 'type-groupmatch', label: 'GroupMatch', indent: 14 },
  { id: 'examples', label: 'Usage examples', indent: 0 },
];

export function DocsPage() {
  const [dark, setDark] = useState(true);
  const [active, setActive] = useState('introduction');
  const theme = dark ? DARK : LIGHT;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '-90px 0px -70% 0px', threshold: 0 },
    );
    for (const section of SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="min-h-screen font-sans"
      style={{ background: theme.bg, color: theme.text }}
    >
      <div
        className="sticky top-0 z-100 flex items-center justify-between border-b px-6 py-4 sm:px-10"
        style={{ background: theme.bg, borderColor: theme.border }}
      >
        <div className="flex items-center gap-2.5">
          <FrogMascot expression="neutral" size={26} />
          <div className="text-base font-bold">
            Floggy <span style={{ color: theme.muted }}>Docs</span>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:gap-4.5">
          <button
            type="button"
            onClick={() => setDark((v) => !v)}
            className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold"
            style={{ color: theme.muted, borderColor: theme.border }}
          >
            {dark ? 'Dark' : 'Light'}
          </button>
          <Link
            to="/login"
            className="rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap"
            style={{ background: theme.primary, color: theme.primaryText }}
          >
            Open dashboard
          </Link>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1080px] items-start gap-14 px-6 py-12 sm:px-10 sm:py-14">
        <div className="min-w-0 flex-1 sm:max-w-[680px]">
          <Section id="introduction" title="Introduction" theme={theme}>
            <p>
              Floggy is a self-hosted feature flag system built for teams that
              want full control over where their flag data lives. It ships as a
              small Redis-backed server plus a lightweight SDK your applications
              import directly — no third-party service, no vendor lock-in.
            </p>
            <p>
              This page covers how to install the SDK, configure it, and use its
              API to evaluate flags at runtime.
            </p>
          </Section>

          <Section id="self-hosting" title="Self-hosting" theme={theme}>
            <p>
              Floggy ships as a single Docker image (server + dashboard), backed
              by Redis for storage. The fastest way to run it — locally or on a
              VPS — is with Docker Compose: save the following as{' '}
              <code>docker-compose.yml</code>.
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code={`services:
  server:
    image: ghcr.io/rubensrafael/floggy/server:latest
    restart: unless-stopped
    env_file:
      - .env
    ports:
      - "80:3001"
    depends_on:
      redis:
        condition: service_started

  redis:
    image: redis:8-alpine
    restart: unless-stopped
    command: redis-server --appendonly yes
    volumes:
      - floggy_redis:/data

volumes:
  floggy_redis:`}
            />
            <p>
              Then create a <code>.env</code> file next to it (see{' '}
              <a href="#env-vars" style={{ color: theme.primary }}>
                Environment variables
              </a>{' '}
              below) and start everything:
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code="docker compose up -d"
            />
            <p>
              The dashboard and API are both served on port 80 by default. Log
              in with <code>DASHBOARD_PASSWORD</code>, create an application,
              and use its generated <code>secretKey</code> with the SDK (see{' '}
              <a href="#quickstart" style={{ color: theme.primary }}>
                Quick start
              </a>{' '}
              below).
            </p>
          </Section>

          <SubSection id="env-vars" title="Environment variables" theme={theme}>
            <p>
              All variables go in the <code>.env</code> file referenced by{' '}
              <code>docker-compose.yml</code>.
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code={`# Which image to pull. Only override if you're running a fork.
REPO=rubensrafael/floggy
TAG=latest

# Port the app listens on inside the container. It's always exposed on
# host port 80 (see docker-compose.yml) — this doesn't need to change.
PORT=3001

NODE_ENV=production

# Redis lives in the same compose network, reachable by its service name.
REDIS_URL=redis://redis:6379

# Password to log into the dashboard.
DASHBOARD_PASSWORD=change-me

# Long random string used to sign session cookies.
SESSION_SECRET=replace-with-a-long-random-string

# Optional. Comma-separated list of origins allowed to make cross-origin
# requests (e.g. a separately-hosted app using the SDK from the browser).
# Unset = CORS stays disabled (default: blocked, same-origin only).
# CORS_ORIGINS=https://demo.yourcompany.dev`}
            />
          </SubSection>

          <Section id="installation" title="Installation" theme={theme}>
            <p>
              Install the SDK with your package manager of choice
              <em style={{ color: theme.muted }}>
                {' '}
                (the public package name is still being finalized — this is a
                placeholder)
              </em>
              :
            </p>
            <CodeBlock
              code="npm install @repo/sdk"
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
            />
          </Section>

          <Section id="quickstart" title="Quick start" theme={theme}>
            <p>
              Create a client, initialize it, and evaluate a flag. The
              <code>secretKey</code> and <code>applicationId</code> come from
              creating an application in the dashboard.
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code={`import { FlagClient } from '@repo/sdk';

const client = new FlagClient({
  serverUrl: 'https://floggy.yourcompany.dev',
  secretKey: 'flg_sk_xxxxxxxxxxxx',
  applicationId: 'my-web-app',
});

await client.init();
const enabled = client.isEnabled('new-checkout', userId);`}
            />
          </Section>

          <Section id="configuration" title="Configuration" theme={theme}>
            <p>
              The <code>SdkConfig</code> object accepts the following fields:
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code={`interface SdkConfig {
  serverUrl: string;
  secretKey: string;
  applicationId: string;
  refreshIntervalMs?: number; // defaults to 60000 (1 minute)
}`}
            />
          </Section>

          <Section
            id="api-reference"
            title="API Reference"
            theme={theme}
            spacingClass="mb-2"
          >
            <p>The public methods exposed by a FlagClient instance.</p>
          </Section>

          <SubSection id="api-init" title="init()" theme={theme}>
            <p>
              Fetches the current flags from the server and starts a background
              interval (<code>refreshIntervalMs</code>) that keeps the local
              cache in sync. Call it once, right after creating the client,
              before evaluating any flag.
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code="async function init(): Promise<void>"
            />
          </SubSection>

          <SubSection
            id="api-isenabled"
            title="isEnabled(flagName, subjectId?)"
            theme={theme}
          >
            <p>
              Evaluates a boolean or percentage flag. For percentage flags, pass
              a <code>subjectId</code> (e.g. a user id) — Floggy derives a
              deterministic bucket from it, so the same subject always gets the
              same result for a given flag. Without a <code>subjectId</code>,
              percentage flags always evaluate to
              <code>false</code>. Returns <code>false</code> if the flag doesn't
              exist or is disabled.
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code="function isEnabled(flagName: string, subjectId?: string): boolean"
            />
          </SubSection>

          <SubSection
            id="api-isgroupenabled"
            title="isGroupEnabled(flagName, match)"
            theme={theme}
          >
            <p>
              Evaluates a group flag. Unlike percentage targeting, group
              targeting isn't derived from an identifier — you tell the SDK
              which group(s) the current subject belongs to via{' '}
              <code>match</code>, and Floggy checks it against the flag's
              configured group list.
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code="function isGroupEnabled(flagName: string, match: GroupMatch): boolean"
            />
          </SubSection>

          <SubSection id="api-destroy" title="destroy()" theme={theme}>
            <p>
              Stops the background refresh interval. Call it when you're
              shutting down the part of your app that owns the client (e.g. on
              process exit for a Node server).
            </p>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code="function destroy(): void"
            />
          </SubSection>

          <Section
            id="types"
            title="Types"
            theme={theme}
            spacingClass="mb-2 mt-12"
          >
            <p>The shapes used across the SDK's public API.</p>
          </Section>

          <SubSection id="type-flagrule" title="FlagRule" theme={theme}>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code={`interface FlagRule {
  type: 'boolean' | 'percentage' | 'group';
  value: boolean | number | string[];
  enabled: boolean;
}`}
            />
            <p>
              <code>value</code>'s shape depends on <code>type</code>: a boolean
              for <code>'boolean'</code>, a 0-100 number for{' '}
              <code>'percentage'</code>, and a list of group names for{' '}
              <code>'group'</code>.
            </p>
          </SubSection>

          <SubSection id="type-groupmatch" title="GroupMatch" theme={theme}>
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code={`type GroupMatch =
  | { group: string }
  | { anyOf: string[] }
  | { allOf: string[] };`}
            />
            <p>
              Describes which group(s) the current subject belongs to when
              calling <code>isGroupEnabled</code> — match a single group, or
              check that the subject is in any (or all) of a list of groups.
            </p>
          </SubSection>

          <Section
            id="examples"
            title="Usage examples"
            theme={theme}
            spacingClass="mt-12"
          >
            <CodeBlock
              bg={theme.codeBg}
              border={theme.codeBorder}
              color={theme.codeText}
              code={`if (client.isEnabled('new-checkout', user.id)) {
  renderNewCheckout();
}

if (client.isGroupEnabled('beta-access', { group: 'beta-testers' })) {
  showBetaUI();
}`}
            />
          </Section>
        </div>

        <div className="hidden w-[210px] shrink-0 lg:sticky lg:top-[90px] lg:block">
          <div
            className="mb-2.5 text-[11px] font-bold tracking-wide uppercase"
            style={{ color: theme.muted }}
          >
            On this page
          </div>
          {SECTIONS.map((section) => {
            const isActive = section.id === active;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="block py-1.5 text-[13px] font-medium"
                style={{
                  paddingLeft: section.indent + 12,
                  color: isActive ? theme.primary : theme.muted,
                  fontWeight: isActive ? 700 : 500,
                  borderLeft: `2px solid ${isActive ? theme.primary : theme.border}`,
                }}
              >
                {section.label}
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ThemeColors {
  muted: string;
}

function Section({
  id,
  title,
  theme,
  spacingClass = 'mb-14',
  children,
}: {
  id: string;
  title: string;
  theme: ThemeColors;
  spacingClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div id={id} className={`scroll-mt-[90px] ${spacingClass}`}>
      <h2 className="mb-3.5 text-2xl font-bold">{title}</h2>
      <div
        className="flex flex-col gap-3 text-[15px] leading-relaxed"
        style={{ color: theme.muted }}
      >
        {children}
      </div>
    </div>
  );
}

function SubSection({
  id,
  title,
  theme,
  children,
}: {
  id: string;
  title: string;
  theme: ThemeColors;
  children: React.ReactNode;
}) {
  return (
    <div id={id} className="my-8 scroll-mt-[90px]">
      <h3 className="mb-2.5 text-[17px] font-bold">{title}</h3>
      <div
        className="flex flex-col gap-3 text-sm leading-relaxed"
        style={{ color: theme.muted }}
      >
        {children}
      </div>
    </div>
  );
}
