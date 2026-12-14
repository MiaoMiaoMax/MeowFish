/*
  MeowFish-AutoFish
  Copyright (c) 2025 MiaoMiaoMax (2025-present)

  本作品采用知识共享署名-非商业性-相同方式共享 4.0 国际许可协议进行许可。 要查看此许可证的副本，请访问
  https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans

  This work is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License. To view a copy of this license, visit
  https://creativecommons.org/licenses/by-nc-sa/4.0/
*/

/** @typedef {"success" | "failed" | "skipped"} ModuleStatus */

/**
 * 模块注册记录
 * @typedef {object} ModuleRecord
 * @property {string} name
 * @property {ModuleStatus} status
 * @property {boolean} required
 * @property {number} timestamp
 */

/** @type {Map<string, ModuleRecord>} */
const modules = new Map();

/**
 * 记录模块注册状态
 *
 * @param {string} name 模块名称
 * @param {ModuleStatus} status 注册状态
 * @param {boolean} [required=true] 是否为必要模块
 * @returns {boolean} 是否成功记录
 */
export function recordModule(name, status, required = true) {
  if (typeof name !== "string" || !name.trim()) {
    throw new TypeError("Module name must be a non-empty string.");
  }

  if (!["success", "failed", "skipped"].includes(status)) {
    throw new TypeError(`Invalid module status: ${status}`);
  }

  modules.set(name, {
    name,
    status,
    required,
    timestamp: Date.now(),
  });

  return true;
}

/**
 * 获取指定模块的注册记录
 *
 * @param {string} name
 * @returns {Readonly<ModuleRecord> | undefined}
 */
export function getModuleStatus(name) {
  const record = modules.get(name);
  return record ? Object.freeze({ ...record }) : undefined;
}

/**
 * 获取全部模块注册记录
 *
 * @returns {Readonly<ModuleRecord>[]}
 */
export function getStartupReport() {
  return [...modules.values()].map(record =>
    Object.freeze({ ...record })
  );
}

/**
 * 判断必要模块是否全部注册成功
 *
 * 可选模块失败或跳过不会阻止启动成功。
 *
 * @returns {boolean}
 */
export function isStartupSuccessful() {
  for (const module of modules.values()) {
    if (module.required && module.status !== "success") {
      return false;
    }
  }

  return true;
}

/**
 * 清空全部注册记录
 * 主要用于测试或重新初始化。
 */
export function clearStartupReport() {
  modules.clear();
}
