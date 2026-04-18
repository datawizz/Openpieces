import { fileSystemUtils } from '@activepieces/server-utils'
import { PiecePackage } from '@activepieces/shared'
import { trace } from '@opentelemetry/api'
import { Logger } from 'pino'
import { getGlobalCacheCommonPath, getGlobalCachePathLatestVersion, getGlobalCodeCachePath } from './cache-paths'
import { CodeArtifact, codeBuilder } from './code/code-builder'
import { engineInstaller } from './engine/engine-installer'

const tracer = trace.getTracer('provisioner')

export const provisioner = (log: Logger) => ({
    async provision({
        codeSteps,
    }: ProvisionParams): Promise<void> {
        await tracer.startActiveSpan('provisioner.provision', async (span) => {
            try {
                const cachePathLatestVersion = getGlobalCachePathLatestVersion()
                const codeCachePath = getGlobalCodeCachePath()
                const commonPath = getGlobalCacheCommonPath()

                await fileSystemUtils.threadSafeMkdir(cachePathLatestVersion)

                await tracer.startActiveSpan('provisioner.installCode', async (codeSpan) => {
                    try {
                        codeSpan.setAttribute('code.path', codeCachePath)
                        await fileSystemUtils.threadSafeMkdir(codeCachePath)
                        for (const artifact of codeSteps) {
                            await codeBuilder(log).processCodeStep({
                                artifact,
                                codesFolderPath: codeCachePath,
                            })
                        }
                        log.info({ path: codeCachePath }, 'Installed code in sandbox')
                    }
                    finally {
                        codeSpan.end()
                    }
                })

                await tracer.startActiveSpan('provisioner.installEngine', async (engineSpan) => {
                    try {
                        engineSpan.setAttribute('engine.path', commonPath)
                        const { cacheHit } = await engineInstaller(log).install({
                            path: commonPath,
                        })
                        engineSpan.setAttribute('engine.cacheHit', cacheHit)
                        log.info({ path: commonPath, cacheHit }, 'Installed engine in sandbox')
                    }
                    finally {
                        engineSpan.end()
                    }
                })

                log.info('Sandbox installation complete')
            }
            finally {
                span.end()
            }
        })
    },
})

type ProvisionParams = {
    pieces: PiecePackage[]
    codeSteps: CodeArtifact[]
}
