/** Browser-tab icon: a plain Trump 21 card (the 21 in wine on ivory), drawn in canvas. */
export function setFavicon() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  if (!g) return;
  g.fillStyle = '#f6efe0';
  g.strokeStyle = '#c9a35a';
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(10, 4, 44, 56, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#7a1129';
  g.font = '700 26px "Cinzel", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('21', 32, 33);
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = cv.toDataURL('image/png');
}
