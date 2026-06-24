/** Runtime configuration — overridden by env-config.js in Docker/production. */
window.RXFLOW_CONFIG = {
  API_BASE_URL: window.__ENV__?.API_BASE_URL || '/api',
};
