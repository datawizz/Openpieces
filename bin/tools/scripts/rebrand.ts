import { readFileSync, writeFileSync, renameSync, existsSync, cpSync, copyFileSync, unlinkSync, mkdirSync, rmSync, statSync, readdirSync } from 'node:fs'
import { resolve, dirname, basename, relative, extname, join } from 'node:path'

// Minimal chalk replacement — no external dependencies
const identity = (s: string) => s
const chalk = {
    bold: Object.assign((s: string) => `\x1b[1m${s}\x1b[0m`, {
        magenta: (s: string) => `\x1b[1m\x1b[35m${s}\x1b[0m`,
    }),
    red: (s: string) => `\x1b[31m${s}\x1b[0m`,
    green: (s: string) => `\x1b[32m${s}\x1b[0m`,
    yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
    cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
    gray: (s: string) => `\x1b[90m${s}\x1b[0m`,
}

// ─── Configuration ───────────────────────────────────────────────────────────

const BRAND = {
    old: {
        scope: '@activepieces',
        name: 'Activepieces',
        nameLower: 'activepieces',
        envPrefix: 'AP_',
        cdnDomain: 'cdn.activepieces.com',
        cloudDomain: 'cloud.activepieces.com',
        secretsDomain: 'secrets.activepieces.com',
        domain: 'activepieces.com',
        jwtIssuer: 'activepieces',
        configDir: '.activepieces',
        errorClass: 'ActivepiecesError',
        errorFile: 'activepieces-error',
        githubOrg: 'activepieces/activepieces',
    },
    new: {
        scope: '@openpieces',
        name: 'OpenPieces',
        nameLower: 'openpieces',
        envPrefix: 'OP_',
        cdnLocal: '/cdn',
        domain: 'openpieces.com',
        jwtIssuer: 'openpieces',
        configDir: '.openpieces',
        errorClass: 'OpenPiecesError',
        errorFile: 'openpieces-error',
        githubOrg: 'datawizz/openpieces',
    },
} as const

// ─── Dynamic Discovery ──────────────────────────────────────────────────────
// Instead of hardcoding lists, scan the file cache / filesystem at runtime.

function discoverApIdentifiers(fileCache: Map<string, string>): string[] {
    const found = new Set<string>()
    const pattern = /\bAp[A-Z]\w+/g
    for (const [filePath, content] of fileCache) {
        if (!isTs(filePath)) continue
        let m
        while ((m = pattern.exec(content)) !== null) {
            found.add(m[0])
        }
    }
    return [...found].sort()
}

function discoverApFiles(root: string, dir: string, prefix: string): string[] {
    const absDir = resolve(root, dir)
    if (!existsSync(absDir)) return []
    return readdirSync(absDir)
        .filter((f) => f.startsWith(prefix) && /\.(tsx?|ts)$/.test(f))
        .map((f) => f.replace(/\.(tsx?|ts)$/, ''))
}

function discoverApWebFiles(root: string): Array<[string, string]> {
    const results: Array<[string, string]> = []
    const webRoot = resolve(root, 'packages/web/src')
    if (!existsSync(webRoot)) return results
    findApFiles(webRoot, root, results)
    return results
}

function findApFiles(dir: string, root: string, results: Array<[string, string]>): void {
    let entries: string[]
    try { entries = readdirSync(dir) } catch { return }
    for (const entry of entries) {
        if (entry === 'node_modules' || entry === 'dist') continue
        const full = join(dir, entry)
        let st: ReturnType<typeof statSync>
        try { st = statSync(full) } catch { continue }
        if (st.isDirectory()) {
            findApFiles(full, root, results)
        } else if (st.isFile() && /^ap-.*\.(tsx?|ts)$/.test(entry)) {
            const relPath = relative(root, full)
            const newEntry = entry.replace(/^ap-/, 'op-')
            const newPath = relative(root, join(dir, newEntry))
            results.push([relPath, newPath])
        }
    }
}

// ─── Types ───────────────────────────────────────────────────────────────────

type RebrandContext = {
    root: string
    dryRun: boolean
    fileCache: Map<string, string>
    touchedFiles: Set<string>
    stats: { filesModified: number; replacements: number }
    errors: Array<{ file: string; message: string; phase: number }>
    currentPhase: number
}

type PhaseDefinition = {
    number: number
    name: string
    execute: (ctx: RebrandContext) => void
}

// ─── Replacement Primitives ──────────────────────────────────────────────────

function replaceText(ctx: RebrandContext, filePath: string, pattern: RegExp, replacement: string | ((match: string, ...groups: string[]) => string)): number {
    const content = ctx.fileCache.get(filePath)
    if (!content) return 0

    let count = 0
    const newContent = content.replace(pattern, (...args: string[]) => {
        count++
        if (typeof replacement === 'function') {
            return replacement(args[0], ...args.slice(1))
        }
        if (replacement.includes('$')) {
            let result = replacement
            for (let i = 1; i < args.length - 2; i++) {
                result = result.replace(new RegExp(`\\$${i}`, 'g'), args[i] ?? '')
            }
            return result
        }
        return replacement
    })

    if (count > 0) {
        ctx.fileCache.set(filePath, newContent)
        ctx.touchedFiles.add(filePath)
        ctx.stats.replacements += count
    }
    return count
}

function replaceTextSimple(ctx: RebrandContext, filePath: string, oldStr: string, newStr: string): number {
    const content = ctx.fileCache.get(filePath)
    if (!content) return 0

    let count = 0
    let result = content
    let idx = result.indexOf(oldStr)
    while (idx !== -1) {
        result = result.slice(0, idx) + newStr + result.slice(idx + oldStr.length)
        count++
        idx = result.indexOf(oldStr, idx + newStr.length)
    }

    if (count > 0) {
        ctx.fileCache.set(filePath, result)
        ctx.touchedFiles.add(filePath)
        ctx.stats.replacements += count
    }
    return count
}

function replaceInAllFiles(ctx: RebrandContext, pattern: RegExp, replacement: string | ((match: string, ...groups: string[]) => string), filter?: (path: string) => boolean): number {
    let total = 0
    for (const [filePath] of ctx.fileCache) {
        if (filter && !filter(filePath)) continue
        total += replaceText(ctx, filePath, pattern, replacement)
    }
    return total
}

function replaceStringInAllFiles(ctx: RebrandContext, oldStr: string, newStr: string, filter?: (path: string) => boolean): number {
    let total = 0
    for (const [filePath] of ctx.fileCache) {
        if (filter && !filter(filePath)) continue
        total += replaceTextSimple(ctx, filePath, oldStr, newStr)
    }
    return total
}

function replaceInJson(ctx: RebrandContext, filePath: string, transformFn: (data: Record<string, unknown>) => void): void {
    const content = ctx.fileCache.get(filePath)
    if (!content) return

    try {
        const data = JSON.parse(content)
        transformFn(data)
        const newContent = JSON.stringify(data, null, 2) + '\n'
        if (newContent !== content) {
            ctx.fileCache.set(filePath, newContent)
            ctx.touchedFiles.add(filePath)
            ctx.stats.replacements++
        }
    }
    catch (err) {
        ctx.errors.push({ file: filePath, message: `JSON parse error: ${err}`, phase: ctx.currentPhase })
    }
}

function doRenameFile(ctx: RebrandContext, oldPath: string, newPath: string): void {
    const absOld = resolve(ctx.root, oldPath)
    const absNew = resolve(ctx.root, newPath)

    if (absOld === absNew) return

    if (!ctx.dryRun) {
        if (!existsSync(absOld)) {
            ctx.errors.push({ file: absOld, message: 'File not found for rename', phase: ctx.currentPhase })
            return
        }
        mkdirSync(dirname(absNew), { recursive: true })
        if (existsSync(absNew)) {
            rmSync(absNew, { recursive: true, force: true })
        }
        renameSync(absOld, absNew)
    }

    const cached = ctx.fileCache.get(absOld)
    if (cached !== undefined) {
        ctx.fileCache.delete(absOld)
        ctx.fileCache.set(absNew, cached)
    }
    ctx.touchedFiles.add(absNew)
    ctx.stats.filesModified++
    log(chalk.yellow(`  rename: ${relative(ctx.root, absOld)} -> ${relative(ctx.root, absNew)}`))
}

function doDeleteFile(ctx: RebrandContext, filePath: string): void {
    const abs = resolve(ctx.root, filePath)
    if (!ctx.dryRun && existsSync(abs)) {
        unlinkSync(abs)
    }
    ctx.fileCache.delete(abs)
    ctx.stats.filesModified++
    log(chalk.red(`  delete: ${relative(ctx.root, abs)}`))
}

// ─── File Filters ────────────────────────────────────────────────────────────

function isSelf(p: string): boolean {
    return p.endsWith('rebrand.ts') || p.endsWith('rebrand.md') || p.includes('rebrand (from backup)')
}

function isTs(p: string): boolean {
    return /\.(ts|tsx|mts|mjs)$/.test(p) && !isSelf(p)
}

function isShell(p: string): boolean {
    return p.endsWith('.sh')
}

function isYaml(p: string): boolean {
    return /\.(ya?ml)$/.test(p)
}

function isEnvFile(p: string): boolean {
    return basename(p).startsWith('.env')
}

function isDockerCompose(p: string): boolean {
    return p.includes('docker') && isYaml(p)
}

function isHelmTemplate(p: string): boolean {
    return p.endsWith('.tpl')
}

function isMdx(p: string): boolean {
    return p.endsWith('.mdx')
}

function isHtml(p: string): boolean {
    return p.endsWith('.html')
}

function isJson(p: string): boolean {
    return p.endsWith('.json')
}

function isPackageJson(p: string): boolean {
    return basename(p) === 'package.json'
}

function isDockerfile(p: string): boolean {
    return basename(p) === 'Dockerfile'
}

function isMakefile(p: string): boolean {
    return basename(p) === 'Makefile'
}

function isNix(p: string): boolean {
    return p.endsWith('.nix')
}

function isGitignoreFile(p: string): boolean {
    return basename(p) === '.gitignore'
}

function isLicenseFile(p: string): boolean {
    return basename(p) === 'LICENSE'
}

function isLockfile(p: string): boolean {
    return p.endsWith('.lock') || basename(p) === 'pnpm-lock.yaml'
}

// ─── Logging ─────────────────────────────────────────────────────────────────

function log(msg: string): void {
    console.log(msg)
}

function logPhaseHeader(phase: PhaseDefinition, dryRun: boolean): void {
    const prefix = dryRun ? chalk.cyan('[DRY RUN] ') : ''
    log(`\n${prefix}${chalk.bold(`Phase ${phase.number}: ${phase.name}`)}`)
    log(chalk.gray('-'.repeat(60)))
}

function logPhaseStats(ctx: RebrandContext): void {
    const touched = ctx.touchedFiles.size
    log(chalk.gray(`  -> ${touched} files modified, ${ctx.stats.replacements} replacements`))
}

// ─── Phase Implementations ───────────────────────────────────────────────────

function phase1EnvVarPrefix(ctx: RebrandContext): void {
    const tsFilter = (p: string) => isTs(p)
    const shellEnvDockerFilter = (p: string) => isShell(p) || isEnvFile(p) || isYaml(p) || isDockerfile(p) || isMdx(p) || isHelmTemplate(p)

    // TS: process.env.AP_* -> process.env.OP_*
    replaceInAllFiles(ctx, /process\.env\.AP_/g, 'process.env.OP_', tsFilter)

    // TS: process.env['AP_*'] -> process.env['OP_*']
    replaceInAllFiles(ctx, /process\.env\['AP_/g, "process.env['OP_", tsFilter)

    // TS: string literals 'AP_...' and "AP_..."
    replaceInAllFiles(ctx, /'AP_(\w+)'/g, "'OP_$1'", tsFilter)
    replaceInAllFiles(ctx, /"AP_(\w+)"/g, '"OP_$1"', tsFilter)

    // TS: bare prefix used in concatenation ('AP_' + prop)
    replaceStringInAllFiles(ctx, "'AP_'", "'OP_'", tsFilter)
    replaceStringInAllFiles(ctx, '"AP_"', '"OP_"', tsFilter)

    // TS: template literal prefix (`AP_${prop}`)
    replaceInAllFiles(ctx, /`AP_\$/g, '`OP_$', tsFilter)

    // Shell, env files, yaml, docker, docs, helm: AP_ prefix
    replaceInAllFiles(ctx, /\bAP_/g, 'OP_', shellEnvDockerFilter)

    // Env var VALUES (not just prefixes)
    const envFilter = (p: string) => isEnvFile(p)
    replaceStringInAllFiles(ctx, 'DATABASE=activepieces', 'DATABASE=openpieces', envFilter)
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', '', envFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', envFilter)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', envFilter)
}

function phase2PackageScope(ctx: RebrandContext): void {
    // Update all package.json files with JSON-aware manipulation
    for (const [filePath] of ctx.fileCache) {
        if (!isPackageJson(filePath)) continue

        replaceInJson(ctx, filePath, (data) => {
            // Rename package name
            if (typeof data.name === 'string') {
                if (data.name.startsWith('@activepieces/')) {
                    data.name = data.name.replace('@activepieces/', '@openpieces/')
                }
                else if (data.name === 'activepieces') {
                    data.name = 'openpieces'
                }
            }

            // Rename dependency keys
            for (const depsKey of ['dependencies', 'devDependencies', 'peerDependencies']) {
                const deps = data[depsKey]
                if (deps && typeof deps === 'object') {
                    const depsObj = deps as Record<string, string>
                    const keys = Object.keys(depsObj)
                    for (const key of keys) {
                        if (key.startsWith('@activepieces/')) {
                            const newKey = key.replace('@activepieces/', '@openpieces/')
                            depsObj[newKey] = depsObj[key]
                            delete depsObj[key]
                        }
                    }
                }
            }

            // Rename script values (root package.json)
            if (data.scripts && typeof data.scripts === 'object') {
                const scripts = data.scripts as Record<string, string>
                for (const [key, val] of Object.entries(scripts)) {
                    if (typeof val === 'string' && val.includes('@activepieces/')) {
                        scripts[key] = val.replace(/@activepieces\//g, '@openpieces/')
                    }
                }
            }
        })
    }

    // Build config text replacements
    replaceStringInAllFiles(ctx, '@activepieces/engine', '@openpieces/engine', (p) => {
        const b = basename(p)
        return b === 'turbo.json' || b === 'Dockerfile'
    })
    replaceStringInAllFiles(ctx, '@activepieces/piece-', '@openpieces/piece-', (p) => {
        const b = basename(p)
        return b === 'turbo.json' || b === 'Dockerfile'
    })
    replaceStringInAllFiles(ctx, '@activepieces:registry', '@openpieces:registry', (p) => basename(p) === '.npmrc')

    // piece-script-utils.ts NON_PIECES_PACKAGES
    replaceInAllFiles(ctx, /@activepieces\//g, '@openpieces/', (p) => p.includes('piece-script-utils') && !isSelf(p))

    // Piece directory rename — re-key all cached files under the old path
    const oldPieceDir = 'packages/pieces/community/activepieces'
    const newPieceDir = 'packages/pieces/community/openpieces'
    const absOldPieceDir = resolve(ctx.root, oldPieceDir)
    const absNewPieceDir = resolve(ctx.root, newPieceDir)
    if (existsSync(absOldPieceDir) || ctx.dryRun) {
        // Re-key all cached file entries under the old directory to the new path
        const keysToMove: Array<[string, string]> = []
        for (const key of ctx.fileCache.keys()) {
            if (key.startsWith(absOldPieceDir + '/')) {
                keysToMove.push([key, key.replace(absOldPieceDir, absNewPieceDir)])
            }
        }
        doRenameFile(ctx, oldPieceDir, newPieceDir)
        for (const [oldKey, newKey] of keysToMove) {
            const content = ctx.fileCache.get(oldKey)
            if (content !== undefined) {
                ctx.fileCache.delete(oldKey)
                ctx.fileCache.set(newKey, content)
            }
        }
    }

    // Fix the renamed piece's package.json (was missed by the loop above since it was under old path)
    const piecePkgPath = resolve(ctx.root, 'packages/pieces/community/openpieces/package.json')
    if (ctx.fileCache.has(piecePkgPath)) {
        replaceInJson(ctx, piecePkgPath, (data) => {
            if (typeof data.name === 'string') {
                data.name = data.name.replace('@activepieces/', '@openpieces/')
            }
            for (const depsKey of ['dependencies', 'devDependencies', 'peerDependencies']) {
                const deps = data[depsKey]
                if (deps && typeof deps === 'object') {
                    const depsObj = deps as Record<string, string>
                    for (const key of Object.keys(depsObj)) {
                        if (key.startsWith('@activepieces/')) {
                            depsObj[key.replace('@activepieces/', '@openpieces/')] = depsObj[key]
                            delete depsObj[key]
                        }
                    }
                }
            }
        })
    }

    // Update the renamed piece's source
    const pieceIndexPath = resolve(ctx.root, 'packages/pieces/community/openpieces/src/index.ts')
    if (ctx.fileCache.has(pieceIndexPath) || ctx.dryRun) {
        replaceTextSimple(ctx, pieceIndexPath, 'export const activepieces', 'export const openpieces')
        replaceTextSimple(ctx, pieceIndexPath, "'Activepieces Platform'", "'OpenPieces Platform'")
        replaceTextSimple(ctx, pieceIndexPath, "displayName: 'Activepieces'", "displayName: 'OpenPieces'")
    }

    log(chalk.yellow('\n  WARNING: After this phase, delete pnpm-lock.yaml and run pnpm install'))
}

function phase3SourceImports(ctx: RebrandContext): void {
    // Bulk replace @activepieces/ -> @openpieces/ in all TS files (isTs excludes self)
    replaceInAllFiles(ctx, /@activepieces\//g, '@openpieces/', isTs)

    // Also in build tool scripts (some are .ts but also catch .js)
    replaceInAllFiles(ctx, /@activepieces\//g, '@openpieces/', (p) => p.includes('bin/tools/') && !isSelf(p))

    // tsconfig path aliases (JSON files with @activepieces/ paths)
    replaceInAllFiles(ctx, /@activepieces\//g, '@openpieces/', (p) =>
        basename(p).startsWith('tsconfig') && isJson(p),
    )
}

function phase4ErrorClassAndProviders(ctx: RebrandContext): void {
    // 4a: Rename error file
    const errorDir = 'packages/shared/src/lib/core/common'
    const oldFile = `${errorDir}/activepieces-error.ts`
    const newFile = `${errorDir}/openpieces-error.ts`
    if (existsSync(resolve(ctx.root, oldFile)) || ctx.dryRun) {
        doRenameFile(ctx, oldFile, newFile)
    }

    // Replace ActivepiecesError -> OpenPiecesError everywhere
    replaceInAllFiles(ctx, /\bActivepiecesError\b/g, 'OpenPiecesError', isTs)

    // Update all import paths referencing the renamed error file
    replaceStringInAllFiles(ctx, '/activepieces-error', '/openpieces-error', (p) =>
        isTs(p) && p.includes('packages/shared'),
    )

    // 4b: AI provider identifiers
    replaceInAllFiles(ctx, /\bACTIVEPIECES\s*=\s*'activepieces'/g, "OPENPIECES = 'openpieces'", isTs)
    replaceInAllFiles(ctx, /\bAIProviderName\.ACTIVEPIECES\b/g, 'AIProviderName.OPENPIECES', isTs)

    // Type names
    replaceInAllFiles(ctx, /\bActivePiecesProviderAuthConfig\b/g, 'OpenPiecesProviderAuthConfig', isTs)
    replaceInAllFiles(ctx, /\bActivePiecesProviderConfig\b/g, 'OpenPiecesProviderConfig', isTs)

    // 4c: AppSumo enums
    replaceInAllFiles(ctx, /APPSUMO_ACTIVEPIECES_TIER/g, 'APPSUMO_OPENPIECES_TIER', isTs)
    replaceInAllFiles(ctx, /appsumo_activepieces_tier/g, 'appsumo_openpieces_tier', isTs)

    // 4d: All-caps variable names (ACTIVEPIECES_PROVIDER_CONFIG, etc.)
    replaceInAllFiles(ctx, /\bACTIVEPIECES_/g, 'OPENPIECES_', isTs)

    // 4e: Stripe sample data: WWW.ACTIVEPIECES.COM
    replaceStringInAllFiles(ctx, 'WWW.ACTIVEPIECES.COM', 'WWW.OPENPIECES.COM', isTs)
}

function renameDirectoryWithCacheRekey(ctx: RebrandContext, oldDir: string, newDir: string): void {
    const absOld = resolve(ctx.root, oldDir)
    const absNew = resolve(ctx.root, newDir)
    if (!existsSync(absOld) && !ctx.dryRun) return

    const keysToMove: Array<[string, string]> = []
    for (const key of ctx.fileCache.keys()) {
        if (key.startsWith(absOld + '/')) {
            keysToMove.push([key, key.replace(absOld, absNew)])
        }
    }
    doRenameFile(ctx, oldDir, newDir)
    for (const [oldKey, newKey] of keysToMove) {
        const content = ctx.fileCache.get(oldKey)
        if (content !== undefined) {
            ctx.fileCache.delete(oldKey)
            ctx.fileCache.set(newKey, content)
        }
    }
}

function phase4bApPrefixRenames(ctx: RebrandContext): void {
    // Step 1: Discover and rename all ap-* directories under packages/web/
    const webDirs: Array<[string, string]> = []
    for (const key of ctx.fileCache.keys()) {
        const rel = relative(ctx.root, key)
        const match = rel.match(/^(packages\/web\/.*\/)(ap-[^/]+)\//)
        if (match) {
            const oldDir = match[1] + match[2]
            const newDir = match[1] + match[2].replace(/^ap-/, 'op-')
            if (!webDirs.some(([o]) => o === oldDir)) {
                webDirs.push([oldDir, newDir])
            }
        }
    }
    for (const [oldDir, newDir] of webDirs) {
        // Rename individual ap-* files inside the directory first
        const absDir = resolve(ctx.root, oldDir)
        if (existsSync(absDir) || ctx.dryRun) {
            for (const key of [...ctx.fileCache.keys()]) {
                if (!key.startsWith(absDir + '/')) continue
                const fileName = basename(key)
                if (fileName.startsWith('ap-')) {
                    const newFileName = fileName.replace(/^ap-/, 'op-')
                    doRenameFile(ctx, relative(ctx.root, key), relative(ctx.root, join(dirname(key), newFileName)))
                }
            }
        }
        renameDirectoryWithCacheRekey(ctx, oldDir, newDir)
    }

    // Step 2: Discover and rename ap-* files in MCP tools directory
    const mcpToolFiles = discoverApFiles(ctx.root, 'packages/server/api/src/app/mcp/tools', 'ap-')
    for (const toolName of mcpToolFiles) {
        const opName = toolName.replace(/^ap-/, 'op-')
        doRenameFile(ctx,
            `packages/server/api/src/app/mcp/tools/${toolName}.ts`,
            `packages/server/api/src/app/mcp/tools/${opName}.ts`,
        )
    }

    // Step 3: Discover and rename ap-* files anywhere under packages/web/
    const webFileRenames = discoverApWebFiles(ctx.root)
    for (const [oldPath, newPath] of webFileRenames) {
        doRenameFile(ctx, oldPath, newPath)
    }

    // Step 4: Fix all import paths referencing renamed ap-* files
    // Only match relative paths (starting with ./ or ../) to avoid rewriting URLs like https://ap-northeast-1.recall.ai
    replaceInAllFiles(ctx, /(['"]\.\.?\/[^'"]*\/)ap-([a-z][a-z0-9-]*)(['"])/g, '$1op-$2$3', isTs)
    replaceInAllFiles(ctx, /(['"]\.\.?\/)ap-([a-z][a-z0-9-]*)(['"])/g, '$1op-$2$3', isTs)

    // Step 5: Rename PascalCase Ap* identifiers -> Op* (dynamically discovered)
    const apIdentifiers = discoverApIdentifiers(ctx.fileCache)
    if (apIdentifiers.length > 0) {
        log(chalk.gray(`  Discovered ${apIdentifiers.length} Ap* identifiers to rename`))
        const identifierPattern = new RegExp(`\\b(${apIdentifiers.join('|')})\\b`, 'g')
        replaceInAllFiles(ctx, identifierPattern, (match: string) => {
            return 'Op' + match.slice(2)
        }, isTs)
    }

    // Step 6: Rename MCP tool name strings ap_* -> op_* (dynamic)
    replaceInAllFiles(ctx, /\bap_([a-z][a-z0-9_]*)\b/g, 'op_$1', isTs)

    // Step 7: Rename AP_NODE_SIZE -> OP_NODE_SIZE
    replaceInAllFiles(ctx, /\bAP_NODE_SIZE\b/g, 'OP_NODE_SIZE')

    // Step 8: Rename activepiecesTools export
    replaceInAllFiles(ctx, /\bactivepiecesTools\b/g, 'openpiecesTools', isTs)
}

function phase5ViteAndWebBranding(ctx: RebrandContext): void {
    // Vite config
    const viteFilter = (p: string) => p.includes('vite.config') && !isSelf(p)
    replaceStringInAllFiles(ctx, "AP_TITLE = 'Activepieces'", "OP_TITLE = 'OpenPieces'", viteFilter)
    replaceStringInAllFiles(ctx, 'AP_TITLE', 'OP_TITLE', viteFilter)
    replaceStringInAllFiles(ctx, "AP_FAVICON = 'https://activepieces.com/favicon.ico'", "OP_FAVICON = '/cdn/brand/logo.svg'", viteFilter)
    replaceStringInAllFiles(ctx, 'AP_FAVICON', 'OP_FAVICON', viteFilter)
    replaceStringInAllFiles(ctx, "'@activepieces/shared'", "'@openpieces/shared'", viteFilter)
    replaceStringInAllFiles(ctx, "'@activepieces/pieces-framework'", "'@openpieces/pieces-framework'", viteFilter)

    // Web UI display strings
    const webFilter = (p: string) => p.includes('packages/web/') && isTs(p)

    replaceInAllFiles(ctx, /'Activepieces'/g, "'OpenPieces'", webFilter)
    replaceInAllFiles(ctx, /"Activepieces"/g, '"OpenPieces"', webFilter)
    replaceInAllFiles(ctx, /'Activepieces Bot'/g, "'OpenPieces Bot'", webFilter)
    replaceInAllFiles(ctx, /"Activepieces Bot"/g, '"OpenPieces Bot"', webFilter)

    // Cloud code removal
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', '', webFilter)

    // Web URLs
    replaceStringInAllFiles(ctx, 'activepieces.com/pricing', 'openpieces.com/pricing', webFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com/docs', 'openpieces.com/docs', webFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com/sales', 'openpieces.com/sales', webFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', webFilter)

    // Broad lowercase catch-all for web code (variable names, query params, object keys, branding)
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', webFilter)

    // Web locale translation JSON files
    const localeFilter = (p: string) => p.includes('locales/') && isJson(p)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', localeFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', localeFilter)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', localeFilter)
}

function phase6ServerBrandingAndCdn(ctx: RebrandContext): void {
    // CDN asset bundling: copy assets/cdn/ -> packages/web/public/cdn/
    const cdnSrc = resolve(ctx.root, 'assets/cdn')
    const cdnDest = resolve(ctx.root, 'packages/web/public/cdn')

    if (!ctx.dryRun) {
        if (existsSync(cdnSrc)) {
            mkdirSync(cdnDest, { recursive: true })
            cpSync(cdnSrc, cdnDest, { recursive: true })
            log(chalk.green('  Copied assets/cdn/ -> packages/web/public/cdn/ (bundled locally)'))

            // Copy activepieces.png as openpieces.png
            const oldLogo = resolve(cdnDest, 'pieces/activepieces.png')
            const newLogo = resolve(cdnDest, 'pieces/openpieces.png')
            if (existsSync(oldLogo)) {
                copyFileSync(oldLogo, newLogo)
                log(chalk.green('  Copied activepieces.png -> openpieces.png'))
            }
        }
        else {
            log(chalk.yellow('  WARNING: assets/cdn/ not found, skipping CDN asset copy'))
        }
    }
    else {
        log(chalk.cyan('  Would copy assets/cdn/ -> packages/web/public/cdn/'))
    }

    // Replace CDN URLs with local paths in ALL files (excluding self)
    replaceInAllFiles(ctx, /https?:\/\/cdn\.activepieces\.com\//g, '/cdn/', (p) => !isSelf(p))

    // Server defaults
    const serverFilter = (p: string) => p.includes('packages/server/') && isTs(p)

    replaceStringInAllFiles(ctx, "websiteName: 'Activepieces'", "websiteName: 'OpenPieces'", serverFilter)

    // JWT issuer (server + CLI)
    replaceStringInAllFiles(ctx, "ISSUER = 'activepieces'", "ISSUER = 'openpieces'", isTs)
    replaceStringInAllFiles(ctx, "issuer: 'activepieces'", "issuer: 'openpieces'", serverFilter)

    // Config directory
    replaceStringInAllFiles(ctx, "'.activepieces'", "'.openpieces'", serverFilter)

    // flag.service.ts URLs
    replaceStringInAllFiles(ctx, 'activepieces.com/privacy', 'openpieces.com/privacy', serverFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com/terms', 'openpieces.com/terms', serverFilter)

    // GitHub version check URL
    replaceStringInAllFiles(ctx, 'activepieces/activepieces', 'datawizz/openpieces', serverFilter)

    // Swagger and external docs
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', serverFilter)

    // Shared package URLs
    const sharedFilter = (p: string) => p.includes('packages/shared/') && isTs(p)
    replaceStringInAllFiles(ctx, "'https://community.activepieces.com'", "'https://community.openpieces.com'", sharedFilter)
    replaceStringInAllFiles(ctx, "'https://feedback.activepieces.com'", "'https://feedback.openpieces.com'", sharedFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', sharedFilter)

    // Delete ap-axios.ts (hardcodes cloud API we don't run)
    const apAxiosPath = 'packages/server/api/src/app/helper/ap-axios.ts'
    if (existsSync(resolve(ctx.root, apAxiosPath)) || ctx.dryRun) {
        doDeleteFile(ctx, apAxiosPath)
    }

    // Cloud OAuth proxy removal
    replaceStringInAllFiles(ctx, 'secrets.activepieces.com', '', isTs)

    // Cloud domain references removal
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', '', serverFilter)

    // MCP service branding
    replaceStringInAllFiles(ctx, "'Activepieces'", "'OpenPieces'", (p) => p.includes('mcp') && isTs(p))

    // Remaining brand strings in server
    replaceInAllFiles(ctx, /'Activepieces'/g, "'OpenPieces'", serverFilter)
    replaceInAllFiles(ctx, /"Activepieces"/g, '"OpenPieces"', serverFilter)

    // Observability service names
    replaceStringInAllFiles(ctx, "'activepieces-api'", "'openpieces-api'", serverFilter)
    replaceStringInAllFiles(ctx, "'activepieces-worker'", "'openpieces-worker'", serverFilter)
    replaceStringInAllFiles(ctx, "service: 'activepieces'", "service: 'openpieces'", serverFilter)

    // MCP URI scheme
    replaceStringInAllFiles(ctx, 'activepieces://', 'openpieces://', serverFilter)

    // S3 test key prefix
    replaceStringInAllFiles(ctx, "'activepieces-", "'openpieces-", serverFilter)

    // Broad catch-all for remaining lowercase in server
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', serverFilter)

    // Remove cloud API base from piece-script-utils
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', '', (p) => p.includes('bin/tools/') && !isSelf(p))
}

function phase7DockerHelmPulumi(ctx: RebrandContext): void {
    const dockerFilter = (p: string) => p.includes('docker/')
    const helmFilter = (p: string) => p.includes('deploy/') && (isYaml(p) || isHelmTemplate(p) || isTs(p))

    // Docker
    replaceStringInAllFiles(ctx, 'service=activepieces', 'service=openpieces', isDockerfile)
    replaceStringInAllFiles(ctx, 'activepieces-app', 'openpieces-app', dockerFilter)
    replaceStringInAllFiles(ctx, 'activepieces-worker', 'openpieces-worker', dockerFilter)
    replaceStringInAllFiles(ctx, 'Starting Activepieces', 'Starting OpenPieces', dockerFilter)
    replaceStringInAllFiles(ctx, 'activepieces_redis_data', 'openpieces_redis_data', dockerFilter)
    replaceStringInAllFiles(ctx, 'activepieces_postgres_data', 'openpieces_postgres_data', dockerFilter)

    // Docker compose project/network/container names
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', dockerFilter)

    // Dockerfile turbo filter names
    replaceStringInAllFiles(ctx, '@activepieces/', '@openpieces/', isDockerfile)

    // Docker entrypoint JWT issuer
    replaceStringInAllFiles(ctx, "'activepieces'", "'openpieces'", (p) => p.includes('docker-entrypoint'))
    replaceStringInAllFiles(ctx, '"activepieces"', '"openpieces"', (p) => p.includes('docker-entrypoint'))

    // Helm chart directory rename — re-key cached files
    const oldHelmDir = 'deploy/activepieces-helm'
    const newHelmDir = 'deploy/openpieces-helm'
    const absOldHelm = resolve(ctx.root, oldHelmDir)
    const absNewHelm = resolve(ctx.root, newHelmDir)
    if (existsSync(absOldHelm) || ctx.dryRun) {
        const helmKeysToMove: Array<[string, string]> = []
        for (const key of ctx.fileCache.keys()) {
            if (key.startsWith(absOldHelm + '/')) {
                helmKeysToMove.push([key, key.replace(absOldHelm, absNewHelm)])
            }
        }
        doRenameFile(ctx, oldHelmDir, newHelmDir)
        for (const [oldKey, newKey] of helmKeysToMove) {
            const content = ctx.fileCache.get(oldKey)
            if (content !== undefined) {
                ctx.fileCache.delete(oldKey)
                ctx.fileCache.set(newKey, content)
            }
        }
    }

    // Helm chart content
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', helmFilter)
    replaceStringInAllFiles(ctx, 'ghcr.io/activepieces/activepieces', 'ghcr.io/datawizz/openpieces', helmFilter)
    replaceStringInAllFiles(ctx, 'activepiecesConfig', 'openpiecesConfig', helmFilter)
    replaceStringInAllFiles(ctx, 'activepiecesEnvVariables', 'openpiecesEnvVariables', helmFilter)
    replaceStringInAllFiles(ctx, 'activepieces-config-secrets', 'openpieces-config-secrets', helmFilter)
    replaceStringInAllFiles(ctx, 'activepieces-auth-secrets', 'openpieces-auth-secrets', helmFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', helmFilter)

    // Pulumi file renames
    const pulumiDevOld = 'deploy/pulumi/Pulumi.activepieces-dev.yaml'
    const pulumiDevNew = 'deploy/pulumi/Pulumi.openpieces-dev.yaml'
    if (existsSync(resolve(ctx.root, pulumiDevOld)) || ctx.dryRun) {
        doRenameFile(ctx, pulumiDevOld, pulumiDevNew)
    }

    const pulumiProdOld = 'deploy/pulumi/Pulumi.activepieces-prod.yaml'
    const pulumiProdNew = 'deploy/pulumi/Pulumi.openpieces-prod.yaml'
    if (existsSync(resolve(ctx.root, pulumiProdOld)) || ctx.dryRun) {
        doRenameFile(ctx, pulumiProdOld, pulumiProdNew)
    }

    // Pulumi content
    const pulumiFilter = (p: string) => p.includes('deploy/pulumi/')
    replaceStringInAllFiles(ctx, 'activepieces/activepieces', 'datawizz/openpieces', pulumiFilter)
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', pulumiFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', pulumiFilter)

    // Pulumi yaml config key prefix
    replaceStringInAllFiles(ctx, 'activepieces:', 'openpieces:', (p) => p.includes('Pulumi.') && isYaml(p))

    // Makefile
    replaceStringInAllFiles(ctx, 'activepieces:local', 'openpieces:local', isMakefile)
    replaceStringInAllFiles(ctx, 'activepieces-benchmark', 'openpieces-benchmark', isMakefile)
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', isMakefile)

    // .gitignore
    replaceStringInAllFiles(ctx, 'activepieces-engine', 'openpieces-engine', isGitignoreFile)

    // LICENSE
    replaceStringInAllFiles(ctx, 'Activepieces Inc', 'OpenPieces Inc', isLicenseFile)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', isLicenseFile)
}

function phase8PieceRefsAndEmails(ctx: RebrandContext): void {
    const piecesFilter = (p: string) => p.includes('packages/pieces/') && isTs(p)

    // Monday helper function rename
    replaceStringInAllFiles(ctx, 'convertMondayColumnToActivepiecesProp', 'convertMondayColumnToOpenPiecesProp', piecesFilter)

    // Piece webhook names, auth descriptions, and test data
    replaceInAllFiles(ctx, /'Activepieces'/g, "'OpenPieces'", piecesFilter)
    replaceInAllFiles(ctx, /"Activepieces"/g, '"OpenPieces"', piecesFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', piecesFilter)

    // Piece auth docs with cloud URLs
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', 'openpieces.com', piecesFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', piecesFilter)

    // Power BI / GitLab specific
    replaceStringInAllFiles(ctx, 'ActivepiecesDataset', 'OpenPiecesDataset', piecesFilter)
    replaceStringInAllFiles(ctx, 'Activepieces Testing', 'OpenPieces Testing', piecesFilter)

    // Broad catch-all for remaining lowercase in piece TS files
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', piecesFilter)

    // GitHub username in piece authors
    replaceStringInAllFiles(ctx, 'AbdulTheActivePiecer', 'AbdulTheOpenPiecer', piecesFilter)

    // Piece i18n translation JSON files (URLs and capitalized brand name only — preserves x-activepieces- headers)
    const i18nFilter = (p: string) => p.includes('/i18n/') && isJson(p)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', i18nFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', i18nFilter)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', i18nFilter)

    // Mangled/typo translations in i18n files
    replaceStringInAllFiles(ctx, 'Activepiecs', 'OpenPieces', i18nFilter)
    replaceStringInAllFiles(ctx, 'Activepiëfficiënten', 'OpenPieces', i18nFilter)

    // Email templates
    const emailFilter = (p: string) => p.includes('assets/emails') && isHtml(p)
    replaceStringInAllFiles(ctx, 'www.activepieces.com', 'www.openpieces.com', emailFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', emailFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', emailFilter)
}

function phase9TestFixturesAndBinScripts(ctx: RebrandContext): void {
    const testFilter = (p: string) => p.includes('tests-e2e/') || (p.includes('test/') && isTs(p))
    const binFilter = (p: string) => p.includes('bin/') && (isShell(p) || isTs(p)) && !isSelf(p)

    // E2E test fixtures
    replaceStringInAllFiles(ctx, 'test@activepieces.com', 'test@openpieces.com', testFilter)
    replaceStringInAllFiles(ctx, 'bench@activepieces.com', 'bench@openpieces.com', (p) => (isShell(p) || isTs(p)) && !isSelf(p))
    replaceStringInAllFiles(ctx, 'Get started with Activepieces', 'Get started with OpenPieces', testFilter)
    replaceStringInAllFiles(ctx, 'app.activepieces.com', 'app.openpieces.com', testFilter)
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', '', testFilter)

    // Server test fixtures
    replaceStringInAllFiles(ctx, "'activepieces'", "'openpieces'", (p) => p.includes('test/') && isTs(p) && p.includes('auth'))
    replaceStringInAllFiles(ctx, "issuer: 'activepieces'", "issuer: 'openpieces'", testFilter)

    // Bin scripts
    replaceStringInAllFiles(ctx, '@activepieces/', '@openpieces/', binFilter)
    replaceStringInAllFiles(ctx, '~/.activepieces', '~/.openpieces', binFilter)
    replaceStringInAllFiles(ctx, 'activepieces_redis_data', 'openpieces_redis_data', binFilter)
    replaceStringInAllFiles(ctx, 'activepieces_postgres_data', 'openpieces_postgres_data', binFilter)
    replaceStringInAllFiles(ctx, 'activepieces-benchmark', 'openpieces-benchmark', binFilter)
    replaceStringInAllFiles(ctx, 'bench@activepieces.com', 'bench@openpieces.com', binFilter)

    // Checkly config
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', '', (p) => p.includes('checkly'))

    // Remaining activepieces refs in bin/test
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', binFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', binFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', testFilter)

    // CLI package (packages/cli/ is not under bin/)
    const cliFilter = (p: string) => p.includes('packages/cli/') && isTs(p)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', cliFilter)
    replaceStringInAllFiles(ctx, 'cloud.activepieces.com', '', cliFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', cliFilter)
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', cliFilter)
}

function phaseGitHubWorkflows(ctx: RebrandContext): void {
    const ghFilter = (p: string) => p.includes('.github/') && isYaml(p)

    // Repository references
    replaceStringInAllFiles(ctx, 'activepieces/activepieces', 'datawizz/openpieces', ghFilter)

    // Email addresses
    replaceStringInAllFiles(ctx, '@activepieces.com', '@openpieces.com', ghFilter)

    // Remaining lowercase
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', ghFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', ghFilter)
}

function phaseLockFileCleanup(ctx: RebrandContext): void {
    for (const [filePath, content] of ctx.fileCache) {
        if (!isLockfile(filePath)) continue
        if (content.includes('activepieces')) {
            doDeleteFile(ctx, relative(ctx.root, filePath))
        }
    }
}

function isMd(p: string): boolean {
    return p.endsWith('.md')
}

function isTxt(p: string): boolean {
    return p.endsWith('.txt')
}

function phase10Documentation(ctx: RebrandContext): void {
    const docsFilter = (p: string) => p.includes('docs/') && (isMdx(p) || isJson(p))

    // All README.md and markdown files everywhere (not just root)
    const allMdFilter = (p: string) => isMd(p) && !isSelf(p)

    // All .txt files (e.g. Helm NOTES.txt)
    const allTxtFilter = (p: string) => isTxt(p) && !isSelf(p)

    // docs.json and openapi.json
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', docsFilter)
    replaceStringInAllFiles(ctx, 'activepieces/activepieces', 'datawizz/openpieces', docsFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', docsFilter)
    replaceStringInAllFiles(ctx, '@activepieces/', '@openpieces/', docsFilter)

    // Env vars in docs code examples
    replaceInAllFiles(ctx, /\bAP_/g, 'OP_', (p) => isMdx(p) && p.includes('docs/'))

    // All markdown files — URLs, scope, brand
    replaceStringInAllFiles(ctx, '@activepieces/', '@openpieces/', allMdFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', allMdFilter)
    replaceStringInAllFiles(ctx, 'activepieces/activepieces', 'datawizz/openpieces', allMdFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', allMdFilter)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', allMdFilter)

    // All .txt files
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', allTxtFilter)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', allTxtFilter)

    // .devcontainer and .claude config files
    const configFilter = (p: string) => (p.includes('.devcontainer') || p.includes('.claude')) && (isJson(p) || isMd(p)) && !isSelf(p)
    replaceStringInAllFiles(ctx, '@activepieces/', '@openpieces/', configFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', configFilter)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', configFilter)

    // Database name references in docs
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', docsFilter)

    // MDX files - remaining lowercased references
    replaceInAllFiles(ctx, /\bactivepieces\b/g, 'openpieces', (p) => isMdx(p))

    // camelCase identifiers everywhere (activePiecesUrl, activepiecesEnv, etc.)
    replaceInAllFiles(ctx, /\bactivePieces\w*/g, (match: string) => {
        return 'openPieces' + match.slice(12)
    }, (p) => !isSelf(p))

    // camelCase singular: activePieceAuth -> openPieceAuth
    replaceInAllFiles(ctx, /\bactivePiece([A-Z]\w*)/g, 'openPiece$1', (p) => !isSelf(p))

    // Embedded singular: buildActivepieceType -> buildOpenpieceType
    replaceStringInAllFiles(ctx, 'Activepiece', 'Openpiece', (p) => !isSelf(p))

    // flake.nix
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', isNix)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', isNix)

    // Global catch-all: any remaining activepieces in any file (no more .github/ exclusion)
    const globalFilter = (p: string) => !isSelf(p)
    replaceStringInAllFiles(ctx, 'AbdulTheActivePiecer', 'AbdulTheOpenPiecer', globalFilter)
    replaceStringInAllFiles(ctx, '@activepieces/', '@openpieces/', globalFilter)
    replaceStringInAllFiles(ctx, 'activepieces.com', 'openpieces.com', globalFilter)
    replaceStringInAllFiles(ctx, 'ActivePieces', 'OpenPieces', globalFilter)
    replaceStringInAllFiles(ctx, 'Activepieces', 'OpenPieces', globalFilter)
    replaceStringInAllFiles(ctx, 'activepieces', 'openpieces', globalFilter)

    // Mangled partial matches (typos in translations, etc.)
    replaceStringInAllFiles(ctx, 'Activepiecs', 'OpenPieces', globalFilter)
    replaceInAllFiles(ctx, /Activepi[eë]\w*/g, 'OpenPieces', globalFilter)
    replaceStringInAllFiles(ctx, 'ActivePiecer', 'OpenPiecer', globalFilter)
    replaceStringInAllFiles(ctx, 'abdultheactivepiecer', 'abdultheopenpiecer', globalFilter)

    // Comments containing "activepiece" (singular)
    replaceInAllFiles(ctx, /\/\/\s*creates activepiece/g, '// creates openpiece', globalFilter)
}

// ─── Verification ────────────────────────────────────────────────────────────

function isVerificationExcluded(filePath: string): boolean {
    if (isSelf(filePath)) return true
    if (filePath.includes('packages/pieces/community/openpieces/')) return true
    if (filePath.includes('/database/') && filePath.includes('migration')) return true
    if (isLockfile(filePath)) return true
    if (filePath.endsWith('.log')) return true
    return false
}

function phase12Verification(ctx: RebrandContext): void {
    type Finding = { file: string; line: number; match: string; check: string }
    const errors: Finding[] = []
    const warnings: Finding[] = []

    for (const [filePath, content] of ctx.fileCache) {
        if (isVerificationExcluded(filePath)) continue

        const lines = content.split('\n')
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i]
            const lineNum = i + 1
            const relPath = relative(ctx.root, filePath)

            // TS-specific checks
            if (isTs(filePath)) {
                // V1: @activepieces/ scope in imports
                if (/@activepieces\//.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V1:@activepieces/scope' })
                }

                // V2: /activepieces-error import path in shared
                if (filePath.includes('packages/shared') && /\/activepieces-error/.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V2:error-import-path' })
                }

                // V3: EnumName.ACTIVEPIECES enum access
                if (/[a-z]\.ACTIVEPIECES\b/.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V3:enum-ACTIVEPIECES' })
                }

                // V4: ActivepiecesError class
                if (/\bActivepiecesError\b/.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V4:ActivepiecesError' })
                }

                // V5: AP_ env var string literals
                if (/['"]AP_\w*['"]/.test(line) || /`AP_\$/.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V5:AP_env_string' })
                }

                // V6: process.env.AP_
                if (/process\.env\.AP_/.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V6:process.env.AP_' })
                }

                // V7: ISSUER = 'activepieces'
                if (/ISSUER\s*=\s*'activepieces'/.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V7:JWT-issuer' })
                }

                // V8: 'Activepieces' display strings in server/web (non-piece)
                if (!filePath.includes('packages/pieces/') && /['"]Activepieces['"]/.test(line)) {
                    warnings.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V8:brand-display' })
                }

                // V9: All-caps ACTIVEPIECES_ variable names
                if (/\bACTIVEPIECES_/.test(line)) {
                    errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V9:ACTIVEPIECES_var' })
                }
            }

            // Universal checks (all file types)
            // V10: Any remaining "activepiece" (case-insensitive, partial) — catch-all
            if (/activepiece/i.test(line)) {
                errors.push({ file: relPath, line: lineNum, match: line.trim(), check: 'V10:residual-activepiece' })
            }
        }
    }

    if (warnings.length > 0) {
        log(chalk.yellow(`  ${warnings.length} warning(s):`))
        for (const w of warnings) {
            log(chalk.yellow(`    [${w.check}] ${w.file}:${w.line}: ${w.match.slice(0, 100)}`))
        }
    }

    if (errors.length > 0) {
        log(chalk.red(`  ${errors.length} verification error(s):`))
        for (const e of errors) {
            log(chalk.red(`    [${e.check}] ${e.file}:${e.line}: ${e.match.slice(0, 100)}`))
            ctx.errors.push({ file: e.file, message: `[${e.check}] ${e.match.slice(0, 100)}`, phase: ctx.currentPhase })
        }
    }
    else {
        log(chalk.green('  No residual old-brand references found'))
    }
}

// ─── Phase Registry ──────────────────────────────────────────────────────────

const PHASES: PhaseDefinition[] = [
    { number: 1, name: 'Env var prefix (AP_ -> OP_) + env values', execute: phase1EnvVarPrefix },
    { number: 2, name: 'Package scope + build config', execute: phase2PackageScope },
    { number: 3, name: 'Source code imports', execute: phase3SourceImports },
    { number: 4, name: 'Error class + AI provider + AppSumo + all-caps ACTIVEPIECES', execute: phase4ErrorClassAndProviders },
    { number: 5, name: 'Ap*/ap_ prefix renames + file renames', execute: phase4bApPrefixRenames },
    { number: 6, name: 'Vite config + web UI branding', execute: phase5ViteAndWebBranding },
    { number: 7, name: 'Server branding + JWT + cloud removal + CDN (bundled)', execute: phase6ServerBrandingAndCdn },
    { number: 8, name: 'Docker + Helm + Pulumi + Makefile + .gitignore + LICENSE', execute: phase7DockerHelmPulumi },
    { number: 9, name: 'Piece-internal brand refs + email templates', execute: phase8PieceRefsAndEmails },
    { number: 10, name: 'Test fixtures + bin scripts', execute: phase9TestFixturesAndBinScripts },
    { number: 11, name: 'GitHub Workflows', execute: phaseGitHubWorkflows },
    { number: 12, name: 'Documentation + flake.nix + global catch-all', execute: phase10Documentation },
    { number: 13, name: 'Lock file cleanup (delete bun.lock + pnpm-lock.yaml)', execute: phaseLockFileCleanup },
    { number: 14, name: 'Verification scan', execute: phase12Verification },
]

// ─── Main ────────────────────────────────────────────────────────────────────

function parseArgs(): { dryRun: boolean; phase: number | null; from: number | null } {
    const args = process.argv.slice(2)
    let dryRun = false
    let phase: number | null = null
    let from: number | null = null

    for (const arg of args) {
        if (arg === '--dry-run') {
            dryRun = true
        }
        else if (arg.startsWith('--phase=')) {
            phase = parseInt(arg.split('=')[1], 10)
        }
        else if (arg.startsWith('--from=')) {
            from = parseInt(arg.split('=')[1], 10)
        }
    }

    return { dryRun, phase, from }
}

const SCAN_EXTENSIONS = new Set([
    '.ts', '.tsx', '.mts', '.mjs', '.html', '.json', '.sh', '.js',
    '.yaml', '.yml', '.tpl', '.mdx', '.md', '.txt', '.nix', '.lock',
])

const SKIP_DIRS = new Set([
    '.git',
    'node_modules',
    'dist',
    '.turbo',
    'tmp',
    'builds',
    '.idea',
    '.c9',
    '.settings',
    '.angular',
    '.history',
    '.pnpm-store',
    '.direnv',
    '.npm-cache',
    'out-tsc',
    'coverage',
    'test-results',
    'playwright-report',
    'blob-report',
    'redis-binaries',
    '.terraform',
])

const SKIP_FILES = new Set(['rebrand.ts', 'rebrand.md', 'rebrand (from backup).ts'])

function walkDir(dir: string, results: string[]): void {
    let entries: string[]
    try {
        entries = readdirSync(dir)
    }
    catch {
        return
    }
    for (const entry of entries) {
        if (SKIP_DIRS.has(entry)) continue
        const full = join(dir, entry)
        let st: ReturnType<typeof statSync>
        try {
            st = statSync(full)
        }
        catch {
            continue
        }
        if (st.isDirectory()) {
            walkDir(full, results)
        }
        else if (st.isFile()) {
            const base = basename(full)
            if (SKIP_FILES.has(base)) continue
            const ext = extname(full)
            if (SCAN_EXTENSIONS.has(ext)) {
                results.push(full)
            }
            else if (base === 'Dockerfile' || base.startsWith('.env') || base === '.npmrc') {
                results.push(full)
            }
        }
    }
}

function scanFiles(root: string): Map<string, string> {
    log('Scanning codebase...')

    const scanDirs = ['packages', 'bin', 'deploy', 'docker', 'docs', '.devcontainer', '.vscode', '.github', '.claude']
    const rootFiles = [
        'turbo.json', 'README.md', 'FORK.md', 'CLAUDE.md', '.npmrc',
        '.env', '.env.dev', '.env.example',
        'package.json', 'Makefile', '.gitignore', 'flake.nix',
        'LICENSE', 'pnpm-lock.yaml',
    ]

    const files: string[] = []
    for (const dir of scanDirs) {
        const full = resolve(root, dir)
        if (existsSync(full)) {
            walkDir(full, files)
        }
    }
    for (const f of rootFiles) {
        const full = resolve(root, f)
        if (existsSync(full)) {
            files.push(full)
        }
    }

    const cache = new Map<string, string>()
    let skipped = 0
    for (const filePath of files) {
        try {
            const content = readFileSync(filePath, 'utf-8')
            cache.set(filePath, content)
        }
        catch {
            skipped++
        }
    }

    log(`  Loaded ${cache.size} files into cache (${skipped} skipped)`)
    return cache
}

function flushTouchedFiles(ctx: RebrandContext): void {
    let written = 0
    for (const filePath of ctx.touchedFiles) {
        const content = ctx.fileCache.get(filePath)
        if (content !== undefined && existsSync(dirname(filePath))) {
            try {
                writeFileSync(filePath, content, 'utf-8')
                written++
            }
            catch (err) {
                ctx.errors.push({ file: filePath, message: `Write error: ${err}`, phase: ctx.currentPhase })
            }
        }
    }
    log(chalk.gray(`  Flushed ${written} files to disk`))
}

async function main(): Promise<void> {
    const { dryRun, phase, from } = parseArgs()
    const root = resolve(process.cwd())

    log(chalk.bold.magenta('\n OpenPieces Rebrand Script'))
    log(chalk.gray(`Root: ${root}`))
    if (dryRun) log(chalk.cyan('Mode: DRY RUN (no files will be modified)'))

    const fileCache = scanFiles(root)

    // Filter phases
    let phasesToRun = PHASES
    if (phase !== null) {
        phasesToRun = PHASES.filter((p) => p.number === phase)
        if (phasesToRun.length === 0) {
            log(chalk.red(`Phase ${phase} not found`))
            process.exit(1)
        }
    }
    else if (from !== null) {
        phasesToRun = PHASES.filter((p) => p.number >= from)
        if (phasesToRun.length === 0) {
            log(chalk.red(`No phases >= ${from}`))
            process.exit(1)
        }
    }

    const allErrors: Array<{ file: string; message: string; phase: number }> = []

    for (const phaseDef of phasesToRun) {
        logPhaseHeader(phaseDef, dryRun)

        const ctx: RebrandContext = {
            root,
            dryRun,
            fileCache,
            touchedFiles: new Set(),
            stats: { filesModified: 0, replacements: 0 },
            errors: [],
            currentPhase: phaseDef.number,
        }

        phaseDef.execute(ctx)

        ctx.stats.filesModified = ctx.touchedFiles.size
        logPhaseStats(ctx)

        if (!dryRun) {
            flushTouchedFiles(ctx)
        }

        if (ctx.errors.length > 0) {
            log(chalk.red(`  WARNING: ${ctx.errors.length} error(s):`))
            for (const err of ctx.errors) {
                log(chalk.red(`    ${relative(root, err.file)}: ${err.message}`))
            }
            allErrors.push(...ctx.errors)
        }
    }

    // Summary
    log(chalk.bold.magenta('\n--- Summary ---'))
    log(`  Phases run: ${phasesToRun.map((p) => p.number).join(', ')}`)
    if (allErrors.length > 0) {
        log(chalk.red(`  Errors: ${allErrors.length}`))
        process.exit(1)
    }
    else {
        log(chalk.green('  All phases completed successfully'))
    }

    if (dryRun) {
        log(chalk.cyan('\n  This was a dry run. No files were modified.'))
        log(chalk.cyan('  Run without --dry-run to apply changes.'))
    }
}

main().catch((err) => {
    console.error(chalk.red('Fatal error:'), err)
    process.exit(1)
})
