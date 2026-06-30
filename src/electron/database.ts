import { RGBA, system, world } from "@minecraft/server";
import DynamicDB from "../lib/dynamicDB";
import { registeredCoalGenerators } from "./machines/generators/coalGenerator";
import { registeredCables, registeredShapes } from "./electricity/cable";
import { debugDrawer, DebugLine } from "@minecraft/debug-utilities";
import { adjustCoordinates } from "./misc/utils";
import { cableToColor } from "../CONFIG";
import { registeredBatteries } from "./machines/battery";
import { registeredElectricalRefineries } from "./machines/electricalRefinery";

export let DB = null as any;

world.afterEvents.worldLoad.subscribe(() => {
  const startDate = Date.now();

  DB = new DynamicDB("electron", world);

  loadCoalGenerators();
  loadLithiumBattries();
  loadCables();
  loadElectricalRefineries();
  
  console.warn(`[Database] §aDatabase loaded in ${Date.now() - startDate}ms`);
});

system.beforeEvents.shutdown.subscribe(async () => {
  if (!DB) {
    console.warn("[Database] §cShutdown error: database not initialized...");
    return;
  }

  saveDataBase();
});

async function saveDataBase(): Promise<void> {
  DB.set("coal_generators", registeredCoalGenerators);
  DB.set("cables", registeredCables);
  DB.set("batteries", registeredBatteries);
  DB.set("electrical_refineries", registeredElectricalRefineries)

  DB.save();
  console.warn(`[Database] §aDatabase saved succesfully`);
}

system.runInterval(async () => {
  console.warn("[Database] Autosave started...");
  await saveDataBase();
}, 20 * 60 * 5);

// ---------------------------------------------------------------

function loadCoalGenerators(): void {
  const genData = DB.get("coal_generators") as RegisteredCoalGenerator[];
  if (!genData) return;

  for (const gen of genData) {
    registeredCoalGenerators.push(gen);
  }
}

function loadLithiumBattries(): void {
  const batData = DB.get("batteries") as RegisteredBattery[];
  if (!batData) return;

  for (const bat of batData) {
    registeredBatteries.push(bat);
  }
}

function loadElectricalRefineries(): void {
  const data = DB.get("electrical_refineries") as RegisteredElectricalRefinery[];
  if (!data) return;

  for (const ref of data) {
    registeredElectricalRefineries.push(ref);
  }
}

function loadCables(): void {
  const cablesData = DB.get("cables") as RegisteredCable[];
  if (!cablesData) return;

  for (const cable of cablesData) {
    if (!cable || !cable.from || !cable.to) continue;

    const dim = world.getDimension(cable.dimensionId);
    if (!dim) continue;

    const line = new DebugLine(adjustCoordinates(cable.from), adjustCoordinates(cable.to));
    line.color = cableToColor.get(cable.typeId) as RGBA;
    line.visibleTo = dim.getPlayers();

    debugDrawer.addShape(line, dim);

    registeredShapes.push(line);
    registeredCables.push(cable);
  }
}
