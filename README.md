<!-- SPDX-FileCopyrightText: 2026 Black 工作室 -->
<!-- SPDX-FileCopyrightText: Rinth, Inc. and Modrinth contributors -->
<!-- SPDX-FileCopyrightText: 2026 Axolotl Team -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<div align="center">
  <img src="./apps/app-frontend/src/assets/axolotl.png" width="128" height="128" alt="Black 启动器 Logo" />
  <h1>Black 启动器</h1>
  <p><strong>面向《我的世界》中国版玩家的第三方启动器。</strong></p>
  <p>
    <a href="https://github.com/BlackLimeStudio/Black/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-GPL_3.0-blue.svg?style=for-the-badge" alt="License" /></a>
    <a href="https://blackmc.cn/"><img src="https://img.shields.io/badge/Website-blackmc.cn-2ea44f?style=for-the-badge" alt="Website" /></a>
  </p>
</div>

---

## Black 启动器是什么

**Black 启动器** 是 **基于开源启动器 Axolotl（美西螈启动器）魔改的版本**，其上游代码源自开源项目 [Modrinth App](https://github.com/modrinth/code)。

- 上游项目：[Axolotl Launcher（美西螈启动器）](https://github.com/Axolotl-Launcher/Axolotl)
- 更上游：[Modrinth Code](https://github.com/modrinth/code)

本仓库是 Black 工作室在 Axolotl（美西螈启动器）基础上二次开发的版本，与 Modrinth 官方、Rinth, Inc. 及 Axolotl 上游团队均无隶属或背书关系。"Modrinth" 是 Rinth, Inc. 的商标。

## 主要特性

- 基于 Tauri 2 + Vue 3 + Rust 构建的 Windows 桌面启动器
- **官方市场**：Black 工作室的官方内容市场（整合包、模组、资源包、数据包、地图、光影包、投影、服务器等）
- **第三方市场**：沿用 Modrinth / CurseForge 生态的内容浏览与安装
- **作品保护**：官方市场的受保护作品使用 AES-256-GCM 加密分发，仅允许 Black 启动器在绑定实例内解密运行；实例密文保存在实例目录的 `black-protected` 文件夹
- 实例管理、账户登录、整合包安装、备份、截图、投影、联机等完整启动器功能
- 内置本地 MCP 服务器，把启动器工具能力开放给本机 AI 客户端

## 构建

环境要求：Node.js、pnpm、Rust 工具链、Tauri 2 所需的系统依赖。

```bash
pnpm install
pnpm app:build
```

开发模式：

```bash
pnpm app:dev
```

Windows 安装包由 Tauri 在 `target/release/bundle/` 下产出。

## 许可证

本项目遵循 **GPL-3.0-only** 许可证，完整条款见 [LICENSE](LICENSE)。

- 复制与分发规则见 [COPYING.md](COPYING.md)
- 许可原文见 [LICENSES](LICENSES)
- 第三方许可见 [third-party/licenses](third-party/licenses)

上游 Axolotl Launcher 与 Modrinth App 的版权归各自作者所有，详见 [COPYING.md](COPYING.md) 与源码文件头部的 SPDX 声明。

## 致谢

- [Axolotl Launcher（美西螈启动器）](https://github.com/Axolotl-Launcher/Axolotl) —— 本项目的直接上游
- [Modrinth App](https://github.com/modrinth/code) —— Axolotl 与 Black 启动器最初的上游代码库
- 所有上游贡献者与开源社区
