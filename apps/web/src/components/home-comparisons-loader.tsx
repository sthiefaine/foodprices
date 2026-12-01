import type { CitySlug } from '@foodprices/data';
import { getHomeComparisons } from '@/lib/home-comparisons';
import { HomeComparisons } from './home-comparisons';

export async function HomeComparisonsLoader({ city, cityLabel }: { city: CitySlug; cityLabel: string }) {
  const cards = await getHomeComparisons(city);
  return <HomeComparisons key={city} cards={cards} city={city} cityLabel={cityLabel} />;
}
