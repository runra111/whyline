// Jira issue panel (part B). Outside Jira (opened as a plain file or via a local server)
// it uses demo/mock/why-report.json so the UI can be built without Forge.
// Inside Jira it always uses real data, and shows errors instead of silently falling back.
import mock from '../../demo/mock/why-report.json';
import { view, invoke } from '@forge/bridge';

async function insideForge() {
  try {
    await view.getContext();
    return true;
  } catch {
    return false;
  }
}

async function loadReport() {
  return (await insideForge()) ? invoke('getIssueWhy', {}) : mock;
}

// TODO(part B): replace this placeholder with the real panel described in docs/PART_B.md.
const root = document.getElementById('root');
loadReport()
  .then((report) => {
    root.textContent = `${report.decisions.length} decision(s), ${report.issues.length} issue(s), ${report.pages.length} page(s)`;
  })
  .catch((e) => {
    root.textContent = `WhyLine error: ${e.message}`;
  });
