import { cities, retailers, stores, products, commodities } from '@foodprices/data';
import { closeDatabaseConnections, getDatabase } from '../src/index.js';

const channelMap = {
  drive: 'DRIVE',
  'retrait-pieton': 'PEDESTRIAN_PICKUP',
  'retrait-magasin': 'STORE_PICKUP',
} as const;

async function seedCatalogue(): Promise<void> {
  // Explicit invocation only. Synthetic observations and series points are never read.
  if (!process.env.DATABASE_URL_MIGRATION && !process.env.DATABASE_URL) {
    throw new Error('Définir DATABASE_URL_MIGRATION avant de préparer le catalogue candidat.');
  }
  const db = await getDatabase('migration');

  await db.$transaction(async (tx) => {
    for (const city of cities) {
      await tx.city.upsert({
        where: { id: city.id },
        update: { name: city.label, region: city.region, description: city.description },
        create: { id: city.id, name: city.label, region: city.region, description: city.description },
      });
    }
    for (const retailer of retailers) {
      await tx.retailer.upsert({
        where: { id: retailer.id },
        update: { name: retailer.name },
        create: { id: retailer.id, name: retailer.name },
      });
    }
    for (const store of stores) {
      const values = {
        retailerId: store.retailerId, externalStoreId: store.id,
        cityId: store.cityId, name: store.name, commune: store.commune,
        sourceUrl: store.sourceUrl, phase: store.phase,
      };
      await tx.store.upsert({
        where: { id: store.id },
        // Re-running the seed never resets a real qualification decision.
        update: values,
        create: { id: store.id, ...values, status: 'CANDIDATE', qualificationNote: store.addressNote ?? null },
      });
      const contextId = `${store.id}:primary`;
      await tx.salesContext.upsert({
        where: { id: contextId }, update: {},
        create: { id: contextId, contextKey: contextId, storeId: store.id, channel: channelMap[store.channel], status: 'CANDIDATE' },
      });
    }
    for (const product of products) {
      // Deliberately isolated candidate families: shared category ≠ proven equivalence.
      const familyId = `candidate:${product.id}`;
      const dimension = product.quantityUnit === 'g' ? 'MASS' : product.quantityUnit === 'ml' ? 'VOLUME' : 'COUNT';
      const candidateSpecification = {
        origin: 'editorial-candidate', verified: false,
        category: product.category, categoryLabel: product.categoryLabel,
        targetPackLabel: product.packLabel, targetQuantity: product.quantity,
        targetQuantityUnit: product.quantityUnit, pilot: product.pilot,
      };
      await tx.comparisonFamily.upsert({
        where: { id: familyId }, update: {},
        create: { id: familyId, name: product.name, dimension, criteria: { status: 'candidate', exactComparisonPending: true } },
      });
      await tx.productLine.upsert({
        where: { id: product.id },
        update: {},
        create: {
          id: product.id, slug: product.slug, familyId,
          name: product.name, brand: product.brand, mdd: product.mdd,
          retailerId: product.retailerId ?? null,
          status: 'CANDIDATE', candidateSpecification,
        },
      });
    }
    for (const commodity of commodities) {
      await tx.commoditySeries.upsert({
        where: { id: commodity.id }, update: {},
        create: {
          id: commodity.id, provider: commodity.sourceName, externalSeriesId: `candidate:${commodity.id}`,
          name: commodity.name, ingredient: commodity.name, nativeUnit: commodity.nativeUnit,
          currency: commodity.currency, frequency: commodity.frequency === 'annual' ? 'ANNUAL' : commodity.frequency === 'weekly' ? 'WEEKLY' : 'MONTHLY',
          sourceUrl: commodity.sourceUrl, qualificationStatus: 'CANDIDATE',
        },
      });
    }
  }, { maxWait: 5_000, timeout: 60_000 });

  console.info(JSON.stringify({
    seeded: 'candidate-catalogue', cities: cities.length, retailers: retailers.length,
    stores: stores.length, products: products.length, commodityMetadata: commodities.length,
    priceObservationsInserted: 0, commodityObservationsInserted: 0, qualifiedContextsCreated: 0,
  }));
}

seedCatalogue()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Échec de préparation du catalogue.');
    process.exitCode = 1;
  })
  .finally(closeDatabaseConnections);
