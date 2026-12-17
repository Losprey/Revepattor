// Respect the in-app appearance without loading account or recipe data.
try {
  const theme = JSON.parse(localStorage.getItem('appSettings') || '{}').theme;
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch (_) { /* Follow the device when storage is unavailable. */ }
