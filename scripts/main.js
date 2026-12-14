/*
  MeowFish-AutoFish
  Copyright (c) 2025 MiaoMiaoMax (2025-present)

  本作品采用知识共享署名-非商业性-相同方式共享 4.0 国际许可协议进行许可。 要查看此许可证的副本，请访问
  https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans

  This work is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License. To view a copy of this license, visit
  https://creativecommons.org/licenses/by-nc-sa/4.0/
*/

import { system, world } from "@minecraft/server";
import { Settings } from "./SystemSettings.js";
import {
  translations,
  BASE_LANGUAGE,
  resolveLanguageChain,
  validateTranslations,
  reportTranslationIssues,
} from "./locales/index.js";

import { warn } from "./lib/meow/Logging.js";
import { registerSettingCommand } from "./ui/SettingForm.js";
import {
  recordModule,
  getStartupReport,
  isStartupSuccessful,
} from "./lib/meow/ModuleRegistry.js";

/**
 * 记录运行期模块的注册结果。
 *
 * 注册函数约定：
 * - true：注册成功
 * - "skipped"：主动跳过
 * - 其他返回值：注册失败
 *
 * @param {object} options
 * @param {string} options.path
 * @param {string} options.register
 * @param {string} options.name
 * @param {string} options.error
 * @param {boolean} [options.required=true]
 * @param {object} meow
 */
async function registerRuntimeModule({
  path,
  register,
  name,
  error,
  required = true,
}, meow) {
  try {
    const mod = await import(path);
    const registerFn = mod[register];

    if (typeof registerFn !== "function") {
      throw new Error(`Registration function "${register}" not found.`);
    }

    const result = registerFn();

    if (result === true) {
      recordModule(name, "success", required);
      // meow.info(`${name} registered successfully.`);
      return;
    }

    if (result === "skipped") {
      recordModule(name, "skipped", required);
      // warn(`${name} registration skipped.`);
      return;
    }

    throw new Error(
      `Registration function "${register}" did not return true.`,
    );
  } catch (err) {
    recordModule(name, "failed", required);
    meow.error(error, err);
  }
}

/**
 * 输出最终模块注册报告。
 *
 * 必要模块全部成功才视为启动成功。
 */
function reportStartupResult(meow) {
  const report = getStartupReport();

  const successful = report.filter(
    module => module.status === "success",
  );

  const failed = report.filter(
    module => module.status === "failed",
  );

  const skipped = report.filter(
    module => module.status === "skipped",
  );

  meow.info(
    `Module registration report: ` +
    `${successful.length} successful, ` +
    `${failed.length} failed, ` +
    `${skipped.length} skipped.`,
  );

  if (failed.length > 0) {
    for (const module of failed) {
      meow.error(
        `Module registration failed: ${module.name}` +
        (module.required ? " (required)" : " (optional)"),
      );
    }
  }

  if (skipped.length > 0) {
    for (const module of skipped) {
      warn(`Module registration skipped: ${module.name}`);
    }
  }

  if (isStartupSuccessful()) {
    meow.info("MeowFish has successfully started!");
  } else {
    meow.error(
      "MeowFish startup completed with required module failures.",
    );
  }
}

/**
 * Startup 生命周期：
 * 注册 /meow:setting 自定义命令。
 */
system.beforeEvents.startup.subscribe(event => {
  try {
    const success = registerSettingCommand(event) === true;

    recordModule(
      "SettingCommand",
      success ? "success" : "failed",
      true,
    );
  } catch (err) {
    recordModule("SettingCommand", "failed", true);
    warn("Failed to register /meow:setting:", err);
  }
});

/**
 * WorldLoad 生命周期：
 * 初始化 MeowFish 运行期模块。
 */
world.afterEvents.worldLoad.subscribe(async () => {
  if (!Settings.auto) {
    warn("Auto-fishing feature has been disabled (Settings.auto = 0)");
    return;
  }

  let meow;

  try {
    meow = await import("./lib/index.js");
  } catch (err) {
    warn("Failed to load MeowFish library:", err);
    return;
  }

  // 缺失 key | 多余 key | 占位符不一致时，会在控制台输出警告，不会阻止启动
  reportTranslationIssues(validateTranslations());

  if (!(Settings.language in translations)) {
    // 允许 Settings.language 填 zh-HK、en-GB 这类未注册变体，自动解析到同语系语言
    const chain = resolveLanguageChain(Settings.language);
    const resolved = chain.find(l => l in translations) ?? BASE_LANGUAGE;
    meow.error(
      "Unexpected value for default language:",
      Settings.language,
      `(resolved to "${resolved}")`,
    );
    Settings.language = resolved;
  }

  const loaded = meow.loadAdminData();
  if (!loaded) {
    meow.refreshAdminKey();
  } else if (meow.isKeyUsed(meow.getCurrentKey())) {
    meow.refreshAdminKey();
  } else {
    meow.info(`Current admin key: ${meow.getCurrentKey()}`);
  }

  const modules = [
    {
      path: "./core/AutoFishingController.js",
      register: "registerAutoFishingController",
      name: "AutoFishingController",
      error: "AutoFishingController registration failed",
    },
    {
      path: "./debug/TestCommands.js",
      register: "registerTestCommands",
      name: "TestCommands",
      error: "Debug module registration failed",
      required: false,
    },
    {
      path: "./ui/SettingForm.js",
      register: "registerSettingTrigger",
      name: "SettingTrigger",
      error: "Settings UI module registration failed",
    },
    {
      path: "./ui/TipManager.js",
      register: "registerTip",
      name: "TipManager",
      error: "Tip manager module registration failed",
    },
    {
      path: "./core/FishingProcessor.js",
      register: "registerFishingProcessor",
      name: "FishingProcessor",
      error: "Core fishing processor module registration failed",
    },
  ];

  for (const module of modules) {
    await registerRuntimeModule(module, meow);
  }

  // 输出最终启动报告

  reportStartupResult(meow);
});
