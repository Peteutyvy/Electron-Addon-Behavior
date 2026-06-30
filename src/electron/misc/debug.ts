import { system, world } from "@minecraft/server";
import { registeredCables } from "../electricity/cable";
import { registeredBatteries } from "../machines/battery";
import { registeredCoalGenerators } from "../machines/generators/coalGenerator";
import { DB } from "../database";

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id == "electron:log") {
    console.warn(DB.toString());
  }
  if (e.id == "electron:reset_all") {
    registeredCables.splice(0);
    registeredBatteries.splice(0);
    registeredCoalGenerators.splice(0);
  }
  if (e.id == "electron:log_all") {
    console.warn(JSON.stringify(world.getDynamicPropertyIds()));
  }
  if (e.id == "electron:clear") {
    DB.clear();
  }
})