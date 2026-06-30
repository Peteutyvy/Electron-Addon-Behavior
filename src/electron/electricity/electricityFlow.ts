import { system } from "@minecraft/server";
import { registeredCables } from "./cable";
import { isSameLocation, shuffle } from "../misc/utils";
import { cableCapacity, cableStep } from "../../CONFIG";

system.runInterval(() => {
  electricityFlow();
}, 20);

function electricityFlow(): void {
  for (const cable of registeredCables) {
    for (const other of shuffle(registeredCables)) {
      if (other === cable) continue;

      const touches =
        isSameLocation(other.from, cable.from) ||
        isSameLocation(other.to, cable.from) ||
        isSameLocation(other.from, cable.to) ||
        isSameLocation(other.to, cable.to);

      if (!touches) continue;

      // 🔥 IMPORTANT : cable ne donne que s'il a PLUS que other
      if (cable.be <= other.be) continue;

      const otherCap = cableCapacity.get(other.typeId) ?? 0;
      const space = otherCap - other.be;
      if (space <= 0) continue;

      const step = cableStep.get(cable.typeId) ?? 0;

      const amount = Math.min(step, cable.be, space);

      cable.be -= amount;
      other.be += amount;
    }
  }
}