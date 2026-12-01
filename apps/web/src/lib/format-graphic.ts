/** Two values from the user's historical illustration; not dated local observations. */
export const formatExample = Object.freeze({
  name: 'Chips cuites au four', oldGrams: 130, newGrams: 120,
  oldPriceMinor: 149, newPriceMinor: 161,
  source: 'Illustration Le Web Grande Conso partagée au début du projet',
  status: 'EXEMPLE PÉDAGOGIQUE — aucune évolution locale vérifiée',
});

export const exampleValues = Object.freeze({
  oldUnit: formatExample.oldPriceMinor / formatExample.oldGrams * 10,
  newUnit: formatExample.newPriceMinor / formatExample.newGrams * 10,
  quantityChange: (formatExample.newGrams / formatExample.oldGrams - 1) * 100,
  packageChange: (formatExample.newPriceMinor / formatExample.oldPriceMinor - 1) * 100,
  unitChange: ((formatExample.newPriceMinor / formatExample.newGrams) / (formatExample.oldPriceMinor / formatExample.oldGrams) - 1) * 100,
});

export const decimal = (value: number, digits = 2) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
export const signedPercent = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${decimal(Math.abs(value), 1)} %`;
export function escapeGraphicXml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}

/** Context-bearing export: no photos, invented observation dates or timeline. */
export function formatExampleSvg(generatedAt: string): string {
  const date = new Date(generatedAt);
  const stamp = Number.isNaN(date.getTime()) ? 'Date de création non disponible' : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(date);
  const text = (x: number, y: number, value: string, size = 22, options = '') => `<text x="${x}" y="${y}" font-size="${size}" ${options}>${escapeGraphicXml(value)}</text>`;
  const rows = [
    { label: 'QUANTITÉ', before: '130 g', after: '120 g', delta: signedPercent(exampleValues.quantityChange) },
    { label: 'PRIX DU PAQUET', before: '1,49 €', after: '1,61 €', delta: signedPercent(exampleValues.packageChange) },
    { label: 'PRIX AU KILO', before: `${decimal(exampleValues.oldUnit)} €/kg`, after: `${decimal(exampleValues.newUnit)} €/kg`, delta: signedPercent(exampleValues.unitChange) },
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1100" viewBox="0 0 1200 1100" role="img" aria-labelledby="title desc"><title id="title">${escapeGraphicXml(formatExample.name)} : comparaison pédagogique de deux formats</title><desc id="desc">${escapeGraphicXml(formatExample.status)}. 130 grammes à 1,49 euro et 120 grammes à 1,61 euro. Dates des observations non documentées.</desc><rect width="1200" height="1100" fill="#faf9f5"/><g fill="#232320" font-family="Arial, sans-serif">${text(70, 75, 'foodprices / PRIX & FORMATS', 23)}<path d="M70 105H1130" stroke="#232320" stroke-width="2"/>${text(70, 150, 'EXEMPLE PÉDAGOGIQUE', 23, 'fill="#b93e2b" font-weight="700"')}${text(70, 220, formatExample.name, 52, 'font-weight="700"')}${text(70, 265, 'Deux formats. Trois mesures.', 28)}${text(430, 340, 'ANCIEN FORMAT', 20)}${text(710, 340, 'NOUVEAU FORMAT', 20)}${text(1010, 340, 'ÉCART', 20)}${rows.map((row, i) => { const y = 405 + i * 145; return `<path d="M70 ${y - 35}H1130" stroke="#deddd6"/>${text(70, y + 20, row.label, 21)}${text(430, y + 20, row.before, 34, 'font-weight="700"')}${text(710, y + 20, row.after, 34, 'font-weight="700"')}${text(1010, y + 20, row.delta, 26, 'fill="#b93e2b" font-weight="700"')}`; }).join('')}<path d="M70 830H1130" stroke="#232320" stroke-width="2"/>${text(70, 875, 'Aucune évolution locale vérifiée. Aucune chronologie reconstituée.', 22)}${text(70, 915, 'Prix au kilo calculés à partir des prix et poids illustrés ; écarts avant arrondi.', 20)}${text(70, 955, 'Source : ' + formatExample.source, 19)}${text(70, 995, 'Dates de relevé et magasin non documentés dans cet exemple.', 19)}${text(70, 1050, 'Fiche créée le ' + stamp + ' · foodprices / changements', 19)}</g></svg>`;
}
