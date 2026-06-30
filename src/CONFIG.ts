export const CONFIG = {
  coalGenerator: {
    maxCoalAmount: 128,
    maxCharcoalAmount: 128,
    maxBe: 5000
  },

  electricalRefinery: {
    maxUraniumAmount: 32,
    maxRefinedUraniumAmount: 32,
    maxBe: 50000,
    refineBeCost: 1000
  },

  beMeter: {
    blocks: [
      "electron:cable_connector",
      "electron:coal_generator",
      "electron:electrical_refinery",

      "electron:lithium_battery",
      "electron:lithium_battery_upgraded",
      "electron:lithium_battery_elite",
      "electron:lithium_battery_ultimate"
    ]
  }
}

export const cableToColor = new Map([
  ["electron:cable1", {red: 195, green: 195, blue: 195, alpha: 1}],
  ["electron:cable2", {red: 190, green: 155, blue: 0, alpha: 1}],
  ["electron:cable3", {red: 0, green: 159, blue: 185, alpha: 1}]
])

export const cableCapacity = new Map<string, number>([
  ["electron:cable1", 100],
  ["electron:cable2", 1000],
  ["electron:cable3", 5000]
]);

export const cableLength = new Map<string, number>([
  ["electron:cable1", 30],
  ["electron:cable2", 100],
  ["electron:cable3", 200]
]);

export const cableStep = new Map<string, number>([
  ["electron:cable1", 50],
  ["electron:cable2", 500],
  ["electron:cable3", 2500]
]);

export const batteryCapacity = new Map<string, number>([
  ["electron:lithium_battery", 50000],
  ["electron:lithium_battery_upgraded", 250000],
  ["electron:lithium_battery_elite", 2000000],
  ["electron:lithium_battery_ultimate", 10000000]
]);

export const batteryStep = new Map<string, number>([
  ["electron:lithium_battery", 100],
  ["electron:lithium_battery_upgraded", 500],
  ["electron:lithium_battery_elite", 2500],
  ["electron:lithium_battery_ultimate", 10000]
]);

export const orbTiers = [
  { id: "electron:be_orb", value: 100 },
  { id: "electron:be_orb_big", value: 900 },
  { id: "electron:be_orb_compressed", value: 8100 },
  { id: "electron:be_orb_charged", value: 72900 },
  { id: "electron:be_orb_supercharged", value: 656100 }
];

export const machineJsonFlag = new Map<string, string>([
  ["electron:coal_generator", "§e§l§e§c§t§r§o§n§0§0§1§r"],
      
  ["electron:lithium_battery", "§e§l§e§c§t§r§o§n§0§0§2§r"],
  ["electron:lithium_battery_upgraded", "§e§l§e§c§t§r§o§n§0§0§3§r"],
  ["electron:lithium_battery_elite", "§e§l§e§c§t§r§o§n§0§0§4§r"],
  ["electron:lithium_battery_ultimate", "§e§l§e§c§t§r§o§n§0§0§5§r"],

  ["electron:electrical_refinery", "§e§l§e§c§t§r§o§n§0§0§6§r"]
]);

export const machineStep = new Map<string, number>([
  ["electron:coal_generator", 100],

  ["electron:electrical_refinery", 500]
]);

export const machineMaxBe = new Map<string, number>([
  ["electron:electrical_refinery", 50000]
]);