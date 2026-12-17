const BOARD_THEMES = {
  classic: { light: '#eeeed2', dark: '#769656', label: 'Classic Green' },
  wood:    { light: '#f0d9b5', dark: '#b58863', label: 'Wooden' },
  ocean:   { light: '#dee3e6', dark: '#8ca2ad', label: 'Ocean Blue' },
  slate:   { light: '#cbd5e1', dark: '#475569', label: 'Dark Slate' },
  royal:   { light: '#f3e8ff', dark: '#7e22ce', label: 'Royal Purple' }
};

let currentTheme = localStorage.getItem('ck_theme') || 'classic';

function applyBoardTheme(themeKey) {
  const theme = BOARD_THEMES[themeKey] || BOARD_THEMES.classic;
  currentTheme = themeKey;
  localStorage.setItem('ck_theme', currentTheme);

  const root = document.documentElement;
  root.style.setProperty('--light-sq', theme.light);
  root.style.setProperty('--dark-sq', theme.dark);

  const selectEl = document.getElementById('theme-select');
  if (selectEl) selectEl.value = currentTheme;
}

document.addEventListener('DOMContentLoaded', () => {
  applyBoardTheme(currentTheme);
});