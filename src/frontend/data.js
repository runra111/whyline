// Where the panel gets its WhyReport from.
// Inside Jira (Forge iframe) → the resolver via invoke('getIssueWhy').
// Anywhere else (a local server such as `npx serve static/app`) → demo/mock/why-report.json.
// Inside Jira it never falls back to the mock: errors are shown as errors.
//
// Mock mode reads ?state= from the URL to show every state without a backend:
//   ?state=loading   spinner forever
//   ?state=error     resolver failed
//   ?state=empty     no decisions found
//   ?state=clean     decisions, but no warnings
import mockReport from '../../demo/mock/why-report.json';

// @forge/bridge throws while loading outside a Forge iframe, so it is imported lazily,
// and view.getContext() (which also throws outside Forge) decides whether we are in Jira.
let forgePromise;
const forgeBridge = () =>
  (forgePromise ??= (async () => {
    try {
      const bridge = await import('@forge/bridge');
      await bridge.view.getContext();
      return bridge;
    } catch {
      return null;
    }
  })());

export async function loadReport() {
  const bridge = await forgeBridge();
  if (bridge) return bridge.invoke('getIssueWhy', {});
  return loadMock(new URLSearchParams(window.location.search).get('state'));
}

export async function enableTheme() {
  const bridge = await forgeBridge();
  try {
    await bridge?.view.theme.enable();
  } catch {
    // older bridge or no theming: the CSS fallbacks are the light theme
  }
}

// Links must leave the Forge iframe through the router, otherwise they open inside the panel.
export async function openLink(url) {
  const bridge = await forgeBridge();
  if (bridge) return bridge.router.open(url);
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
