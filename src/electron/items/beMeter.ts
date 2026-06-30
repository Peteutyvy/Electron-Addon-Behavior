import { EquipmentSlot, Player, system, world } from "@minecraft/server";
import { getConnectedCables } from "../electricity/cable";
import { distance } from "../misc/utils";
import { batteryCapacity, cableCapacity, CONFIG } from "../../CONFIG";
import { getCoalGenerator } from "../machines/generators/coalGenerator";
import { getBattery } from "../machines/battery";
import { getElectricalRefinery } from "../machines/electricalRefinery";

system.beforeEvents.startup.subscribe(initEvent => {
  initEvent.itemComponentRegistry.registerCustomComponent('electron:be_meter', {
    onUseOn(e) {
      // const player = e.source as Player;
      // const block = e.block;
      // const connectedCables = getConnectedCables(block.location, block.dimension.id);

      // const totalBeCount = connectedCables.map(c => c.be).reduce((sum, n) => sum + n, 0);
      
      // player.sendMessage(`BE meter:\nCourant stocké: ${fN(totalBeCount)} BE\nCables liés: ${connectedCables.length}`);
    }
  })
});

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const equippable = player.getComponent("minecraft:equippable");
    const handItem = equippable?.getEquipment(EquipmentSlot.Mainhand);
    const helmetItem = equippable?.getEquipment(EquipmentSlot.Head);

    if (handItem?.typeId == "electron:be_meter") {
      showInfo(player);
      continue;
    }

    if (helmetItem?.typeId == "electron:be_helmet") {
      showInfo(player);
      continue;
    }
  }
}, 5)

function showInfo(player: Player): void {
  const blockView = player.getBlockFromViewDirection({includeTypes: CONFIG.beMeter.blocks});
  if (!blockView || distance(blockView.block?.location, player.getHeadLocation()) > 6) {
    player.onScreenDisplay.setTitle({rawtext: [{text: "electron:be_meter"}, {translate: "electron.item.be_meter.warn.no_data"}]});
    return;
  }
  const block = blockView.block;
  const id = block.typeId;
  const location = block.location;
  const dimensionId = block.dimension.id;
  const aboveBlock = block.above();

  let be = 0;
  let maxBe = 0;
  let connectedCablesAmount = 0;

  if (id === "electron:cable_connector") {
    const connectedCables = getConnectedCables(location, dimensionId);

    be = connectedCables.map(c => c.be).reduce((sum, be) => sum + be, 0);
    maxBe = connectedCables.map(c => cableCapacity.get(c.typeId) as number).reduce((sum, be) => sum + be, 0);
    connectedCablesAmount = connectedCables.length;
  } else if (id === "electron:coal_generator") {
    const coalGenerator = getCoalGenerator(location, dimensionId);
    if (!coalGenerator) return;

    be = coalGenerator.be;
    maxBe = CONFIG.coalGenerator.maxBe;
    if (aboveBlock) connectedCablesAmount = getConnectedCables(aboveBlock.location, aboveBlock.dimension.id).length;
  } else if (id.startsWith("electron:lithium_battery")) {
    const battery = getBattery(location, dimensionId);
    if (!battery) return;

    be = battery.be;
    maxBe = batteryCapacity.get(battery.typeId) as number;
    if (aboveBlock) connectedCablesAmount = getConnectedCables(aboveBlock.location, aboveBlock.dimension.id).length;
  } else if (id === "electron:electrical_refinery") {
    const refinery = getElectricalRefinery(location, dimensionId);
    if (!refinery) return;

    be = refinery.be;
    maxBe = CONFIG.electricalRefinery.maxBe;
    if (aboveBlock) connectedCablesAmount = getConnectedCables(aboveBlock.location, aboveBlock.dimension.id).length;
  }

  let percentage = ((be / maxBe) * 100);
  if (isNaN(percentage)) percentage = 0;
  
  player.onScreenDisplay.setTitle({rawtext: [
    {text: "electron:be_meter§l"},
    {translate: block.localizationKey},
    {text: `\n§rBE: ${be}/${maxBe} (${percentage.toFixed(1)}%)\n`},
    {translate: "electron.item.be_meter.display.cables_connected_amount"},
    {text: ` ${connectedCablesAmount}`}
  ]});

  player.onScreenDisplay.updateSubtitle({text: `textures/preview/${id.replace("electron:", "")}`});
}