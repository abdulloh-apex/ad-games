// The game's name lives here, in one place. Change it and the whole game updates.
window.BRAND = { name: 'Rift Rush', tagline: 'ARENA SHOWDOWN' };
document.title = window.BRAND.name;
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-brand]').forEach((el) => { el.textContent = window.BRAND.name; });
  document.querySelectorAll('[data-brand-tag]').forEach((el) => { el.textContent = window.BRAND.tagline; });
});
