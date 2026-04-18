/**
 * Migration script: Hoist all piece external dependencies to workspace root.
 *
 * 1. Scans all piece package.json files
 * 2. Collects non-@activepieces dependencies (+ devDependencies)
 * 3. Merges them into root package.json
 * 4. Rewrites each piece package.json to minimal form (workspace:* refs only)
 *
 * Usage: npx tsx --tsconfig bin/tools/tsconfig.tools.json bin/tools/scripts/lift-piece-deps.ts
 */

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import * as semver from 'semver'

const ROOT = resolve(__dirname, '..', '..', '..')
const PIECES_DIRS = [
    join(ROOT, 'packages', 'pieces', 'core'),
    join(ROOT, 'packages', 'pieces', 'community'),
]

const INTERNAL_PREFIX = '@activepieces/'

interface PiecePackageJson {
    name: string
    version: string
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

function isInternal(name: string): boolean {
    return name.startsWith(INTERNAL_PREFIX)
}

/**
 * Compare two version strings. Returns the "higher" one.
 * Handles pinned versions, caret/tilde ranges, and '*'.
 * For incomparable values, prefer the first (existing root version).
 */
function pickHigherVersion(a: string, b: string): string {
    const cleanA = semver.coerce(a)?.version
    const cleanB = semver.coerce(b)?.version
    if (cleanA && cleanB) {
        return semver.gte(cleanA, cleanB) ? a : b
    }
    // Can't compare — prefer whichever is pinned (no range prefix)
    if (cleanA) return a
    if (cleanB) return b
    return a
}

function main() {
    const piecePaths = findAllPiecePackageJsonPaths()
    console.log(`Found ${piecePaths.length} piece package.json files`)

    // Collect all external deps
    const collectedDeps = new Map<string, { version: string, sources: string[] }>()
    const collectedDevDeps = new Map<string, { version: string, sources: string[] }>()
    const conflicts: { name: string, versions: string[] }[] = []

    for (const pkgPath of piecePaths) {
        const raw = readFileSync(pkgPath, 'utf-8')
        const pkg: PiecePackageJson = JSON.parse(raw)

        // Collect dependencies
        if (pkg.dependencies) {
            for (const [name, version] of Object.entries(pkg.dependencies)) {
                if (isInternal(name)) continue
                const existing = collectedDeps.get(name)
                if (existing) {
                    existing.sources.push(pkg.name)
                    if (existing.version !== version) {
                        const picked = pickHigherVersion(existing.version, version)
                        if (picked !== existing.version) {
                            conflicts.push({ name, versions: [existing.version, version] })
                            existing.version = picked
                        }
                    }
                } else {
                    collectedDeps.set(name, { version, sources: [pkg.name] })
                }
            }
        }

        // Collect devDependencies
        if (pkg.devDependencies) {
            for (const [name, version] of Object.entries(pkg.devDependencies)) {
                if (isInternal(name)) continue
                const existing = collectedDevDeps.get(name)
                if (existing) {
                    existing.sources.push(pkg.name)
                    if (existing.version !== version) {
                        const picked = pickHigherVersion(existing.version, version)
                        if (picked !== existing.version) {
                            existing.version = picked
                        }
                    }
                } else {
                    collectedDevDeps.set(name, { version, sources: [pkg.name] })
                }
            }
        }
    }

    console.log(`\nCollected ${collectedDeps.size} unique external dependencies`)
    console.log(`Collected ${collectedDevDeps.size} unique external devDependencies`)

    if (conflicts.length > 0) {
        console.log(`\n⚠ Version conflicts (resolved to higher version):`)
        for (const c of conflicts) {
            console.log(`  ${c.name}: ${c.versions.join(' vs ')}`)
        }
    }

    // Read root package.json
    const rootPkgPath = join(ROOT, 'package.json')
    const rootPkg = JSON.parse(readFileSync(rootPkgPath, 'utf-8'))

    // Merge deps into root
    let addedDeps = 0
    let skippedDeps = 0
    for (const [name, { version }] of collectedDeps) {
        if (rootPkg.dependencies && rootPkg.dependencies[name]) {
            skippedDeps++
        } else {
            if (!rootPkg.dependencies) rootPkg.dependencies = {}
            rootPkg.dependencies[name] = version
            addedDeps++
        }
    }

    let addedDevDeps = 0
    let skippedDevDeps = 0
    for (const [name, { version }] of collectedDevDeps) {
        // Check if already in deps or devDeps
        if ((rootPkg.dependencies && rootPkg.dependencies[name]) ||
            (rootPkg.devDependencies && rootPkg.devDependencies[name])) {
            skippedDevDeps++
        } else {
            if (!rootPkg.devDependencies) rootPkg.devDependencies = {}
            rootPkg.devDependencies[name] = version
            addedDevDeps++
        }
    }

    console.log(`\nRoot package.json changes:`)
    console.log(`  dependencies: +${addedDeps} new, ${skippedDeps} already present`)
    console.log(`  devDependencies: +${addedDevDeps} new, ${skippedDevDeps} already present`)

    // Sort dependencies alphabetically
    if (rootPkg.dependencies) {
        rootPkg.dependencies = Object.fromEntries(
            Object.entries(rootPkg.dependencies).sort(([a], [b]) => a.localeCompare(b))
        )
    }
    if (rootPkg.devDependencies) {
        rootPkg.devDependencies = Object.fromEntries(
            Object.entries(rootPkg.devDependencies).sort(([a], [b]) => a.localeCompare(b))
        )
    }

    // Write root package.json
    writeFileSync(rootPkgPath, JSON.stringify(rootPkg, null, 2) + '\n')
    console.log(`\nWrote ${rootPkgPath}`)

    // Rewrite each piece package.json
    let rewritten = 0
    for (const pkgPath of piecePaths) {
        const raw = readFileSync(pkgPath, 'utf-8')
        const pkg: PiecePackageJson = JSON.parse(raw)

        // Build minimal package.json
        const minimal: Record<string, unknown> = {
            name: pkg.name,
            version: pkg.version,
        }

        if (pkg.main) minimal.main = pkg.main
        if (pkg.types) minimal.types = pkg.types

        // Keep only internal workspace:* dependencies
        const internalDeps: Record<string, string> = {}
        if (pkg.dependencies) {
            for (const [name, version] of Object.entries(pkg.dependencies)) {
                if (isInternal(name)) {
                    internalDeps[name] = version
                }
            }
        }
        if (Object.keys(internalDeps).length > 0) {
            minimal.dependencies = internalDeps
        }

        // Keep scripts (build, lint, test)
        if (pkg.scripts) {
            minimal.scripts = pkg.scripts
        }

        writeFileSync(pkgPath, JSON.stringify(minimal, null, 2) + '\n')
        rewritten++
    }

    console.log(`Rewrote ${rewritten} piece package.json files`)
    console.log(`\nDone! Run 'pnpm install' to regenerate the lockfile.`)
}

main()
