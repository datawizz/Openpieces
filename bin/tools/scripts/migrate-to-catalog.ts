/**
 * Migration script: Restore piece dependencies using pnpm catalog.
 *
 * 1. Reads historical piece package.json from git (commit before deps were stripped)
 * 2. Collects all third-party dependencies across 681 pieces
 * 3. Resolves version conflicts using root package.json as canonical source
 * 4. Writes pnpm catalog to pnpm-workspace.yaml
 * 5. Updates each piece package.json with catalog: references
 * 6. Cleans up piece-ai tsconfig.lib.json paths hack
 *
 * Usage: npx tsx --tsconfig bin/tools/tsconfig.tools.json bin/tools/scripts/migrate-to-catalog.ts
 */

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'

const ROOT = resolve(__dirname, '..', '..', '..')
const PIECES_DIRS = [
    join(ROOT, 'packages', 'pieces', 'core'),
    join(ROOT, 'packages', 'pieces', 'community'),
]
const WORKSPACE_YAML_PATH = join(ROOT, 'pnpm-workspace.yaml')
const ROOT_PKG_PATH = join(ROOT, 'package.json')
const GIT_REF = 'ba7a667ffa'
const INTERNAL_PREFIX = '@activepieces/'

interface PiecePackageJson {
    name: string
    version: string
    type?: string
    main?: string
    types?: string
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
    scripts?: Record<string, string>
}

function findAllPiecePackageJsonPaths(): string[] {
    const paths: string[] = []
    for (const dir of PIECES_DIRS) {
        if (!existsSync(dir)) continue
        const entries = readdirSync(dir)
        for (const entry of entries) {
            const pkgPath = join(dir, entry, 'package.json')
            if (existsSync(pkgPath) && statSync(join(dir, entry)).isDirectory()) {
                paths.push(pkgPath)
            }
        }
    }
    return paths.sort()
}

function getRelativePath(absPath: string): string {
    return absPath.replace(ROOT + '/', '')
}

function getHistoricalPackageJson(pkgPath: string): PiecePackageJson | null {
    const relPath = getRelativePath(pkgPath)
    try {
        const output = execSync(`git show ${GIT_REF}:${relPath}`, {
            cwd: ROOT,
            encoding: 'utf-8',
            stdio: ['pipe', 'pipe', 'pipe'],
        })
        return JSON.parse(output)
    } catch {
        return null
    }
}

function isInternal(name: string): boolean {
    return name.startsWith(INTERNAL_PREFIX)
}

function extractThirdPartyDeps(pkg: PiecePackageJson): {
    deps: Record<string, string>
    devDeps: Record<string, string>
} {
    const deps: Record<string, string> = {}
    const devDeps: Record<string, string> = {}

    if (pkg.dependencies) {
        for (const [name, version] of Object.entries(pkg.dependencies)) {
            if (!isInternal(name) && !version.includes('workspace')) {
                deps[name] = version
            }
        }
    }
    if (pkg.devDependencies) {
        for (const [name, version] of Object.entries(pkg.devDependencies)) {
            if (!isInternal(name) && !version.includes('workspace')) {
                devDeps[name] = version
            }
        }
    }
    return { deps, devDeps }
}

function sortObject<T>(obj: Record<string, T>): Record<string, T> {
    return Object.fromEntries(
        Object.entries(obj).sort(([a], [b]) => a.localeCompare(b))
    )
}

function main() {
    console.log('=== pnpm Catalog Migration ===\n')

    // Step 1: Find all pieces
    const piecePaths = findAllPiecePackageJsonPaths()
    console.log(`Found ${piecePaths.length} piece package.json files`)

    // Step 2: Read root package.json for canonical versions
    const rootPkg = JSON.parse(readFileSync(ROOT_PKG_PATH, 'utf-8'))
    const rootDeps: Record<string, string> = {
        ...(rootPkg.dependencies || {}),
        ...(rootPkg.devDependencies || {}),
    }

    // Step 3: Extract historical deps from git and build catalog
    const catalog: Record<string, string> = {}
    const conflicts: { name: string; versions: string[]; resolved: string }[] = []
    const pieceDepMap = new Map<string, { deps: Record<string, string>; devDeps: Record<string, string> }>()
    let errors = 0

    for (const pkgPath of piecePaths) {
        const historicalPkg = getHistoricalPackageJson(pkgPath)
        if (!historicalPkg) {
            // New piece not in git history — read current file
            const currentPkg: PiecePackageJson = JSON.parse(readFileSync(pkgPath, 'utf-8'))
            const { deps, devDeps } = extractThirdPartyDeps(currentPkg)
            pieceDepMap.set(pkgPath, { deps, devDeps })
            if (Object.keys(deps).length === 0 && Object.keys(devDeps).length === 0) {
                errors++
                console.warn(`  Warning: ${getRelativePath(pkgPath)} not found in git history and has no third-party deps`)
            }
            continue
        }

        const { deps, devDeps } = extractThirdPartyDeps(historicalPkg)
        pieceDepMap.set(pkgPath, { deps, devDeps })

        // Add to catalog
        for (const [name, version] of Object.entries({ ...deps, ...devDeps })) {
            if (catalog[name] && catalog[name] !== version) {
                // Version conflict — resolve using root package.json
                const canonical = rootDeps[name] || catalog[name]
                conflicts.push({
                    name,
                    versions: [catalog[name], version],
                    resolved: canonical,
                })
                catalog[name] = canonical
            } else if (!catalog[name]) {
                // Use root version if available, otherwise historical version
                catalog[name] = rootDeps[name] || version
            }
        }
    }

    const sortedCatalog = sortObject(catalog)
    console.log(`\nCatalog: ${Object.keys(sortedCatalog).length} unique dependencies`)

    if (conflicts.length > 0) {
        console.log(`\nResolved ${conflicts.length} version conflicts:`)
        for (const c of conflicts) {
            console.log(`  ${c.name}: ${c.versions.join(' vs ')} -> ${c.resolved}`)
        }
    }

    if (errors > 0) {
        console.log(`\n${errors} pieces not found in git history (new pieces)`)
    }

    // Step 4: Write pnpm-workspace.yaml with catalog
    const existingYaml = readFileSync(WORKSPACE_YAML_PATH, 'utf-8')
    // Preserve the packages section, strip any existing catalog
    const packagesSection = existingYaml.split('\ncatalog:')[0].trimEnd()

    let catalogYaml = '\n\ncatalog:\n'
    for (const [name, version] of Object.entries(sortedCatalog)) {
        // Quote the key if it contains special chars
        const key = name.includes('@') || name.includes('/') ? `"${name}"` : name
        catalogYaml += `  ${key}: "${version}"\n`
    }

    writeFileSync(WORKSPACE_YAML_PATH, packagesSection + catalogYaml)
    console.log(`\nWrote catalog to ${getRelativePath(WORKSPACE_YAML_PATH)}`)

    // Step 5: Update each piece package.json with catalog: references
    let updatedPieces = 0
    for (const pkgPath of piecePaths) {
        const currentPkg: PiecePackageJson = JSON.parse(readFileSync(pkgPath, 'utf-8'))
        const pieceData = pieceDepMap.get(pkgPath)
        if (!pieceData) continue

        const { deps: historicalDeps, devDeps: historicalDevDeps } = pieceData

        // Build new dependencies: workspace deps + catalog refs
        const newDeps: Record<string, string> = {}

        // Preserve workspace deps from current file
        if (currentPkg.dependencies) {
            for (const [name, version] of Object.entries(currentPkg.dependencies)) {
                if (version.includes('workspace')) {
                    newDeps[name] = version
                }
            }
        }

        // Add catalog refs for historical third-party deps
        for (const name of Object.keys(historicalDeps)) {
            if (catalog[name]) {
                newDeps[name] = 'catalog:'
            }
        }

        // Build new devDependencies
        const newDevDeps: Record<string, string> = {}
        for (const name of Object.keys(historicalDevDeps)) {
            if (catalog[name]) {
                newDevDeps[name] = 'catalog:'
            }
        }

        // Reconstruct package.json preserving field order
        const newPkg: Record<string, unknown> = {
            name: currentPkg.name,
            version: currentPkg.version,
        }
        if (currentPkg.type) newPkg.type = currentPkg.type
        if (currentPkg.main) newPkg.main = currentPkg.main
        if (currentPkg.types) newPkg.types = currentPkg.types

        if (Object.keys(newDeps).length > 0) {
            newPkg.dependencies = sortObject(newDeps)
        }
        if (currentPkg.scripts) {
            newPkg.scripts = currentPkg.scripts
        }
        if (Object.keys(newDevDeps).length > 0) {
            newPkg.devDependencies = sortObject(newDevDeps)
        }

        writeFileSync(pkgPath, JSON.stringify(newPkg, null, 2) + '\n')
        updatedPieces++
    }

    console.log(`Updated ${updatedPieces} piece package.json files`)

    // Step 6: Note about piece-ai tsconfig.lib.json
    // The paths override for ai-gateway-provider/providers/* is intentionally kept.
    // It's required because moduleResolution: "node" doesn't support package.json exports subpaths.
    // With the dep properly declared via catalog, ./node_modules/ai-gateway-provider/ will exist
    // and the paths will resolve correctly.
    console.log(`\nNote: piece-ai tsconfig.lib.json paths for ai-gateway-provider kept (required for moduleResolution: "node")`)

    console.log('\n=== Migration complete ===')
    console.log('\nNext steps:')
    console.log('  1. pnpm install')
    console.log('  2. npx turbo run build --filter=\'@activepieces/piece-*\' --force')
}

main()
