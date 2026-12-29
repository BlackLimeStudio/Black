<!-- SPDX-FileCopyrightText: 2026 Black 工作室 -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import {
    ChevronDownIcon,
    ExternalIcon,
    HeartHandshakeIcon,
    InfoIcon,
    ScaleIcon,
    UsersIcon,
} from '@modrinth/assets'
import { Avatar, Button, defineMessages, useVIntl } from '@modrinth/ui'
import { getVersion } from '@tauri-apps/api/app'
import { openUrl } from '@tauri-apps/plugin-opener'
import { inject, onScopeDispose, onMounted, ref } from 'vue'

import blackLogo from '@/assets/axolotl.png'
import AfdianIcon from '@/assets/external/afdian.png'
import EasterEggContributorsModal from '@/components/ui/easteregg/EasterEggContributorsModal.vue'
import EasterEggGameModal from '@/components/ui/easteregg/EasterEggGameModal.vue'
import { AxolotlBrandConfig } from '@/config'
import { contributors } from '@/data/about'

import SettingsSection from './SettingsSection.vue'

const { formatMessage } = useVIntl()
const version = ref('')
const replayOobe = inject<() => void>('replayOobe')

const upstreamRepositoryUrl = 'https://github.com/Axolotl-Launcher/Axolotl'
const modrinthSourceUrl = 'https://github.com/modrinth/code'
const licenseUrl = `${AxolotlBrandConfig.repositoryUrl}/blob/main/LICENSE`
const copyingUrl = `${AxolotlBrandConfig.repositoryUrl}/blob/main/COPYING.md`
const thirdPartyLicensesUrl = `${AxolotlBrandConfig.repositoryUrl}/tree/main/third-party/licenses`

// 所有外链都用系统默认浏览器打开，避免在启动器内嵌页面里跳转
function openExternal(url: string) {
    void openUrl(url).catch(() => {
        window.open(url, '_blank')
    })
}

onMounted(() => {
    void getVersion()
        .then((resolved) => {
            version.value = resolved
        })
        .catch(() => {
            // keep empty version string; do not fail the settings category
        })
})

const gameModal = ref<InstanceType<typeof EasterEggGameModal> | null>(null)
const contributorsModal = ref<InstanceType<typeof EasterEggContributorsModal> | null>(null)

let typedBuffer = ''
const secretCodes = ['cyf112233', 'cxkcxkckx']

const konamiSequence = [
    'ArrowUp',
    'ArrowUp',
    'ArrowDown',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ArrowLeft',
    'ArrowRight',
    'KeyB',
    'KeyA',
]
let konamiIndex = 0

function handleEasterEggKeydown(event: KeyboardEvent) {
    typedBuffer = (typedBuffer + event.key).toLowerCase()
    const maxCodeLen = Math.max(...secretCodes.map((c) => c.length))
    if (typedBuffer.length > maxCodeLen) {
        typedBuffer = typedBuffer.slice(-maxCodeLen)
    }
    if (secretCodes.some((code) => typedBuffer.endsWith(code))) {
        typedBuffer = ''
        gameModal.value?.show()
        return
    }

    const expected = konamiSequence[konamiIndex]
    if (event.code === expected) {
        konamiIndex++
        if (konamiIndex === konamiSequence.length) {
            konamiIndex = 0
            contributorsModal.value?.show()
        }
    } else {
        konamiIndex = event.code === konamiSequence[0] ? 1 : 0
    }
}

function onEasterEggOpenGame() {
    gameModal.value?.show()
}

document.addEventListener('keydown', handleEasterEggKeydown)
onScopeDispose(() => document.removeEventListener('keydown', handleEasterEggKeydown))

const messages = defineMessages({
    productTitle: {
        id: 'app.settings.about.product-title',
        defaultMessage: 'About {productName}',
    },
    productDescription: {
        id: 'app.settings.about.description',
        defaultMessage: 'Your last launcher.',
    },
    version: {
        id: 'app.settings.about.version',
        defaultMessage: 'Version {version}',
    },
    replayOobe: {
        id: 'app.settings.about.replay-oobe',
        defaultMessage: 'Run first-time setup again',
    },
    developmentTeam: {
        id: 'app.settings.about.development-team',
        defaultMessage: '开发组',
    },
    noTeam: {
        id: 'app.settings.about.no-team',
        defaultMessage: '目前无开发组',
    },
    launcherNote: {
        id: 'app.settings.about.launcher-note',
        defaultMessage: '关于启动器说明',
    },
    launcherNoteText: {
        id: 'app.settings.about.launcher-note-text',
        defaultMessage:
            'Black 启动器 是基于开源启动器 Axolotl（美西螈启动器）魔改的版本，遵循 GPL-3.0 许可证开源发布。源码托管在 GitHub，点击下方链接会用系统默认浏览器打开。',
    },
    blackSource: {
        id: 'app.settings.about.black-source',
        defaultMessage: 'Black 启动器 GitHub 仓库',
    },
    axolotlSource: {
        id: 'app.settings.about.axolotl-source',
        defaultMessage: 'Axolotl（美西螈启动器）上游仓库',
    },
    communitySupport: {
        id: 'app.settings.about.community-support',
        defaultMessage: '赞赏支持',
    },
    afdian: {
        id: 'app.settings.about.afdian',
        defaultMessage: '在爱发电赞赏',
    },
    afdianDescription: {
        id: 'app.settings.about.afdian-description',
        defaultMessage: '支持项目持续开发',
    },
    licenseAttribution: {
        id: 'app.settings.about.license-attribution',
        defaultMessage: 'License & attribution',
    },
    attribution: {
        id: 'app.settings.about.attribution',
        defaultMessage:
            'Black Launcher is a modified version of the open-source Axolotl (美西螈启动器) launcher, whose upstream codebase originates from Modrinth.',
    },
    notAffiliated: {
        id: 'app.settings.about.not-affiliated',
        defaultMessage:
            'Modrinth is a trademark of Rinth, Inc. Black Launcher is not affiliated with or endorsed by Rinth, Inc.',
    },
    originalSource: {
        id: 'app.settings.about.original-source',
        defaultMessage: 'Original Modrinth source',
    },
    projectLicense: {
        id: 'app.settings.about.project-license',
        defaultMessage: 'Project license (GPL-3.0)',
    },
    copyingGuidelines: {
        id: 'app.settings.about.copying-guidelines',
        defaultMessage: 'Copying guidelines',
    },
    thirdPartyLicenses: {
        id: 'app.settings.about.third-party-licenses',
        defaultMessage: 'Third-party licenses',
    },
    contributors: {
        id: 'app.settings.about.contributors',
        defaultMessage: 'Contributors',
    },
    contributorsCount: {
        id: 'app.settings.about.contributors-count',
        defaultMessage: '{count, plural, one {# contributor} other {# contributors}}',
    },
})
</script>

<template>
    <div class="about-page flex flex-col gap-6">
        <!-- 品牌横幅：不再使用美西螈 3D 场景，改用 Black 自己的标识 -->
        <section id="settings-target-about-product" tabindex="-1" class="about-panel">
            <div class="black-about-hero relative flex h-56 w-full items-center justify-center overflow-hidden rounded-xl">
                <div class="hero-ring hero-ring-a" aria-hidden="true" />
                <div class="hero-ring hero-ring-b" aria-hidden="true" />
                <img :src="blackLogo" alt="Black" class="hero-logo relative" />
            </div>
            <div class="min-w-0 text-center mt-4">
                <h2 class="m-0 text-xl font-semibold text-[var(--color-text-primary)]">
                    {{
                        formatMessage(messages.productTitle, {
                            productName: AxolotlBrandConfig.productName,
                        })
                    }}
                </h2>
                <p class="m-0 mt-1 text-[var(--color-text-tertiary)]">
                    {{ formatMessage(messages.version, { version }) }}
                </p>
            </div>
            <p class="m-0 mt-3 text-center text-[var(--color-text-default)]">
                {{ formatMessage(messages.productDescription) }}
            </p>
        </section>

        <SettingsSection>
            <template #header>
                <h3
                    class="m-0 flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"
                >
                    <InfoIcon class="size-5 text-[var(--color-text-tertiary)]" />
                    {{ formatMessage(messages.launcherNote) }}
                </h3>
            </template>
            <div class="flex flex-col gap-3 p-4">
                <p class="m-0 text-[var(--color-text-default)]">
                    {{ formatMessage(messages.launcherNoteText) }}
                </p>
                <div class="mt-1 flex flex-wrap gap-2">
                    <a
                        :href="AxolotlBrandConfig.repositoryUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 rounded-lg bg-surface-4 px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-surface-5"
                        @click.prevent="openExternal(AxolotlBrandConfig.repositoryUrl)"
                    >
                        {{ formatMessage(messages.blackSource) }}
                        <ExternalIcon class="size-4 text-[var(--color-text-tertiary)]" />
                    </a>
                    <a
                        :href="upstreamRepositoryUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 rounded-lg bg-surface-4 px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-surface-5"
                        @click.prevent="openExternal(upstreamRepositoryUrl)"
                    >
                        {{ formatMessage(messages.axolotlSource) }}
                        <ExternalIcon class="size-4 text-[var(--color-text-tertiary)]" />
                    </a>
                </div>
            </div>
        </SettingsSection>

        <SettingsSection>
            <template #header>
                <h3
                    class="m-0 flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"
                >
                    <UsersIcon class="size-5 text-[var(--color-text-tertiary)]" />
                    {{ formatMessage(messages.developmentTeam) }}
                </h3>
            </template>
            <div class="p-4">
                <p class="m-0 text-[var(--color-text-secondary)]">
                    {{ formatMessage(messages.noTeam) }}
                </p>
            </div>
        </SettingsSection>

        <SettingsSection>
            <template #header>
                <h3
                    class="m-0 flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"
                >
                    <HeartHandshakeIcon class="size-5 text-[var(--color-text-tertiary)]" />
                    {{ formatMessage(messages.communitySupport) }}
                </h3>
            </template>
            <div class="grid gap-3 p-4">
                <a
                    :href="AxolotlBrandConfig.sponsorUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex min-w-0 items-center gap-3 rounded-xl bg-surface-4 p-4 transition-colors hover:bg-surface-5"
                    @click.prevent="openExternal(AxolotlBrandConfig.sponsorUrl)"
                >
                    <span
                        class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2"
                    >
                        <img :src="AfdianIcon" alt="" class="size-7 object-contain" />
                    </span>
                    <span class="min-w-0 flex-1">
                        <span class="block font-semibold text-[var(--color-text-primary)]">
                            {{ formatMessage(messages.afdian) }}
                        </span>
                        <span class="block text-sm text-[var(--color-text-tertiary)]">
                            {{ formatMessage(messages.afdianDescription) }}
                        </span>
                    </span>
                    <ExternalIcon class="size-5 shrink-0 text-[var(--color-text-tertiary)]" />
                </a>
            </div>
        </SettingsSection>

        <SettingsSection>
            <template #header>
                <h3
                    class="m-0 flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"
                >
                    <ScaleIcon class="size-5 text-[var(--color-text-tertiary)]" />
                    {{ formatMessage(messages.licenseAttribution) }}
                </h3>
            </template>
            <div class="flex flex-col gap-3 p-4">
                <p class="m-0 text-[var(--color-text-default)]">
                    {{ formatMessage(messages.attribution) }}
                </p>
                <p class="m-0 mt-2 text-sm text-[var(--color-text-tertiary)]">
                    {{ formatMessage(messages.notAffiliated) }}
                </p>
                <div class="mt-3 flex flex-wrap gap-2">
                    <a
                        :href="licenseUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 rounded-lg bg-surface-4 px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-surface-5"
                        @click.prevent="openExternal(licenseUrl)"
                    >
                        {{ formatMessage(messages.projectLicense) }}
                        <ExternalIcon class="size-4 text-[var(--color-text-tertiary)]" />
                    </a>
                    <a
                        :href="copyingUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 rounded-lg bg-surface-4 px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-surface-5"
                        @click.prevent="openExternal(copyingUrl)"
                    >
                        {{ formatMessage(messages.copyingGuidelines) }}
                        <ExternalIcon class="size-4 text-[var(--color-text-tertiary)]" />
                    </a>
                    <a
                        :href="thirdPartyLicensesUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 rounded-lg bg-surface-4 px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-surface-5"
                        @click.prevent="openExternal(thirdPartyLicensesUrl)"
                    >
                        {{ formatMessage(messages.thirdPartyLicenses) }}
                        <ExternalIcon class="size-4 text-[var(--color-text-tertiary)]" />
                    </a>
                    <a
                        :href="modrinthSourceUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 rounded-lg bg-surface-4 px-3 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-surface-5"
                        @click.prevent="openExternal(modrinthSourceUrl)"
                    >
                        {{ formatMessage(messages.originalSource) }}
                        <ExternalIcon class="size-4 text-[var(--color-text-tertiary)]" />
                    </a>
                </div>
            </div>
        </SettingsSection>

        <details class="group pt-4 about-settings-details">
            <summary
                class="flex cursor-pointer list-none items-center gap-2 text-base font-semibold text-[var(--color-text-primary)] [&::-webkit-details-marker]:hidden"
            >
                <UsersIcon class="size-5 text-[var(--color-text-tertiary)]" />
                <span>{{ formatMessage(messages.contributors) }}</span>
                <span
                    class="rounded-full bg-surface-4 px-2 py-0.5 text-xs text-[var(--color-text-tertiary)]"
                >
                    {{ formatMessage(messages.contributorsCount, { count: contributors.length }) }}
                </span>
                <ChevronDownIcon
                    class="ml-auto size-5 text-[var(--color-text-tertiary)] transition-transform group-open:rotate-180"
                />
            </summary>
            <div class="mt-3 flex flex-wrap gap-2">
                <a
                    v-for="contributor in contributors"
                    :key="contributor.name"
                    :href="contributor.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex min-w-0 items-center gap-1.5 rounded-full bg-surface-4 py-1 pl-1 pr-2.5 transition-colors hover:bg-surface-5"
                >
                    <Avatar
                        :src="contributor.avatarUrl"
                        :alt="contributor.name"
                        size="1.5rem"
                        circle
                        no-shadow
                        loading="lazy"
                    />
                    <span class="truncate text-sm text-[var(--color-text-default)]">{{
                        contributor.name
                    }}</span>
                </a>
            </div>
        </details>

        <div id="settings-target-about-replay-oobe" tabindex="-1" class="flex flex-wrap gap-2">
            <Button type="base" @click="replayOobe?.()">
                {{ formatMessage(messages.replayOobe) }}
            </Button>
        </div>
    </div>

    <EasterEggGameModal ref="gameModal" />
    <EasterEggContributorsModal ref="contributorsModal" @open-game="onEasterEggOpenGame" />
</template>

<style scoped>
.about-settings-details {
    border-top: 1px solid
        var(--settings-divider, color-mix(in srgb, var(--surface-4) 55%, transparent));
}

.about-panel {
    padding: 1.25rem;
    border: 1px solid var(--surface-4);
    border-radius: var(--radius-md);
    background: var(--surface-3);
}

.black-about-hero {
    background:
        radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, var(--color-brand) 36%, transparent), transparent 62%),
        linear-gradient(160deg, var(--surface-4), var(--surface-2));
}

.hero-logo {
    width: 6.5rem;
    height: 6.5rem;
    border-radius: 1.5rem;
    object-fit: contain;
    filter: drop-shadow(0 12px 28px rgba(0, 0, 0, 0.28));
}

.hero-ring {
    position: absolute;
    border: 1px solid color-mix(in srgb, var(--color-brand) 42%, transparent);
    border-radius: 9999px;
    opacity: 0.65;
}

.hero-ring-a {
    width: 13rem;
    height: 13rem;
    animation: hero-pulse 5s ease-in-out infinite;
}

.hero-ring-b {
    width: 19rem;
    height: 19rem;
    opacity: 0.32;
    animation: hero-pulse 5s ease-in-out 1.2s infinite;
}

@keyframes hero-pulse {
    0%,
    100% {
        transform: scale(1);
        opacity: 0.5;
    }
    50% {
        transform: scale(1.06);
        opacity: 0.85;
    }
}
</style>