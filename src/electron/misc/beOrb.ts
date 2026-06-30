import { ItemStack, System, Vector3, world } from "@minecraft/server";
import { orbTiers } from "../../CONFIG";

export function dropOrbsFromBe(location: Vector3, dimensionId: string, be: number) {
  const dim = world.getDimension(dimensionId);

  let remaining = Math.floor(be);

  if (remaining < orbTiers[0].value) return;

  for (let i = orbTiers.length - 1; i >= 0; i--) {
    const tier = orbTiers[i];

    const count = Math.floor(remaining / tier.value);

    if (count > 0) {
      dim.spawnItem(new ItemStack(tier.id, count), location);
      remaining -= count * tier.value;
    }
  }
}
