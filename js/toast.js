(function() {
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check_circle';
    if (type === 'error') iconName = 'error';
    
    toast.innerHTML = `
      <span class="material-symbols-outlined" style="font-size: 1.25rem;">${iconName}</span>
      <span style="flex-grow: 1;">${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Set automatic dismissal
    const dismissTimeout = setTimeout(() => {
      dismissToast(toast);
    }, 4000);
    
    // Allow manual clicking to dismiss
    toast.addEventListener('click', () => {
      clearTimeout(dismissTimeout);
      dismissToast(toast);
    });
  }

  function dismissToast(toast) {
    toast.classList.add('toast-closing');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }

  // Attach to window namespace for global access without ES Modules CORS issues
  window.AbacusToast = { showToast };
})();
