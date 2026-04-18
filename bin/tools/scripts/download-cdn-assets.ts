import { readFile, mkdir, writeFile, access } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import fg from 'fast-glob'

const CDN_DOMAIN = 'cdn.activepieces.com'
const CDN_URL_REGEX = new RegExp(`https?://${CDN_DOMAIN}/[^\\s'")\`]+`, 'g')
const OUTPUT_DIR = join(process.cwd(), 'assets', 'cdn')
const CONCURRENCY = 10

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const force = args.includes('--force')

async function findAllCdnUrls(): Promise<string[]> {
    const files = await fg([
        'packages/**/*.ts',
        'packages/**/*.tsx',
        'packages/**/*.mts',
        'packages/**/*.html',
        'packages/**/*.json',
        'bin/**/*.ts',
        'deploy/**/*.ts',
        'deploy/**/*.yaml',
        'deploy/**/*.yml',
        'docker/**/*.sh',
        'docs/**/*.mdx',
        'docs/**/*.json',
    ], {
        ignore: ['**/node_modules/**', '**/dist/**', '**/pnpm-lock.yaml'],
        absolute: true,
    })

    const urls = new Set<string>()

    for (const filePath of files) {
        const content = await readFile(filePath, 'utf-8')
        const matches = content.match(CDN_URL_REGEX)
        if (matches) {
            for (const match of matches) {
                const cleaned = match.replace(/['")\]},;]+$/, '')
                const withoutQuery = cleaned.split('?')[0]
                urls.add(withoutQuery)
            }
        }
    }

    return [...urls].sort()
}

async function fileExists(path: string): Promise<boolean> {
    try {
        await access(path)
        return true
    } catch {
        return false
    }
}

async function downloadFile(url: string): Promise<{ url: string, status: 'downloaded' | 'skipped' | 'failed', error?: string }> {
    const cdnPath = url.replace(`https://${CDN_DOMAIN}/`, '')
    const outputPath = join(OUTPUT_DIR, cdnPath)

    if (!force && await fileExists(outputPath)) {
        return { url, status: 'skipped' }
    }

    try {
        const response = await fetch(url)
        if (!response.ok) {
            return { url, status: 'failed', error: `HTTP ${response.status}` }
        }

        const buffer = Buffer.from(await response.arrayBuffer())
        await mkdir(dirname(outputPath), { recursive: true })
        await writeFile(outputPath, buffer)
        return { url, status: 'downloaded' }
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        return { url, status: 'failed', error: message }
    }
}

async function runWithConcurrency<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
    let index = 0
    async function next(): Promise<void> {
        while (index < items.length) {
            const currentIndex = index++
            await fn(items[currentIndex])
        }
    }
    const workers = Array.from({ length: Math.min(limit, items.length) }, () => next())
    await Promise.all(workers)
}

async function main() {
    console.log('Scanning codebase for CDN URLs...')
    const urls = await findAllCdnUrls()
    console.log(`Found ${urls.length} unique CDN URLs\n`)

    const categories: Record<string, string[]> = {}
    for (const url of urls) {
        const path = url.replace(`https://${CDN_DOMAIN}/`, '')
        const category = path.split('/')[0]
        if (!categories[category]) categories[category] = []
        categories[category].push(url)
    }

    for (const [category, categoryUrls] of Object.entries(categories)) {
        console.log(`  ${category}/: ${categoryUrls.length} files`)
    }
    console.log()

    if (dryRun) {
        console.log('--- DRY RUN ---')
        for (const url of urls) {
            const cdnPath = url.replace(`https://${CDN_DOMAIN}/`, '')
            console.log(`  ${cdnPath}`)
        }
        console.log(`\nWould download ${urls.length} files to ${OUTPUT_DIR}`)
        return
    }

    await mkdir(OUTPUT_DIR, { recursive: true })

    const results = { downloaded: 0, skipped: 0, failed: 0 }
    const failures: Array<{ url: string, error: string }> = []

    await runWithConcurrency(urls, CONCURRENCY, async (url) => {
        const result = await downloadFile(url)
        results[result.status]++

        if (result.status === 'downloaded') {
            const cdnPath = url.replace(`https://${CDN_DOMAIN}/`, '')
            console.log(`  ✓ ${cdnPath}`)
        } else if (result.status === 'failed') {
            console.log(`  ✗ ${url} — ${result.error}`)
            failures.push({ url, error: result.error! })
        }
    })

    console.log(`\nDone.`)
    console.log(`  Downloaded: ${results.downloaded}`)
    console.log(`  Skipped:    ${results.skipped}`)
    console.log(`  Failed:     ${results.failed}`)
    console.log(`  Output:     ${OUTPUT_DIR}`)

    if (failures.length > 0) {
        console.log(`\nFailed URLs:`)
        for (const f of failures) {
            console.log(`  ${f.url} — ${f.error}`)
        }
        process.exit(1)
    }
}

main().catch((err) => {
    console.error(err)
    process.exit(1)
})
