export type SpotlightResource = 'stamina' | 'fear' | 'skill' | 'luck';

export type ResourceSnapshot = {
  stamina: number;
  maxStamina?: number;
  fear: number;
  skill: number;
  maxSkill?: number;
  luck: number;
};

export type ResourceSpotlightEvent = {
  id: string;
  resource: SpotlightResource;
  before: number;
  after: number;
  max: number;
  cause: string;
};

export type ResourceSpotlightBatch = {
  id: string;
  events: ResourceSpotlightEvent[];
};

const RESOURCE_ORDER: SpotlightResource[] = ['stamina', 'fear', 'skill', 'luck'];

export function collectResourceSpotlights(
  previous: ResourceSnapshot,
  next: ResourceSnapshot,
  causeFor: (resource: SpotlightResource) => string,
  batchId: string,
): ResourceSpotlightEvent[] {
  return RESOURCE_ORDER.flatMap((resource, index) => {
    const before = previous[resource];
    const after = next[resource];
    if (before === after) return [];

    const configuredMax = resource === 'stamina' ? next.maxStamina ?? previous.maxStamina ?? 25
      : resource === 'skill' ? next.maxSkill ?? previous.maxSkill ?? 10
        : resource === 'fear' ? 10 : 10;
    const max = Math.max(configuredMax, before, after);
    return [{
      id: `${batchId}-${index}`,
      resource,
      before,
      after,
      max,
      cause: causeFor(resource),
    }];
  });
}

export function formatResourceDelta(delta: number): string {
  return `${delta > 0 ? '+' : '−'}${Math.abs(delta)}`;
}
