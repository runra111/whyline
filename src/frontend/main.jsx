// Jira issue panel (part B). Outside Jira (opened as a plain file or via a local server)
// it falls back to demo/mock/why-report.json so the UI can be built without Forge.
import mock from '../../demo/mock/why-report.json';

async function loadReport() {
  try {
    const { invoke } = await import('@forge/bridge');
    return await invoke('getIssueWhy', {});
  } catch {
    return mock;
  }
}

// TODO(part B): replace this placeholder with the real panel described in docs/PART_B.md.
loadReport().then((report) => {
  document.getElementById('root').textContent =
    `${report.decisions.length} decision(s), ${report.issues.length} issue(s), ${report.pages.length} page(s)`;
});
