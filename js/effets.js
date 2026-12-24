// Effets de décor : ils vivent hors de #app, que render() réécrit.
const calme = matchMedia('(prefers-reduced-motion: reduce)');

// Bouquet de bulles qui remontent depuis un élément (créature posée, objectif atteint).
export function bulles(el, nombre) {
  if (!el || calme.matches) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < nombre; i++) {
    const b = document.createElement('i');
    const taille = 5 + Math.random() * 9;
    b.className = 'bulle';
    b.style.cssText = `left:${r.left + Math.random() * r.width}px;top:${r.top + Math.random() * r.height}px;width:${taille}px;height:${taille}px`;
    document.body.append(b);
    const [dx, dy] = [(Math.random() - 0.5) * 50, -50 - Math.random() * 80];
    b.animate(
      [
        { transform: 'scale(.3)', opacity: 0 },
        { transform: `translate(${dx * 0.3}px, ${dy * 0.3}px)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.15)`, opacity: 0 },
      ],
      { duration: 600 + Math.random() * 500, easing: 'ease-out' },
    ).onfinish = () => b.remove();
  }
}
