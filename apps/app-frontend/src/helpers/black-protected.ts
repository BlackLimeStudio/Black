// SPDX-FileCopyrightText: 2026 Black 工作室
// SPDX-License-Identifier: GPL-3.0-only

/**
 * 受保护作品（阶段 3.5）——运行时解密
 *
 * 原则：启动器自己的目录和实例目录里都只存密文，明文只在游戏运行期间短暂存在：
 *   1. 下载时：先把密文存到 $APPDATA/protected/store/<项目ID>/<文件名>
 *   2. 绑定实例：在该实例里创建 black-protected/<项目ID>/ 目录，把密文复制进去
 *      （$APPDATA/protected/installs.json 同时记录绑定关系）
 *   3. 启动实例前：向服务器申请密钥 → 内存解密 → 写入 <实例>/mods/<文件名>
 *   4. 游戏进程退出后：立刻删除 <实例>/mods 里的明文；black-protected 里的密文保留
 *      即使有人把 black-protected 里的文件拷走，拿到的仍是密文，别的启动器无法启动
 */
import { fetch as tauriFetch } from '@tauri-apps/plugin-http'
import {
    BaseDirectory,
    exists,
    mkdir,
    readFile,
    readTextFile,
    remove,
    writeFile,
    writeTextFile,
} from '@tauri-apps/plugin-fs'

import { decryptBlackProtected, type BlackFileRecord } from '@/helpers/black-market'
import { get, list } from '@/helpers/instance'

const STORE_DIR = 'protected/store'
const INSTALLS_FILE = 'protected/installs.json'
/** 实例内保存密文的目录名（与 mods 目录分开，避免被当成模组加载） */
const INSTANCE_BLACK_DIR = 'black-protected'

export interface ProtectedInstall {
    projectId: string
    filename: string
    instanceId: string
}

export interface InstanceChoice {
    id: string
    name: string
    game_version?: string
    loader?: string
}

async function loadInstalls(): Promise<ProtectedInstall[]> {
    try {
        if (!(await exists(INSTALLS_FILE, { baseDir: BaseDirectory.AppData }))) return []
        const raw = await readTextFile(INSTALLS_FILE, { baseDir: BaseDirectory.AppData })
        const data = JSON.parse(raw)
        return Array.isArray(data) ? (data as ProtectedInstall[]) : []
    } catch {
        return []
    }
}

async function saveInstalls(items: ProtectedInstall[]): Promise<void> {
    await mkdir('protected', { recursive: true, baseDir: BaseDirectory.AppData })
    await writeTextFile(INSTALLS_FILE, JSON.stringify(items), { baseDir: BaseDirectory.AppData })
}

/** 拉取受保护文件（密文）并校验 sha256/大小，然后只把密文存进启动器仓库。 */
export async function downloadProtectedCipher(
    file: BlackFileRecord,
    projectId: string,
): Promise<void> {
    const response = await tauriFetch(`https://market.blackmc.cn${file.url}`)
    if (!response.ok) {
        throw new Error(`下载失败：HTTP ${response.status}`)
    }
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes.length !== file.size) {
        throw new Error(`下载校验失败：大小不符（期望 ${file.size}，实际 ${bytes.length}）`)
    }
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
    if (hex !== file.hashes.sha256) {
        throw new Error('下载校验失败：sha256 不匹配，文件可能已损坏或被篡改')
    }
    await mkdir(`${STORE_DIR}/${projectId}`, { recursive: true, baseDir: BaseDirectory.AppData })
    await writeFile(`${STORE_DIR}/${projectId}/${file.filename}`, bytes, {
        baseDir: BaseDirectory.AppData,
    })
}

/** 删掉旧版本（3.0）可能遗留在 protected/<项目ID>/ 下的明文 jar。 */
export async function removeLegacyPlaintext(projectId: string, filename: string): Promise<void> {
    try {
        await remove(`protected/${projectId}/${filename}`, { baseDir: BaseDirectory.AppData })
    } catch {
        // 文件不存在或已被清理，忽略
    }
}

/** 把某个受保护作品绑定到实例（同一个项目可绑多个实例），并把密文复制进实例目录。 */
export async function bindProtectedToInstance(
    projectId: string,
    filename: string,
    instanceId: string,
): Promise<void> {
    const items = await loadInstalls()
    if (!items.some((i) => i.projectId === projectId && i.instanceId === instanceId)) {
        items.push({ projectId, filename, instanceId })
        await saveInstalls(items)
    }
    await copyCipherIntoInstance(instanceId, projectId, filename)
}

export async function unbindProtectedFromInstance(
    projectId: string,
    instanceId: string,
): Promise<void> {
    const items = await loadInstalls()
    await saveInstalls(
        items.filter((i) => !(i.projectId === projectId && i.instanceId === instanceId)),
    )
    const inst = await get(instanceId)
    if (inst) {
        try {
            await remove(protectedDirOf(inst.path, projectId), { recursive: true })
        } catch {
            // 目录不存在，忽略
        }
    }
}

/** 供绑定界面选择实例用。 */
export async function listInstanceChoices(): Promise<InstanceChoice[]> {
    const instances = await list()
    return instances
        .filter((i) => i.install_stage !== 'pack_installing')
        .map((i) => ({
            id: i.id,
            name: i.name,
            game_version: i.game_version,
            loader: i.loader,
        }))
}

function modsDirOf(instancePath: string): string {
    const trimmed = instancePath.replace(/[\\/]+$/, '')
    return `${trimmed}/mods`
}

function protectedDirOf(instancePath: string, projectId: string): string {
    return `${instancePath.replace(/[\\/]+$/, '')}/${INSTANCE_BLACK_DIR}/${projectId}`
}

/** 把启动器仓库里的密文复制到实例的 black-protected 目录。 */
async function copyCipherIntoInstance(
    instanceId: string,
    projectId: string,
    filename: string,
): Promise<void> {
    const inst = await get(instanceId)
    if (!inst) return
    const dir = protectedDirOf(inst.path, projectId)
    await mkdir(dir, { recursive: true })
    const bytes = await readFile(`${STORE_DIR}/${projectId}/${filename}`, {
        baseDir: BaseDirectory.AppData,
    })
    await writeFile(`${dir}/${filename}`, bytes)
}

/** 读取受保护作品的密文：优先读实例目录，缺失时回退到启动器仓库并补存到实例。 */
async function readCipherFor(
    it: ProtectedInstall,
    instancePath: string,
): Promise<Uint8Array> {
    const inInstance = `${protectedDirOf(instancePath, it.projectId)}/${it.filename}`
    try {
        return await readFile(inInstance)
    } catch {
        const bytes = await readFile(`${STORE_DIR}/${it.projectId}/${it.filename}`, {
            baseDir: BaseDirectory.AppData,
        })
        await mkdir(protectedDirOf(instancePath, it.projectId), { recursive: true })
        await writeFile(inInstance, bytes)
        return bytes
    }
}

/**
 * 启动实例前的准备：
 * 1. 扫描所有绑定，把上次异常退出可能残留的注入文件清掉
 * 2. 给当前实例的每个受保护作品：读密文 → 申请密钥 → 内存解密 → 写入 <实例>/mods/<文件名>
 * 返回本实例注入的文件路径列表。解密/写入失败会抛错（由调用方中止启动并提示）。
 */
export async function prepareProtectedModsForInstance(instanceId: string): Promise<string[]> {
    const items = await loadInstalls()
    if (!items.length) return []

    // 先清理所有实例里残留的注入文件（游戏没在跑的时候它们不应该存在）
    const instancePaths = new Map<string, string>()
    for (const it of items) {
        let p = instancePaths.get(it.instanceId)
        if (!p) {
            try {
                p = (await get(it.instanceId))?.path ?? ''
            } catch {
                p = ''
            }
            instancePaths.set(it.instanceId, p)
        }
        if (p) {
            try {
                await remove(`${modsDirOf(p)}/${it.filename}`)
            } catch {
                // 本来就不存在
            }
        }
    }

    const mine = items.filter((i) => i.instanceId === instanceId)
    if (!mine.length) return []
    const inst = await get(instanceId)
    if (!inst) return []
    const modsDir = modsDirOf(inst.path)
    await mkdir(modsDir, { recursive: true })

    const written: string[] = []
    for (const it of mine) {
        const cipher = await readCipherFor(it, inst.path)
        const plain = await decryptBlackProtected(cipher, it.projectId)
        const target = `${modsDir}/${it.filename}`
        await writeFile(target, plain)
        written.push(target)
    }
    return written
}

/**
 * 游戏进程退出后删除注入的明文 jar。
 * 由 instance.run() 在启动成功后调用；轮询 process_get_by_instance_id 判断是否还在运行。
 */
export async function scheduleProtectedModsCleanup(
    instanceId: string,
    injected: string[],
): Promise<void> {
    if (!injected.length) return
    let seenRunning = false
    let emptyTries = 0

    const cleanup = async () => {
        for (const file of injected) {
            try {
                await remove(file)
            } catch {
                // 已被删除
            }
        }
    }

    const poll = async () => {
        try {
            const pids = (await import('@/helpers/process.js')).get_by_instance_id(instanceId)
            const list = await pids
            if (Array.isArray(list) && list.length > 0) {
                seenRunning = true
                setTimeout(poll, 3000)
                return
            }
            if (seenRunning) {
                await cleanup()
                return
            }
            // 进程可能还没被登记，最多等约 60 秒
            emptyTries += 1
            if (emptyTries > 15) {
                await cleanup()
                return
            }
            setTimeout(poll, 4000)
        } catch {
            setTimeout(poll, 5000)
        }
    }

    setTimeout(poll, 4000)
}