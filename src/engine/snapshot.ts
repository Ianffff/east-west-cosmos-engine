import { SCHEMA_VERSION } from '../../types/cosmos.schema';
import type { BirthInput, CosmosSnapshot, TransitQueryRange } from '../../types/cosmos.schema';
import { computePersonalCosmology } from './advisorMatrix';
import { computeMetaphysicsFusionPayload } from './fusionRules';
import { computePhysicalAstroPayload } from './transits';

export function buildCosmosSnapshot(
  input: BirthInput,
  range?: TransitQueryRange,
  referenceUtcIso?: string,
): CosmosSnapshot {
  const layer1 = computePhysicalAstroPayload(input, range);
  const effectiveReferenceUtc = referenceUtcIso ?? layer1.transits.range.startUtc;
  const layer2 = computeMetaphysicsFusionPayload(layer1, effectiveReferenceUtc);
  const layer3 = computePersonalCosmology(layer1, layer2, effectiveReferenceUtc);

  return {
    schemaVersion: SCHEMA_VERSION,
    // The reference instant anchors the deterministic snapshot timestamp.
    generatedAtUtc: new Date(effectiveReferenceUtc).toISOString(),
    layer1,
    layer2,
    layer3,
  };
}
