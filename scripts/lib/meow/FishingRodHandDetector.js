/*
  MeowFish-AutoFish
  Copyright (c) 2025 MiaoMiaoMax (2025-present)

  本作品采用知识共享署名-非商业性-相同方式共享 4.0 国际许可协议进行许可。 要查看此许可证的副本，请访问
  https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans

  This work is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License. To view a copy of this license, visit
  https://creativecommons.org/licenses/by-nc-sa/4.0/
*/

import * as mc from "@minecraft/server";

const FISHING_ROD_TYPE = "minecraft:fishing_rod";

/**
 * 标准化动态属性值
 * @param {*} value
 */
function normalizePropertyValue(value) {
  if (
    value &&
    typeof value === "object" &&
    "x" in value &&
    "y" in value &&
    "z" in value
  ) {
    return [value.x, value.y, value.z];
  }

  return value;
}

/**
 * 头部比较：低成本字段，用于快速否定。
 *
 * 逐字段短路比较，不构造中间字符串。只覆盖读取成本极低的字段；
 * 较贵字段（lore / enchantments / dynamicProperties / canDestroy /
 * canPlaceOn）交给扩展指纹，二者字段互不重叠。
 *
 * @param {mc.ItemStack | undefined} a
 * @param {mc.ItemStack | undefined} b
 * @returns {boolean} 头部是否一致
 */
function headerEqual(a, b) {
  if (!a || !b) return false;
  if (a.typeId !== b.typeId) return false;
  if (a.amount !== b.amount) return false;
  if ((a.nameTag ?? null) !== (b.nameTag ?? null)) return false;
  if (a.keepOnDeath !== b.keepOnDeath) return false;
  if (a.lockMode !== b.lockMode) return false;

  const durA = a.getComponent("minecraft:durability");
  const durB = b.getComponent("minecraft:durability");
  if (!!durA !== !!durB) return false;
  if (
    durA &&
    (durA.damage !== durB.damage ||
      durA.maxDurability !== durB.maxDurability)
  ) {
    return false;
  }

  return true;
}

/**
 * 扩展指纹：较贵字段的规范化序列化，只在头部一致时才需要计算。
 * 与头部比较的字段互不重叠。
 *
 * @param {mc.ItemStack} item
 * @returns {string | undefined}
 */
function getExtendedFingerprint(item) {
  if (!item) return undefined;

  const enchantable = item.getComponent("minecraft:enchantable");

  const enchantments = (enchantable?.getEnchantments() ?? [])
    .map(enchantment => ({
      id: enchantment.type.id,
      level: enchantment.level,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const dynamicProperties = item
    .getDynamicPropertyIds()
    .sort()
    .map(id => [id, normalizePropertyValue(item.getDynamicProperty(id))]);

  return JSON.stringify({
    lore: item.getLore(),
    enchantments,
    dynamicProperties,
    canDestroy: [...item.getCanDestroy()].sort(),
    canPlaceOn: [...item.getCanPlaceOn()].sort(),
  });
}

/**
 * 获取玩家使用钓鱼竿的主副手位置
 *
 * 主副手同时匹配时优先主手。
 *
 * @param {mc.Player} player
 * @param {mc.ItemStack} usedItem
 * @returns {mc.EquipmentSlot | "unknown"}
 */
export function detectFishingRodHand(player, usedItem) {
  if (!player?.isValid || usedItem?.typeId !== FISHING_ROD_TYPE) {
    return "unknown";
  }

  try {
    const equippable = player.getComponent("minecraft:equippable");
    if (!equippable) return "unknown";

    // usedItem 的扩展指纹惰性缓存：主手头部匹配但扩展不匹配时，
    // 副手比较可复用，避免重复采集附魔/动态属性/Lore。
    let usedExtended;
    const getUsedExtended = () =>
      (usedExtended ??= getExtendedFingerprint(usedItem));

    const matches = candidate => {
      if (!headerEqual(usedItem, candidate)) return false;
      return getExtendedFingerprint(candidate) === getUsedExtended();
    };

    const mainItem = equippable.getEquipment(mc.EquipmentSlot.Mainhand);
    if (matches(mainItem)) return mc.EquipmentSlot.Mainhand;

    const offItem = equippable.getEquipment(mc.EquipmentSlot.Offhand);
    if (matches(offItem)) return mc.EquipmentSlot.Offhand;

    return "unknown";
  } catch {
    return "unknown";
  }
}
