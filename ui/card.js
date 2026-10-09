// Blame Game — Git Sentinel & Working Tree Overseer
// Functional JavaScript Web Component: branch tracking, unpushed commits badge, dirty file inspector, stash actions

export class GitSentinelCard extends HTMLElement {
  constructor() {
    super();
    this.branch = 'main';
    this.unpushed = 2;
    this.files = [
      { status: 'M', path: 'src/core/vault.mjs', staged: true },
      { status: 'M', path: 'package.json', staged: false },
      { status: 'A', path: 'test/sentinel.test.mjs', staged: true }
    ];
    this.isScanning = false;
  }

  connectedCallback() {
    this.render();
  }

  scanTree() {
    this.isScanning = true;
    this.render();

    setTimeout(() => {
      this.isScanning = false;
      this.render();
    }, 350);
  }

  stashChanges() {
    this.files = [];
    this.render();
  }

  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });

    root.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
          color: #ffedd5;
          background: #1c1917;
          border: 2px solid #f97316;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 6px 24px rgba(0, 0, 0, 0.4);
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 14px;
          background: #431407;
          border-bottom: 1px solid #9a3412;
        }

        .brand-title {
          font-family: 'JetBrains Mono', monospace;
          font-weight: 900;
          font-size: 13px;
          color: #fb923c;
          letter-spacing: 0.1em;
        }

        .branch-pill {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          font-weight: 800;
          color: #fdba74;
          background: #7c2d12;
          padding: 2px 8px;
          border-radius: 4px;
        }

        .body {
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: #0c0a09;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: #fed7aa;
        }

        .file-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
          background: #1c1917;
          border: 1px solid #292524;
          border-radius: 4px;
          padding: 6px;
          max-height: 120px;
          overflow-y: auto;
        }

        .file-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          padding: 2px 4px;
        }

        .status-tag {
          font-weight: 900;
          padding: 1px 4px;
          border-radius: 2px;
        }
        .status-tag.m { color: #f59e0b; background: #451a03; }
        .status-tag.a { color: #22c55e; background: #052e16; }

        .file-path {
          color: #e7e5e4;
          flex: 1;
        }

        .staged-badge {
          font-size: 9px;
          color: #78716c;
        }
        .staged-badge.active {
          color: #38bdf8;
          font-weight: 700;
        }

        .btn-row {
          display: flex;
          gap: 8px;
        }

        button {
          flex: 1;
          background: #ea580c;
          border: 1px solid #fb923c;
          color: #ffffff;
          padding: 6px 12px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }
        button:hover { background: #c2410c; }

        .btn-alt {
          background: #292524;
          border-color: #57534e;
          color: #d6d3d1;
        }
        .btn-alt:hover { background: #44403c; }

        .clean-state {
          color: #22c55e;
          font-size: 12px;
          padding: 8px;
          text-align: center;
        }
      </style>

      <div class="header">
        <div class="brand-title">[BLAME//GAME]</div>
        <div class="branch-pill">⎇ ${this.branch}</div>
      </div>

      <div class="body">
        <div class="summary-row">
          <span>Unpushed Commits: <strong>${this.unpushed}</strong></span>
          <span>Dirty Files: <strong>${this.files.length}</strong></span>
        </div>

        <div class="file-list">
          ${this.files.length === 0 ? `
            <div class="clean-state">✓ Working tree clean. Zero uncommitted mutations.</div>
          ` : `
            ${this.files.map(f => `
              <div class="file-item">
                <span class="status-tag ${f.status.toLowerCase()}">${f.status}</span>
                <span class="file-path">${f.path}</span>
                <span class="staged-badge ${f.staged ? 'active' : ''}">${f.staged ? 'STAGED' : 'UNSTAGED'}</span>
              </div>
            `).join('')}
          `}
        </div>

        <div class="btn-row">
          <button id="scan-btn">${this.isScanning ? 'Inspecting...' : 'Scan Tree'}</button>
          <button class="btn-alt" id="stash-btn">Quick Stash</button>
        </div>
      </div>
    `;

    root.getElementById('scan-btn')?.addEventListener('click', () => this.scanTree());
    root.getElementById('stash-btn')?.addEventListener('click', () => this.stashChanges());
  }
}

if (!customElements.get('tr-git-sentinel-card')) {
  customElements.define('tr-git-sentinel-card', GitSentinelCard);
}
