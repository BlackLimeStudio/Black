<!-- SPDX-FileCopyrightText: 2026 Black 工作室 -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<script setup lang="ts">
import {
    DownloadIcon,
    GridIcon,
    ListIcon,
    RefreshCwIcon,
    SearchIcon,
    StarIcon,
} from '@modrinth/assets'
import type { Component } from 'vue'
import {
    BrowseSourceSelector,
    Button,
    EmptyState,
    defineMessages,
    injectNotificationManager,
    NavTabs,
    ProjectCard,
    ProjectCardList,
    StyledInput,
    useVIntl,
} from '@modrinth/ui'
import { computed, onMounted, ref } from 'vue'

import {
    BlackDownloadCancelled,
    blackAssetUrl,
    downloadBlackFile,
    fetchBlackProject,
    fetchBlackProjects,
    type BlackFileRecord,
    type BlackProjectDetail,
    type BlackProjectSummary,
} from '@/helpers/black-market'
import {
    bindProtectedToInstance,
    downloadProtectedCipher,
    listInstanceChoices,
    removeLegacyPlaintext,
    type InstanceChoice,
} from '@/helpers/black-protected'

interface SourceOption {
    id: string
    label: object
    icon: Component
}

type MarketTabKey =
    | 'modpack'
    | 'mod'
    | 'resourcepack'
    | 'datapack'
    | 'world'
    | 'shader'
    | 'schematic'
    | 'server'
    | 'favorites'

const props = defineProps<{
    selected: string
    options: SourceOption[]
}>()
const emit = defineEmits<{ select: [source: string] }>()

const { formatMessage } = useVIntl()
const { handleError, addNotification } = injectNotificationManager()

const messages = defineMessages({
    title: {
        id: 'app.black-market.title',
        defaultMessage: '官方市场',
    },
    searchPlaceholder: {
        id: 'app.black-market.search-placeholder',
        defaultMessage: '搜索官方市场作品…',
    },
    loading: {
        id: 'app.black-market.loading',
        defaultMessage: '正在加载官方市场内容…',
    },
    failed: {
        id: 'app.black-market.failed',
        defaultMessage: '官方市场暂时无法访问，请稍后再试。',
    },
    empty: {
        id: 'app.black-market.empty',
        defaultMessage: '市场里还没有内容。',
    },
    emptyCategory: {
        id: 'app.black-market.empty-category',
        defaultMessage: '这个分类下暂时还没有作品。',
    },
    emptyFavorites: {
        id: 'app.black-market.empty-favorites',
        defaultMessage: '还没有收藏作品，点卡片上的星标就能收藏。',
    },
    emptySearch: {
        id: 'app.black-market.empty-search',
        defaultMessage: '没有找到匹配的作品。',
    },
    download: {
        id: 'app.black-market.download',
        defaultMessage: '下载',
    },
    downloading: {
        id: 'app.black-market.downloading',
        defaultMessage: '下载中…',
    },
    refresh: {
        id: 'app.black-market.refresh',
        defaultMessage: '刷新',
    },
    downloadOk: {
        id: 'app.black-market.download-ok',
        defaultMessage: '已保存到：{path}',
    },
    countLabel: {
        id: 'app.black-market.count',
        defaultMessage: '共 {count} 个作品',
    },
    sortDownloads: {
        id: 'app.black-market.sort.downloads',
        defaultMessage: '按下载量',
    },
    sortUpdated: {
        id: 'app.black-market.sort.updated',
        defaultMessage: '最近更新',
    },
    sortNewest: {
        id: 'app.black-market.sort.newest',
        defaultMessage: '最新发布',
    },
    gridView: {
        id: 'app.black-market.view.grid',
        defaultMessage: '网格视图',
    },
    listView: {
        id: 'app.black-market.view.list',
        defaultMessage: '列表视图',
    },
    favoriteAdd: {
        id: 'app.black-market.favorite.add',
        defaultMessage: '收藏',
    },
    favoriteRemove: {
        id: 'app.black-market.favorite.remove',
        defaultMessage: '取消收藏',
    },
    sourceOfficial: {
        id: 'app.black-market.source-official',
        defaultMessage: '官方',
    },
    tabModpack: { id: 'app.black-market.tab.modpack', defaultMessage: '整合包' },
    tabMod: { id: 'app.black-market.tab.mod', defaultMessage: '模组' },
    tabResourcepack: { id: 'app.black-market.tab.resourcepack', defaultMessage: '资源包' },
    tabDatapack: { id: 'app.black-market.tab.datapack', defaultMessage: '数据包' },
    tabMap: { id: 'app.black-market.tab.world', defaultMessage: '地图' },
    tabShader: { id: 'app.black-market.tab.shader', defaultMessage: '光影包' },
    tabSchematic: { id: 'app.black-market.tab.schematic', defaultMessage: '投影' },
    tabServer: { id: 'app.black-market.tab.server', defaultMessage: '服务器' },
    tabFavorites: { id: 'app.black-market.tab.favorites', defaultMessage: '收藏夹' },
    detailTitle: { id: 'app.black-market.detail.title', defaultMessage: '作品详情' },
    detailAuthor: { id: 'app.black-market.detail.author', defaultMessage: '作者' },
    detailVersions: { id: 'app.black-market.detail.versions', defaultMessage: '版本列表' },
    detailNoVersions: {
        id: 'app.black-market.detail.no-versions',
        defaultMessage: '这个作品还没有上传版本文件。',
    },
    detailProtected: {
        id: 'app.black-market.detail.protected',
        defaultMessage: '受保护（加密）',
    },
    detailLoadFailed: {
        id: 'app.black-market.detail.load-failed',
        defaultMessage: '读取作品详情失败，请稍后再试。',
    },
    detailClose: { id: 'app.black-market.detail.close', defaultMessage: '关闭' },
    detailDownloads: {
        id: 'app.black-market.detail.downloads',
        defaultMessage: '{count} 次下载',
    },
})

const TABS: { key: MarketTabKey; label: object; types: string[] | null }[] = [
    { key: 'modpack', label: messages.tabModpack, types: ['modpack'] },
    { key: 'mod', label: messages.tabMod, types: ['mod'] },
    {
        key: 'resourcepack',
        label: messages.tabResourcepack,
        types: ['resourcepack', 'resource_pack'],
    },
    { key: 'datapack', label: messages.tabDatapack, types: ['datapack', 'data_pack'] },
    { key: 'world', label: messages.tabMap, types: ['world', 'map'] },
    { key: 'shader', label: messages.tabShader, types: ['shader', 'shaderpack'] },
    { key: 'schematic', label: messages.tabSchematic, types: ['schematic', 'schematic_pack'] },
    { key: 'server', label: messages.tabServer, types: ['server'] },
    { key: 'favorites', label: messages.tabFavorites, types: null },
]

const TYPE_COLORS: Record<string, string> = {
    modpack: '#22c55e',
    mod: '#3b82f6',
    resourcepack: '#f59e0b',
    datapack: '#a855f7',
    world: '#10b981',
    map: '#10b981',
    shader: '#ec4899',
    schematic: '#6366f1',
    server: '#f97316',
}

const FAVORITES_KEY = 'black-market-favorites'

const projects = ref<BlackProjectSummary[]>([])
const loading = ref(true)
const failed = ref(false)
const downloadingId = ref<string | null>(null)
const searchQuery = ref('')
const activeTab = ref<MarketTabKey>('modpack')
const sortBy = ref<'downloads' | 'updated' | 'newest'>('downloads')
const displayMode = ref<'grid' | 'list'>('grid')
const favoriteIds = ref<Set<string>>(new Set())

// 受保护作品的实例绑定弹窗
const bindTarget = ref<{ projectId: string; filename: string; title: string } | null>(null)
const instanceChoices = ref<InstanceChoice[]>([])
const bindInstanceId = ref('')
const binding = ref(false)

const selectedOption = computed(
    () => props.options.find((option) => option.id === props.selected) ?? props.options[0],
)

const tabLinks = computed(() =>
    TABS.map((tab) => ({ href: tab.key, label: formatMessage(tab.label) })),
)
const activeTabIndex = computed(() => Math.max(0, TABS.findIndex((t) => t.key === activeTab.value)))

function onTabClick(index: number) {
    const tab = TABS[index]
    if (tab) activeTab.value = tab.key
}

const sortOptions = computed(() => [
    { value: 'downloads', label: formatMessage(messages.sortDownloads) },
    { value: 'updated', label: formatMessage(messages.sortUpdated) },
    { value: 'newest', label: formatMessage(messages.sortNewest) },
])

function loadFavorites() {
    try {
        const raw = localStorage.getItem(FAVORITES_KEY)
        if (!raw) return
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed)) {
            favoriteIds.value = new Set(parsed.filter((v): v is string => typeof v === 'string'))
        }
    } catch {
        // 本地收藏数据损坏时忽略，重新开始
    }
}

function saveFavorites() {
    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favoriteIds.value]))
    } catch {
        // 存储不可用时只保留内存状态
    }
}

function isFavorite(id: string) {
    return favoriteIds.value.has(id)
}

function toggleFavorite(id: string) {
    const next = new Set(favoriteIds.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    favoriteIds.value = next
    saveFavorites()
}

function typeColor(type: string) {
    return TYPE_COLORS[type] ?? '#64748b'
}

function cardTags(project: BlackProjectSummary) {
    return [...(project.loaders ?? []), ...(project.game_versions ?? [])].filter(Boolean).slice(0, 5)
}

function cardExtraTags(project: BlackProjectSummary) {
    return (project.categories ?? []).filter(Boolean)
}

const currentTabTypes = computed(() => TABS.find((t) => t.key === activeTab.value)?.types ?? null)

const filteredProjects = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    let list = projects.value
    if (activeTab.value === 'favorites') {
        list = list.filter((p) => favoriteIds.value.has(p.id))
    } else if (currentTabTypes.value) {
        const types = currentTabTypes.value
        list = list.filter((p) => types.includes(p.project_type))
    }
    if (q) {
        list = list.filter((p) =>
            [p.title, p.description, p.authors?.map((a) => a.name).join(' ')]
                .filter(Boolean)
                .some((text) => String(text).toLowerCase().includes(q)),
        )
    }
    const sorted = [...list]
    if (sortBy.value === 'downloads') {
        sorted.sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0))
    } else if (sortBy.value === 'updated') {
        sorted.sort((a, b) => String(b.updated_at ?? '').localeCompare(String(a.updated_at ?? '')))
    } else {
        sorted.sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')))
    }
    return sorted
})

const emptyHeading = computed(() => {
    if (searchQuery.value.trim()) return messages.emptySearch
    if (activeTab.value === 'favorites') return messages.emptyFavorites
    if (projects.value.length === 0) return messages.empty
    return messages.emptyCategory
})

async function load() {
    loading.value = true
    failed.value = false
    try {
        projects.value = await fetchBlackProjects()
    } catch (error) {
        failed.value = true
        handleError(error)
    } finally {
        loading.value = false
    }
}

async function downloadFileOf(detail: BlackProjectDetail, file: BlackFileRecord) {
    if (downloadingId.value) return
    downloadingId.value = `${detail.id}:${file.filename}`
    try {
        if (detail.protected) {
            // 受保护：只保存密文，再由用户选择要绑定到哪个实例（启动时临时解密）
            await downloadProtectedCipher(file, detail.id)
            await removeLegacyPlaintext(detail.id, file.filename)
            instanceChoices.value = await listInstanceChoices()
            bindInstanceId.value = instanceChoices.value[0]?.id ?? ''
            bindTarget.value = {
                projectId: detail.id,
                filename: file.filename,
                title: detail.title,
            }
        } else {
            const path = await downloadBlackFile(file, {
                projectId: detail.id,
                isProtected: false,
            })
            addNotification({
                title: detail.title,
                text: formatMessage(messages.downloadOk, { path }),
                type: 'success',
            })
        }
    } catch (error) {
        if (error instanceof BlackDownloadCancelled) {
            // 用户主动取消，不提示
        } else {
            handleError(error)
        }
    } finally {
        downloadingId.value = null
    }
}

async function download(project: BlackProjectSummary) {
    if (downloadingId.value) return
    try {
        // 阶段 1 只下载主文件；详情接口里 versions[0].files[0] 即主文件。
        const detail = await fetchBlackProject(project.id)
        const primary = detail.versions[0]?.files.find((f) => f.primary) ?? detail.versions[0]?.files[0]
        if (!primary) throw new Error('该项目暂无可下载文件')
        await downloadFileOf(detail, primary)
    } catch (error) {
        handleError(error)
    }
}

// 作品详情弹窗
const detailProject = ref<BlackProjectDetail | null>(null)
const detailSource = ref<BlackProjectSummary | null>(null)
const detailLoading = ref(false)
const detailFailed = ref(false)

function closeDetail() {
    detailProject.value = null
    detailSource.value = null
    detailFailed.value = false
}

async function openDetail(project: BlackProjectSummary) {
    detailSource.value = project
    detailLoading.value = true
    detailFailed.value = false
    detailProject.value = null
    try {
        detailProject.value = await fetchBlackProject(project.id)
    } catch (error) {
        detailFailed.value = true
        handleError(error)
    } finally {
        detailLoading.value = false
    }
}

function typeLabel(type: string) {
    const tab = TABS.find((t) => t.types?.includes(type))
    return tab ? formatMessage(tab.label) : type
}

function formatBytes(bytes: number | undefined) {
    if (!bytes || bytes <= 0) return '0 B'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

async function confirmBind() {
    if (!bindTarget.value || !bindInstanceId.value) return
    binding.value = true
    try {
        await bindProtectedToInstance(
            bindTarget.value.projectId,
            bindTarget.value.filename,
            bindInstanceId.value,
        )
        const name =
            instanceChoices.value.find((i) => i.id === bindInstanceId.value)?.name ?? '所选实例'
        addNotification({
            title: bindTarget.value.title,
            text: `已绑定到实例「${name}」：启动游戏时自动解密加载，退出后自动删除明文`,
            type: 'success',
        })
        bindTarget.value = null
    } catch (error) {
        handleError(error)
    } finally {
        binding.value = false
    }
}

function cancelBind() {
    if (bindTarget.value) {
        addNotification({
            title: bindTarget.value.title,
            text: '已保存加密文件，未绑定实例（可在实例里启动前重新下载绑定）',
            type: 'info',
        })
    }
    bindTarget.value = null
}

onMounted(() => {
    loadFavorites()
    void load()
})
</script>

<template>
    <div class="flex min-h-full flex-col gap-3">
        <!-- 顶部工具栏：与第三方市场浏览页保持同一套视觉 -->
        <div
            class="official-market-toolbar sticky top-0 z-20 -mx-6 -mt-6 flex flex-col gap-3 border-b border-solid border-surface-5 bg-[color-mix(in_srgb,var(--surface-1-opaque,var(--surface-1))_20%,transparent)] backdrop-blur-xl"
        >
            <div class="flex flex-col gap-3 p-3">
                <div class="flex min-w-0 flex-wrap items-center gap-2">
                    <NavTabs
                        mode="local"
                        :links="tabLinks"
                        :active-index="activeTabIndex"
                        class="min-w-0 max-w-full"
                        @tab-click="onTabClick"
                    />
                    <div class="ml-auto flex shrink-0 items-center gap-2">
                        <Button type="quiet" size="md" :disabled="loading" @click="load">
                            <RefreshCwIcon class="size-4" />
                            {{ formatMessage(messages.refresh) }}
                        </Button>
                        <BrowseSourceSelector
                            v-if="selectedOption"
                            :selected="selected"
                            :label="formatMessage(selectedOption.label)"
                            :icon="selectedOption.icon"
                            :options="
                                options.map((option) => ({
                                    id: option.id,
                                    label: formatMessage(option.label),
                                    icon: option.icon,
                                }))
                            "
                            @select="(source: string) => emit('select', source)"
                        />
                    </div>
                </div>

                <div class="flex min-w-0 flex-wrap items-center gap-2">
                    <StyledInput
                        v-model="searchQuery"
                        :icon="SearchIcon"
                        type="text"
                        autocomplete="off"
                        :placeholder="formatMessage(messages.searchPlaceholder)"
                        clearable
                        wrapper-class="min-w-0 flex-[1_1_16rem]"
                        input-class="h-12"
                        @clear="searchQuery = ''"
                    />
                </div>

                <div class="flex min-h-10 flex-wrap items-center gap-2">
                    <span class="text-sm text-text-secondary">
                        {{ formatMessage(messages.countLabel, { count: filteredProjects.length }) }}
                    </span>
                    <div class="ml-auto flex items-center gap-2">
                        <select
                            v-model="sortBy"
                            class="h-9 rounded-lg border border-solid border-surface-4 bg-surface-2 px-2 text-sm text-[var(--color-text-primary)] outline-none"
                            aria-label="排序"
                        >
                            <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">
                                {{ opt.label }}
                            </option>
                        </select>
                        <div class="flex items-center gap-1">
                            <Button
                                type="quiet"
                                size="sm"
                                :aria-label="formatMessage(messages.gridView)"
                                :class="displayMode === 'grid' ? '!bg-surface-4' : ''"
                                @click="displayMode = 'grid'"
                            >
                                <GridIcon class="size-4" />
                            </Button>
                            <Button
                                type="quiet"
                                size="sm"
                                :aria-label="formatMessage(messages.listView)"
                                :class="displayMode === 'list' ? '!bg-surface-4' : ''"
                                @click="displayMode = 'list'"
                            >
                                <ListIcon class="size-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="loading" class="flex items-center gap-2 py-8 text-text-secondary">
            <RefreshCwIcon class="size-5 animate-spin" />
            {{ formatMessage(messages.loading) }}
        </div>

        <EmptyState
            v-else-if="failed"
            type="error"
            compact
            :heading="formatMessage(messages.failed)"
        >
            <template #actions>
                <Button @click="load">{{ formatMessage(messages.refresh) }}</Button>
            </template>
        </EmptyState>

        <EmptyState
            v-else-if="filteredProjects.length === 0"
            type="empty-inbox"
            compact
            :heading="formatMessage(emptyHeading)"
        />

        <ProjectCardList v-else :layout="displayMode">
            <ProjectCard
                v-for="project in filteredProjects"
                :key="project.id"
                :layout="displayMode"
                :icon-url="blackAssetUrl(project.icon_url) ?? undefined"
                :title="project.title"
                :summary="project.description"
                :tags="cardTags(project)"
                :all-tags="cardExtraTags(project)"
                :downloads="project.downloads"
                :date-updated="project.updated_at"
                :color="typeColor(project.project_type)"
                :source-label="formatMessage(messages.sourceOfficial)"
                class="cursor-pointer"
                @click="openDetail(project)"
            >
                <template #actions>
                    <span class="flex items-center gap-1" @click.stop>
                        <Button
                            type="quiet"
                            size="sm"
                            circular
                            icon-only
                            :aria-label="
                                isFavorite(project.id)
                                    ? formatMessage(messages.favoriteRemove)
                                    : formatMessage(messages.favoriteAdd)
                            "
                            :title="
                                isFavorite(project.id)
                                    ? formatMessage(messages.favoriteRemove)
                                    : formatMessage(messages.favoriteAdd)
                            "
                            @click="toggleFavorite(project.id)"
                        >
                            <StarIcon
                                class="size-4"
                                :class="isFavorite(project.id) ? 'text-brand' : 'text-text-tertiary'"
                            />
                        </Button>
                        <Button
                            size="sm"
                            color="brand"
                            type="outlined"
                            :disabled="downloadingId !== null"
                            @click="download(project)"
                        >
                            <DownloadIcon class="size-4" />
                            {{
                                downloadingId?.startsWith(`${project.id}:`)
                                    ? formatMessage(messages.downloading)
                                    : formatMessage(messages.download)
                            }}
                        </Button>
                    </span>
                </template>
            </ProjectCard>
        </ProjectCardList>

        <!-- 作品详情弹窗 -->
        <div
            v-if="detailProject || detailLoading || detailFailed"
            class="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4"
            @click.self="closeDetail"
        >
            <div
                class="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-solid border-surface-4 bg-surface-2 shadow-2xl"
            >
                <div
                    class="flex items-start gap-3 border-b border-solid border-surface-4 p-5"
                >
                    <div
                        class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-4"
                    >
                        <img
                            v-if="detailProject && blackAssetUrl(detailProject.icon_url)"
                            :src="blackAssetUrl(detailProject.icon_url) ?? undefined"
                            alt=""
                            class="size-full object-cover"
                        />
                        <span v-else class="text-lg font-bold text-text-tertiary">作</span>
                    </div>
                    <div class="min-w-0 flex-1">
                        <h2 class="m-0 truncate text-xl font-bold text-[var(--color-text-primary)]">
                            {{ detailProject?.title ?? detailSource?.title ?? '' }}
                        </h2>
                        <p
                            v-if="detailProject"
                            class="m-0 mt-1 truncate text-sm text-text-secondary"
                        >
                            {{ formatMessage(messages.detailAuthor) }}：
                            {{ detailProject.authors.map((a) => a.name).join(' / ') || '—' }}
                        </p>
                        <div v-if="detailProject" class="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                                class="rounded-full px-2 py-0.5 text-xs font-semibold text-white"
                                :style="{ background: typeColor(detailProject.project_type) }"
                            >
                                {{ typeLabel(detailProject.project_type) }}
                            </span>
                            <span
                                v-if="detailProject.protected"
                                class="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-400"
                            >
                                {{ formatMessage(messages.detailProtected) }}
                            </span>
                            <span
                                v-for="tag in cardExtraTags(detailProject)"
                                :key="tag"
                                class="rounded-full bg-surface-4 px-2 py-0.5 text-xs text-text-secondary"
                            >
                                {{ tag }}
                            </span>
                            <span class="text-xs text-text-tertiary">
                                {{ formatMessage(messages.detailDownloads, { count: detailProject.downloads ?? 0 }) }}
                            </span>
                        </div>
                    </div>
                    <Button type="quiet" size="sm" @click="closeDetail">
                        {{ formatMessage(messages.detailClose) }}
                    </Button>
                </div>

                <div class="min-h-0 flex-1 overflow-y-auto p-5">
                    <div v-if="detailLoading" class="flex items-center gap-2 py-10 text-text-secondary">
                        <RefreshCwIcon class="size-5 animate-spin" />
                        {{ formatMessage(messages.loading) }}
                    </div>
                    <div v-else-if="detailFailed" class="flex flex-col items-center gap-3 py-8">
                        <p class="m-0 text-sm text-text-secondary">
                            {{ formatMessage(messages.detailLoadFailed) }}
                        </p>
                        <Button size="sm" @click="detailSource && openDetail(detailSource)">
                            {{ formatMessage(messages.refresh) }}
                        </Button>
                    </div>
                    <div v-else-if="detailProject" class="flex flex-col gap-5">
                        <section>
                            <h3 class="m-0 mb-1.5 text-sm font-bold text-text-secondary">简介</h3>
                            <p class="m-0 whitespace-pre-wrap break-words text-sm text-[var(--color-text-primary)]">
                                {{ detailProject.description }}
                            </p>
                            <p
                                v-if="detailProject.body && detailProject.body !== detailProject.description"
                                class="m-0 mt-2 whitespace-pre-wrap break-words text-sm text-[var(--color-text-secondary)]"
                            >
                                {{ detailProject.body }}
                            </p>
                        </section>

                        <section>
                            <h3 class="m-0 mb-2 text-sm font-bold text-text-secondary">
                                {{ formatMessage(messages.detailVersions) }}
                            </h3>
                            <p
                                v-if="detailProject.versions.length === 0"
                                class="m-0 text-sm text-text-tertiary"
                            >
                                {{ formatMessage(messages.detailNoVersions) }}
                            </p>
                            <div v-else class="flex flex-col gap-3">
                                <div
                                    v-for="version in detailProject.versions"
                                    :key="version.id"
                                    class="rounded-xl border border-solid border-surface-4 bg-surface-3 p-3.5"
                                >
                                    <div class="flex flex-wrap items-center gap-2">
                                        <span class="font-semibold text-[var(--color-text-primary)]">
                                            {{ version.name || version.version_number }}
                                        </span>
                                        <span class="text-xs text-text-tertiary">
                                            {{ version.version_number }} · {{ version.date_published }}
                                        </span>
                                        <span class="ml-auto rounded-full bg-surface-4 px-2 py-0.5 text-xs text-text-secondary">
                                            {{ version.release_type }}
                                        </span>
                                    </div>
                                    <div class="mt-1.5 flex flex-wrap gap-1.5">
                                        <span
                                            v-for="gv in version.game_versions"
                                            :key="`gv-${version.id}-${gv}`"
                                            class="rounded bg-surface-4 px-1.5 py-0.5 text-xs text-text-secondary"
                                        >
                                            {{ gv }}
                                        </span>
                                        <span
                                            v-for="ld in version.loaders"
                                            :key="`ld-${version.id}-${ld}`"
                                            class="rounded bg-surface-4 px-1.5 py-0.5 text-xs text-text-secondary"
                                        >
                                            {{ ld }}
                                        </span>
                                    </div>
                                    <p
                                        v-if="version.changelog"
                                        class="m-0 mt-2 whitespace-pre-wrap break-words text-xs text-text-tertiary"
                                    >
                                        {{ version.changelog }}
                                    </p>
                                    <div class="mt-3 flex flex-col gap-2">
                                        <div
                                            v-for="file in version.files"
                                            :key="file.filename"
                                            class="flex flex-wrap items-center gap-2 rounded-lg bg-surface-2 px-3 py-2"
                                        >
                                            <div class="min-w-0 flex-1">
                                                <p class="m-0 truncate text-sm font-medium text-[var(--color-text-primary)]">
                                                    {{ file.filename }}
                                                </p>
                                                <p class="m-0 text-xs text-text-tertiary">
                                                    {{ formatBytes(file.size) }}
                                                    <span v-if="file.primary"> · 主文件</span>
                                                </p>
                                            </div>
                                            <Button
                                                size="sm"
                                                color="brand"
                                                type="outlined"
                                                :disabled="downloadingId !== null"
                                                @click="downloadFileOf(detailProject, file)"
                                            >
                                                <DownloadIcon class="size-4" />
                                                {{
                                                    downloadingId === `${detailProject.id}:${file.filename}`
                                                        ? formatMessage(messages.downloading)
                                                        : formatMessage(messages.download)
                                                }}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </div>

        <!-- 受保护作品：选择要绑定/安装的实例 -->
        <div
            v-if="bindTarget"
            class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            @click.self="cancelBind"
        >
            <div class="flex w-full max-w-md flex-col gap-3 rounded-xl bg-surface-2 p-5">
                <h3 class="m-0 text-lg font-bold">受保护作品：选择要安装的实例</h3>
                <p class="m-0 text-sm text-text-secondary">
                    「{{ bindTarget.title }}」已按密文保存。绑定实例后，启动该实例时由 Black
                    启动器向服务器申请授权并临时解密，游戏退出后自动删除明文。
                </p>
                <select
                    v-if="instanceChoices.length"
                    v-model="bindInstanceId"
                    class="rounded-lg border border-solid border-surface-4 bg-surface-1 px-3 py-2"
                >
                    <option v-for="i in instanceChoices" :key="i.id" :value="i.id">
                        {{ i.name }}（{{ i.game_version }} · {{ i.loader }}）
                    </option>
                </select>
                <p v-else class="m-0 text-sm text-text-secondary">
                    还没有任何实例，请先在启动器里创建一个实例。
                </p>
                <div class="mt-1 flex justify-end gap-2">
                    <Button type="quiet" size="md" @click="cancelBind">只保存，不绑定</Button>
                    <Button
                        color="brand"
                        size="md"
                        :disabled="!bindInstanceId || binding"
                        @click="confirmBind"
                    >
                        绑定到该实例
                    </Button>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.official-market-toolbar {
    margin-top: -1.5rem;
}
</style>