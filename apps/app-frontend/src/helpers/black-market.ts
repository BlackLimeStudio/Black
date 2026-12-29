// SPDX-FileCopyrightText: 2026 Black 工作室
// SPDX-License-Identifier: GPL-3.0-only

/**
 * Black 官方市场（阶段 1）
 *
 * 内容由自家服务器（nginx 纯静态）托管，启动器直接拉取：
 *   /api/v1/manifest.json
 *   /api/v1/projects.json
 *   /api/v1/projects/<id>.json
 *   /files/<filename>
 *
 * 这里只负责拉取与“下载到本地并校验哈希”。真正的一键安装会在后续阶段接入。
 */
import { fetch as tauriFetch } from '@tauri-apps/plugin-http'
import { writeFile } from '@tauri-apps/plugin-fs'
import { save } from '@tauri-apps/plugin-dialog'

/** 市场基址。后续绑定域名/上 HTTPS 时只改这里。 */
export const BLACK_MARKET_BASE = 'https://market.blackmc.cn'

/** 申请受保护作品解密密钥时携带的客户端标识（服务器据此只放给 Black 启动器）。 */
const BLACK_CLIENT_TOKEN = 'black-launcher-2026'

export interface BlackFileRecord {
    filename: string
    url: string
    size: number
    hashes: { sha1: string; sha256: string }
    primary: boolean
}

export interface BlackVersion {
    id: string
    version_number: string
    name: string
    changelog: string
    release_type: string
    game_versions: string[]
    loaders: string[]
    downloads: number
    date_published: string
    files: BlackFileRecord[]
}

export interface BlackProjectSummary {
    id: string
    project_type: string
    title: string
    description: string
    icon_url: string | null
    authors: { name: string }[]
    categories: string[]
    downloads: number
    follows: number
    created_at: string
    updated_at: string
    game_versions: string[]
    loaders: string[]
    latest_version: string
    protected: boolean
}

export interface BlackProjectDetail extends BlackProjectSummary {
    body: string
    versions: BlackVersion[]
}

function absoluteUrl(path: string): string {
    return `${BLACK_MARKET_BASE}${path}`
}

export function blackAssetUrl(path: string | null): string | null {
    return path ? absoluteUrl(path) : null
}

function bytesToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('')
}

/** 拉取项目列表（市场页卡片）。 */
export async function fetchBlackProjects(signal?: AbortSignal): Promise<BlackProjectSummary[]> {
    const response = await tauriFetch(absoluteUrl('/api/v1/projects.json'), { signal })
    if (!response.ok) {
        throw new Error(`官方市场列表请求失败：HTTP ${response.status}`)
    }
    const data = (await response.json()) as { projects: BlackProjectSummary[] }
    return data.projects
}

/** 拉取单个项目详情（含版本与文件哈希）。 */
export async function fetchBlackProject(
    id: string,
    signal?: AbortSignal,
): Promise<BlackProjectDetail> {
    const response = await tauriFetch(absoluteUrl(`/api/v1/projects/${id}.json`), { signal })
    if (!response.ok) {
        throw new Error(`官方市场项目详情请求失败：HTTP ${response.status}`)
    }
    return (await response.json()) as BlackProjectDetail
}

/** 用户取消保存对话框时抛出，便于上层静默处理。 */
export class BlackDownloadCancelled extends Error {
    constructor() {
        super('cancelled')
        this.name = 'BlackDownloadCancelled'
    }
}

/** 顶层文件记录里服务器补充的保护字段（旧数据可能没有）。 */
export interface BlackFileRecordExt extends BlackFileRecord {
    encrypted?: boolean
    protection?: string | null
}

function hexToBytes(hex: string): Uint8Array {
    if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
        throw new Error('授权数据格式异常')
    }
    const out = new Uint8Array(hex.length / 2)
    for (let i = 0; i < out.length; i++) {
        out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
    }
    return out
}

interface BlackKeyResponse {
    ok: boolean
    algorithm: string
    key: string
    nonce: string
    aad: string
}

/** 受保护作品：带客户端标识向服务器申请解密密钥，并用 WebCrypto AES-GCM 在内存中还原明文。 */
export async function decryptBlackProtected(data: Uint8Array, projectId: string): Promise<Uint8Array> {
    const res = await tauriFetch(absoluteUrl(`/api/v1/protected/${projectId}/key`), {
        method: 'POST',
        headers: { 'X-Black-Client': BLACK_CLIENT_TOKEN },
    })
    if (!res.ok) {
        if (res.status === 403) {
            throw new Error('该作品受保护，当前客户端未获得服务器授权，无法解密')
        }
        throw new Error(`获取解密授权失败：HTTP ${res.status}`)
    }
    const grant = (await res.json()) as BlackKeyResponse
    if (!grant.ok || grant.algorithm !== 'AES-256-GCM') {
        throw new Error('服务器返回的解密授权无效')
    }
    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        hexToBytes(grant.key),
        { name: 'AES-GCM' },
        false,
        ['decrypt'],
    )
    let plain: ArrayBuffer
    try {
        plain = await crypto.subtle.decrypt(
            {
                name: 'AES-GCM',
                iv: hexToBytes(grant.nonce),
                additionalData: new TextEncoder().encode(grant.aad),
                tagLength: 128,
            },
            cryptoKey,
            data,
        )
    } catch {
        throw new Error('解密失败：文件可能被篡改或已损坏')
    }
    return new Uint8Array(plain)
}

export interface BlackDownloadOptions {
    projectId: string
    isProtected: boolean
}

/**
 * 下载未保护项目的主文件：弹保存对话框 → 拉取 → 校验 sha256/大小 → 写入用户选择的位置。
 * 受保护作品不走这里，改由 black-protected.ts 存密文 + 启动时注入实例。
 */
export async function downloadBlackFile(
    file: BlackFileRecord,
    _options?: BlackDownloadOptions,
): Promise<string> {
    const target = await save({
        defaultPath: file.filename,
        filters: [{ name: 'Minecraft 内容', extensions: ['zip', 'mrpack', 'jar'] }],
    })
    if (!target) throw new BlackDownloadCancelled()

    const response = await tauriFetch(absoluteUrl(file.url))
    if (!response.ok) {
        throw new Error(`下载失败：HTTP ${response.status}`)
    }
    const bytes = new Uint8Array(await response.arrayBuffer())

    if (bytes.length !== file.size) {
        throw new Error(`下载校验失败：大小不符（期望 ${file.size}，实际 ${bytes.length}）`)
    }
    const actualSha256 = bytesToHex(await crypto.subtle.digest('SHA-256', bytes))
    if (actualSha256 !== file.hashes.sha256) {
        throw new Error('下载校验失败：sha256 不匹配，文件可能已损坏或被篡改')
    }

    await writeFile(target, bytes)
    return target
}
