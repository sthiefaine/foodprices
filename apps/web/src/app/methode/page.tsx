import type { Metadata } from 'next';
import Link from 'next/link';
import { cities } from '@foodprices/data';
import { PageHeading } from '@/components/ui';

export const metadata: Metadata = { title: 'Sources et méthode' };

export default async function MethodPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const requestedCity = Array.isArray(query.ville) ? query.ville[0] : query.ville;
  const city = cities.find(item => item.id === requestedCity)?.id ?? 'montpellier';
  return <div className="prose">
    <PageHeading eyebrow="Sources et méthode" title="Des prix observés, des comparaisons explicites." description="La date, le magasin et l’unité restent associés à chaque montant." />
    <section className="panel"><h2>Les deux sources du site</h2><p><a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Food Facts</a> fournit les fiches et les photos des produits. La quantité et la composition décrivent la fiche actuelle. Les photos sont sous licence <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA</a>.</p><p><a href="https://prices.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Prices</a> fournit les observations datées et localisées. Les données sont sous <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL</a>. Les liens de chaque relevé permettent d’en consulter la source et la preuve lorsqu’elle existe.</p></section>
    <section className="panel"><h2>Des unités déclarées, pas reconstituées</h2><p>Sur les cartes de l’accueil, le prix au kilo est sélectionné par défaut pour les aliments solides ; le prix au litre pour les boissons. Un montant n’est affiché sur cette base que si le relevé l’indique. Les relevés au paquet et les bases inconnues restent consultables séparément.</p><p>La quantité actuelle d’une fiche ne sert jamais à recalculer le prix au kilo d’un ancien achat. Aucune conversion implicite n’est faite entre kilogrammes et litres.</p></section>
    <section className="panel"><h2>Comparer deux observations</h2><p>Les cartes comparent la même référence, dans un même magasin, sur une même base de prix. Elles exigent deux dates distinctes et des montants non contradictoires aux bornes. Aucun pourcentage n’est calculé sur des promotions dont les conditions sont inconnues.</p><p>Le format historique reste non confirmé. Deux relevés ne constituent pas une surveillance continue et ne permettent pas de conclure à un changement de quantité. Un prix ancien ne garantit ni le prix ni le stock aujourd’hui.</p></section>
    <section className="panel"><h2>La ville et la couverture</h2><p>Montpellier, Paris, Lyon, Bordeaux et Lille : les requêtes utilisent un rayon de 20 km autour du centre de la ville choisie. La commune du magasin reste affichée. La sélection est contributive, bornée à la dernière année et à trois pages de douze observations par historique. Les limites et la date de consultation sont précisées sur les fiches.</p><p>Une source indisponible ou une recherche vide ne produit jamais de prix inventé. Les périodes sans relevé restent inconnues.</p></section>
    <section className="panel"><h2>Le dossier historique Lay’s</h2><p>Cette carte nationale, identifiée comme étude publiée, reprend les prix moyens et les formats de l’illustration <a href="https://www.olivierdauvers.fr/2026/11/30/vers-le-retour-de-la-shrinkflation-lexemple-de-lays/" target="_blank" rel="noopener noreferrer">Le Web Grande Conso / Éditions Dauvers · a3distrib</a>. Les deux photographies sont des extraits de cette illustration. Les dates de la série ne précisent pas d’année ; aucune année d’observation n’est ajoutée.</p><p>Dans cette seule étude, les prix au kilo sont calculés avec les poids 130 g et 120 g indiqués dans la source. Il ne s’agit pas de relevés locaux ni de prix actuels. Les conditions promotionnelles ne sont pas documentées.</p></section>
    <Link className="button button-primary" href={`/explorer?ville=${city}`} prefetch={false}>Rechercher un produit</Link>
  </div>;
}
