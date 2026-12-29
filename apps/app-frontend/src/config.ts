// SPDX-FileCopyrightText: Rinth, Inc. and Modrinth contributors
// SPDX-FileCopyrightText: 2026 Axolotl Team
// SPDX-License-Identifier: GPL-3.0-only

const trimTrailingSlash = (url: string) => url.replace(/\/$/, '')

export const AxolotlBrandConfig = Object.freeze({
    productName: 'Black 启动器',
    shortProductName: 'Black',
    website: 'https://blackmc.cn/',
    repositoryUrl: 'https://github.com/BlackLimeStudio/Black',
    supportUrl: 'https://blackmc.cn/',
    discordInviteUrl: 'https://qm.qq.com/q/oK07iuvA5i',
    qqGroupNumber: 'Black 工作室',
    qqChannelUrl: 'https://blackmc.cn/',
    sponsorUrl: 'https://blackmc.cn/',
    bundleIdentifier: 'cn.blackmc.launcher',
    deepLinkScheme: 'axolotl',
    userAgent: (version: string, os: string) => `Black-Launcher/${version} (${os})`,
})

const siteUrl = trimTrailingSlash(import.meta.env.MODRINTH_URL || 'https://modrinth.com')
const officialLabrinthBaseUrl = trimTrailingSlash(
    import.meta.env.MODRINTH_API_BASE_URL || 'https://api.modrinth.com',
)

// The Modrinth API always uses the official source; Modrinth download mirror
// routing is handled by the Rust download layer.
export function getOfficialLabrinthBaseUrl() {
    return officialLabrinthBaseUrl
}

export function getLabrinthBaseUrl() {
    return officialLabrinthBaseUrl
}

export const config = {
    siteUrl,
    labrinthBaseUrl: getLabrinthBaseUrl,
}
