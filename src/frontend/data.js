// Where the panel gets its WhyReport from.
// Inside Jira (Forge iframe) → the resolver via invoke('getIssueWhy').
// Anywhere else (npm run dev, npx serve) → demo/mock/why-report.json.
//
// Mock mode reads ?state= from the URL to show every state without a backend:
//   ?state=loading   spinner forever
//   ?state=error     resolver failed
//   ?state=empty     no decisions found
//   ?state=clean     decisions, but no warnings
import mockReport from '../../demo/mock/why-report.json';

export const isInForge = () => typeof window !== 'undefined' && Boolean(window.__bridge);

let bridgePromise;
const bridge = () => (bridgePromise ??= import('@forge/bridge'));

export async function loadReport() {
  if (isInForge()) {
    const { invoke } = await bridge();
    return invoke('getIssueWhy', {});
  }
  return loadMock(new URLSearchParams(window.location.search).get('state'));
}

export async function enableTheme() {
  if (!isInForge()) return;
  try {
    const { view } = await bridge();
    await view.theme.enable();
  } catch {
    // older bridge or no theming: the CSS fallbacks are the light theme
  }
}

// Links must leave the Forge iframe through the router, otherwise they open inside the panel.
export async function openLink(url) {
  if (isInForge()) {
    const { router } = await bridge();
    return router.open(url);
  }
  window.open(url, '_blank', 'noopener');
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadMock(state) {
  if (state === 'loading') return new Promise(() => {});
  await wait(500);
  if (state === 'error') throw new Error('getIssueWhy failed: Jira returned 503 Service Unavailable');
  const report = structuredClone(mockReport);
  if (state === 'empty') {
    report.decisions = [];
    report.pages = [];
    report.warnings = [];
    report.issues = report.issues.slice(0, 1);
  }
  if (state === 'clean') report.warnings = [];
  return report;
}
