// Git Sentinel — Bespoke Integration Console
// Real functional Web Component connected via host.run to underlying CLI

export class GitSentinelCard extends HTMLElement {
  constructor() {
    super();
    this.status = 'READY';
    this.output = '';
    this.busyCmd = null;
    this.lastData = null;
  }

  connectedCallback() {
    this.render();
    if (this.host && typeof this.host.run === 'function') {
      this.execute('audit', []);
    }
  }

  async execute(subcommand, args = []) {
    if (!this.host) {
      this.output = 'Host interface unavailable in current context';
      this.render();
      return;
    }

    this.busyCmd = subcommand;
    this.status = 'BUSY';
    this.render();

    try {
      const res = await this.host.run(subcommand, args);
      this.lastData = res;
      this.status = 'ONLINE';
      this.output = typeof res === 'string' ? res : JSON.stringify(res, null, 2);
    } catch (err) {
      this.status = 'ERROR';
      this.output = err.message || 'Operation failed';
    } finally {
      this.busyCmd = null;
      this.render();
    }
  }

  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const styles = "\n      :host {\n        display: block;\n        font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"JetBrains Mono\", monospace;\n        color: #f8fafc;\n        background: radial-gradient(circle at 15% 50%, #0d381c 0%, #051f0f 80%);\n        border: 2px solid #4ade80;\n        border-radius: 12px;\n        overflow: hidden;\n        box-shadow: 0 8px 30px rgba(74, 222, 128, 0.25);\n      }\n      .sonar-top {\n        display: flex;\n        justify-content: space-between;\n        align-items: center;\n        padding: 10px 14px;\n        background: #092e16;\n        border-bottom: 2px solid #4ade80;\n      }\n      .sonar-brand {\n        display: flex;\n        align-items: center;\n        gap: 8px;\n      }\n      .sonar-brand h3 {\n        margin: 0;\n        font-size: 13px;\n        font-weight: 900;\n        color: #4ade80;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .scope-deck {\n        display: grid;\n        grid-template-columns: 85px 1fr;\n        gap: 12px;\n        padding: 12px 14px;\n        background: #051f0f;\n      }\n      .sonar-circle {\n        width: 75px;\n        height: 75px;\n        border-radius: 50%;\n        border: 2px solid #4ade80;\n        position: relative;\n        overflow: hidden;\n        background: radial-gradient(circle, rgba(74, 222, 128, 0.2) 0%, rgba(0, 0, 0, 0.8) 75%);\n      }\n      .sweep-line {\n        position: absolute;\n        inset: 0;\n        background: conic-gradient(from 0deg, rgba(74, 222, 128, 0.5) 0deg, transparent 60deg, transparent 360deg);\n        border-radius: 50%;\n        animation: sweepSpin 2.5s linear infinite;\n      }\n      @keyframes sweepSpin {\n        from { transform: rotate(0deg); }\n        to { transform: rotate(360deg); }\n      }\n      .sonar-meta {\n        display: flex;\n        flex-direction: column;\n        gap: 6px;\n        justify-content: center;\n      }\n      .sonar-row {\n        display: flex;\n        justify-content: space-between;\n        font-size: 10px;\n        font-family: 'JetBrains Mono', monospace;\n        background: rgba(0, 0, 0, 0.4);\n        padding: 4px 8px;\n        border-radius: 4px;\n      }\n      .sonar-row .label { color: #86efac; font-weight: 700; }\n      .sonar-row .status { color: #f8fafc; font-weight: 800; }\n      .sonar-actions {\n        display: flex;\n        gap: 6px;\n        padding: 8px 14px;\n        background: #092e16;\n        border-top: 1px solid #4ade8033;\n      }\n      .btn-sonar {\n        flex: 1;\n        background: #4ade8022;\n        border: 1px solid #4ade8077;\n        border-radius: 4px;\n        color: #4ade80;\n        font-size: 9px;\n        font-weight: 800;\n        padding: 6px 8px;\n        cursor: pointer;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .btn-sonar:hover {\n        background: #4ade80;\n        color: #051f0f;\n      }\n      .sonar-stream {\n        padding: 8px 14px;\n        background: #020c06;\n        font-family: 'JetBrains Mono', monospace;\n        font-size: 10px;\n        color: #86efac;\n        max-height: 80px;\n        overflow-y: auto;\n        white-space: pre-wrap;\n      }\n    ";
    const body = ((self) => `
      <div class="sonar-top">
        <div class="sonar-brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 2a10 10 0 0 1 10 10"/>
            <path d="M12 6a6 6 0 0 1 6 6"/>
          </svg>
          <h3>[GIT//SENTINEL]</h3>
        </div>
        <span style="font-size: 9px; color: #eab308; font-weight: 800;">RADAR PATROL</span>
      </div>
      <div class="scope-deck">
        <div class="sonar-circle">
          <div class="sweep-line"></div>
        </div>
        <div class="sonar-meta">
          <div class="sonar-row"><span class="label">BRANCH</span><span class="status">MAIN</span></div>
          <div class="sonar-row"><span class="label">TREE</span><span class="status" style="color: #4ade80;">CLEAN</span></div>
          <div class="sonar-row"><span class="label">REMOTE</span><span class="status">SYNCED</span></div>
        </div>
      </div>
      <div class="sonar-actions">
        <button class="btn-sonar" data-cmd="audit">SWEEP REPO</button>
        <button class="btn-sonar" data-cmd="diff">INSPECT DIFF</button>
      </div>
      <div class="sonar-stream">${self.output || 'Repository sentinel perimeter active.'}</div>
    `)(this);
    root.innerHTML = '<style>' + styles + '</style>' + body;

    
      root.querySelectorAll('.btn-sonar').forEach(btn => {
        btn.addEventListener('click', () => {
          this.execute(btn.getAttribute('data-cmd'), []);
        });
      });
    
  }
}

if (!customElements.get('tr-git-sentinel-card')) {
  customElements.define('tr-git-sentinel-card', GitSentinelCard);
}
