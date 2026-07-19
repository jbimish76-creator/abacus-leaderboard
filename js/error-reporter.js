// Uncaught Error Reporter to catch and display any startup or runtime errors directly on the page
window.onerror = function (message, source, lineno, colno, error) {
  // Ensure document body is available before appending
  const renderError = () => {
    const errorDiv = document.createElement('div');
    errorDiv.id = 'js-runtime-error-banner';
    errorDiv.style.position = 'fixed';
    errorDiv.style.top = '0';
    errorDiv.style.left = '0';
    errorDiv.style.width = '100%';
    errorDiv.style.backgroundColor = '#ef4444';
    errorDiv.style.color = '#ffffff';
    errorDiv.style.padding = '15px';
    errorDiv.style.zIndex = '100000';
    errorDiv.style.fontFamily = 'monospace';
    errorDiv.style.fontSize = '14px';
    errorDiv.style.lineHeight = '1.4';
    errorDiv.style.whiteSpace = 'pre-wrap';
    errorDiv.style.boxShadow = '0 4px 15px rgba(0,0,0,0.5)';
    errorDiv.innerHTML = `
      <div style="max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: flex-start;">
        <div>
          <strong style="font-size: 16px;">⚠️ Uncaught JavaScript Error:</strong><br>
          <span style="opacity: 0.9;">Message: ${message}</span><br>
          <span style="opacity: 0.9;">Source: ${source} (Line: ${lineno}, Col: ${colno})</span>
          ${error && error.stack ? '<details style="margin-top: 10px; opacity: 0.85;"><summary style="cursor:pointer; font-weight:bold;">View Stack Trace</summary><pre style="margin-top: 5px; overflow-x: auto;">' + error.stack + '</pre></details>' : ''}
        </div>
        <button onclick="document.getElementById('js-runtime-error-banner').remove()" style="background: rgba(255,255,255,0.2); border: none; color: white; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-weight: bold;">Dismiss</button>
      </div>
    `;
    document.body.appendChild(errorDiv);
  };

  if (document.body) {
    renderError();
  } else {
    window.addEventListener('DOMContentLoaded', renderError);
  }
  
  return false; // let the error propagate to console as well
};

console.log('Uncaught Error Reporter loaded.');
