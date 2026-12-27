// Einfacher Router über den Teil hinter dem #, z. B. #/event/123
// Vorteil: funktioniert auf GitHub Pages auch beim Direktaufruf und Neuladen.
const lesen = () => (location.hash.replace(/^#\/?/, '') || 'start').split('/').map(decodeURIComponent);

export const route = $state({ teile: lesen() });

addEventListener('hashchange', () => {
  route.teile = lesen();
  scrollTo(0, 0);
});

export const gehe = (pfad) => {
  location.hash = `#/${pfad}`;
};
