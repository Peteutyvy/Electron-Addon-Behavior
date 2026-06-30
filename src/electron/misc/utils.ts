import { Block, Player, Vector3, world } from "@minecraft/server";
import { getConnectedCables, registeredCables } from "../electricity/cable";
import { cableCapacity, cableStep, machineMaxBe } from "../../CONFIG";

export function isSameLocation(a: Vector3, b: Vector3) {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

export function distance(a: Vector3, b: Vector3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;

  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function sendActionBarWarning(player: Player, warnId: string, args?: string[]): void {
  player.onScreenDisplay.setActionBar({translate: warnId, with: args});
}

export function sendError(player: Player, error: string): void {
  player.sendMessage(`[§cError§r] ${error}`);
}

export function fN(value: number): string {
  if (value < 1000) {
    return value.toFixed(0);
  }

  if (value < 1_000_000) {
    return (value / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  }

  if (value < 1_000_000_000) {
    return (value / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  }

  return (value / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "B";
}

export function adjustCoordinates(loc: Vector3): Vector3 {
  return {x: loc.x + 0.5, y: loc.y + 0.2, z: loc.z + 0.5}
}

export function reverseAdjustCoordinates(loc: Vector3): Vector3 {
  return {x: Math.round(loc.x - 0.5), y: Math.round(loc.y - 0.2), z: Math.round(loc.z - 0.5)}
}

export function getKeyFromValue(obj: Record<any, any>, value: any) {
  return Object.keys(obj).find(key => obj[key] === value)
}

export function shuffle<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// pas de step
export function transferBeToCables(registeredMachines: any) {
  for (const gen of registeredMachines) {
    const genDimension = world.getDimension(gen.dimensionId);

    if (!genDimension.isChunkLoaded(gen.location)) continue;
    const block = genDimension.getBlock(gen.location);
    const connectorBlock = block?.above();
  
    if (!connectorBlock || connectorBlock.typeId !== "electron:cable_connector") continue;
  
    const connectedCables: { cable: RegisteredCable, index: number }[] = [];
  
    for (let i = 0; i < registeredCables.length; i++) {
      const cable = registeredCables[i];
      const loc = connectorBlock.location;
  
      if (
        cable.dimensionId === gen.dimensionId &&
        (isSameLocation(loc, cable.from) || isSameLocation(loc, cable.to))
      ) {
        connectedCables.push({ cable, index: i });
      }
    }
  
    if (connectedCables.length === 0) continue;
  
    const energyPerCable = Math.floor(gen.be / connectedCables.length);
    if (energyPerCable <= 0) continue;
  
    for (const { cable, index } of connectedCables) {
      const maxBe = cableCapacity.get(cable.typeId) ?? 0;
      const space = maxBe - cable.be;
      const amount = Math.min(space, energyPerCable);
  
      registeredCables[index].be += amount;
  
      gen.be -= amount;
  
      if (gen.be <= 0) break;
    }
  }
}

// step: oui
export function transferBeToMachine(registeredMachines: any) {
  for (const machine of registeredMachines) {
    const blockDimension = world.getDimension(machine.dimensionId);
    if (!blockDimension.isChunkLoaded(machine.location)) continue;
    const block = blockDimension.getBlock(machine.location);
    if (!block) continue;
    const aboveBlock = block.above();
    if (!aboveBlock || aboveBlock.typeId !== "electron:cable_connector") continue;

    const connectedCables = getConnectedCables(aboveBlock.location, machine.dimensionId);

    for (const cable of connectedCables) {
      const cap = machineMaxBe.get(machine.typeId)!;
      const space = cap - machine.be;
      const step = cableStep.get(cable.typeId)!;

      if (cable.be <= 0) continue;
      if (space <= 0) continue;

      const amount = Math.min(step, space, cable.be);

      cable.be -= amount;
      machine.be += amount;
    }
  }
}

export function verifyMachineValid(machine: any, deleteFunction: Function): boolean {
  const machineDimension = world.getDimension(machine.dimensionId);
  if (!machineDimension.isChunkLoaded(machine.location)) return true;
  const block = machineDimension.getBlock(machine.location);

  if (!block) return true;
  if (block.isAir) {
    deleteFunction(machine.location, machine.dimensionId);
    return true;
  }

  return false
}