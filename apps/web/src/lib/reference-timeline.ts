/**
 * Pedagogical transcription of the user's reference image, not fresh or local observations.
 * The illustration supplies month/day labels but no verified year. Relative positions do not
 * invent one. Amounts shown in the source are already rounded; no hidden precision is implied.
 */
export const referenceTimelineMeta = Object.freeze({
  status: 'ÉTUDE HISTORIQUE PUBLIÉE — transcription de l’illustration source',
  source: 'Illustration Le Web Grande Conso / a3distrib fournie au début du projet',
  year: null,
  yearNote: 'Année non documentée dans la référence fournie.',
  periodLabel: 'Du 1er juin au 30 novembre · année non documentée',
  priceScope: 'Prix moyens France selon l’illustration, déjà arrondis.',
  localStatus: 'Aucun relevé local ni collecte nouvelle : cette transcription ne prouve pas les prix actuels.',
  unitPriceNote: 'Prix au kilo calculés à partir des prix moyens illustrés et des poids de 130 g et 120 g.',
  missingValueNote: 'Une valeur absente reste inconnue ; elle ne vaut jamais zéro.',
  distributionNote: 'Niveau de diffusion (DN) repris de l’illustration ; ce n’est pas une disponibilité actuelle.',
  promotionStatus: 'unknown' as const,
  promotionNote: 'Conditions promotionnelles non renseignées dans l’illustration.',
});

export const referencePacks = Object.freeze({
  old: Object.freeze({ grams: 130, label: 'Ancien format · 130 g' }),
  new: Object.freeze({ grams: 120, label: 'Nouveau format · 120 g' }),
});

export interface ReferenceTimelinePoint {
  readonly label: string;
  /** Source month/day only; deliberately no synthetic ISO year. */
  readonly monthDay: string;
  /** Elapsed calendar days since 1 June. This interval is independent of leap years. */
  readonly dayOffset: number;
  readonly oldPriceMinor: number;
  readonly newPriceMinor: number | null;
  readonly oldDistribution: number;
  readonly newDistribution: number | null;
}

const labels = ['1 juin', '15 juin', '1 juil.', '15 juil.', '1 août', '15 août', '1 sept.', '15 sept.', '1 oct.', '15 oct.', '1 nov.', '15 nov.', '30 nov.'] as const;
const monthDays = ['06-01', '06-15', '07-01', '07-15', '08-01', '08-15', '09-01', '09-15', '10-01', '10-15', '11-01', '11-15', '11-30'] as const;
const oldPrices = [162, 162, 156, 159, 159, 158, 158, 159, 160, 153, 150, 149, 149] as const;
const newPrices = [null, null, null, null, null, null, null, null, null, null, 155, 159, 161] as const;
const oldDistribution = [70, 73, 72, 68, 72, 74, 74, 72, 68, 24, 11, 8, 6] as const;
const newDistribution = [null, null, null, null, null, null, null, null, null, null, 26, 34, 38] as const;

function dayOffset(monthDay: string): number {
  const [month, day] = monthDay.split('-').map(Number);
  // Only months from June onwards occur in this source; February and a year are unnecessary.
  const lengthsFromJune = [30, 31, 31, 30, 31, 30];
  return lengthsFromJune.slice(0, month! - 6).reduce((sum, length) => sum + length, 0) + day! - 1;
}

export const referenceTimeline: readonly ReferenceTimelinePoint[] = Object.freeze(monthDays.map((monthDay, index) => Object.freeze({
  label: labels[index]!, monthDay, dayOffset: dayOffset(monthDay),
  oldPriceMinor: oldPrices[index]!, newPriceMinor: newPrices[index]!,
  oldDistribution: oldDistribution[index]!, newDistribution: newDistribution[index]!,
})));

export type ReferenceMeasure = 'package' | 'unit' | 'distribution';
export type ReferencePack = 'old' | 'new';

/** Values for any chart view: euros per package, euros per kilo, or the source's DN value. */
export function referenceMetricValue(point: ReferenceTimelinePoint, pack: ReferencePack, measure: ReferenceMeasure): number | null {
  if (measure === 'distribution') return pack === 'old' ? point.oldDistribution : point.newDistribution;
  const minor = pack === 'old' ? point.oldPriceMinor : point.newPriceMinor;
  if (minor === null) return null;
  return measure === 'package' ? minor / 100 : minor / referencePacks[pack].grams * 10;
}

const last = referenceTimeline.at(-1)!;
const oldUnit = referenceMetricValue(last, 'old', 'unit')!;
const newUnit = referenceMetricValue(last, 'new', 'unit')!;

/** Final-date cross-format comparison, not a June-to-November temporal increase. */
export const referenceFinalComparison = Object.freeze({
  monthDay: last.monthDay,
  label: last.label,
  oldPriceMinor: last.oldPriceMinor,
  newPriceMinor: last.newPriceMinor!,
  oldUnit,
  newUnit,
  quantityChange: (referencePacks.new.grams / referencePacks.old.grams - 1) * 100,
  packageChange: (last.newPriceMinor! / last.oldPriceMinor - 1) * 100,
  unitChange: (newUnit / oldUnit - 1) * 100,
  comparisonNote: 'Comparaison des deux formats au 30 novembre dans l’illustration ; année inconnue.',
});
