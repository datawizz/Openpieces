import { FastifyBaseLogger } from 'fastify'

export const exceptionHandler = {
    handle(e: unknown, log?: FastifyBaseLogger): void {
        if (log) {
            log.error({ err: e }, '[exceptionHandler] Unhandled exception')
        }
        else {
            console.error('[exceptionHandler] Unhandled exception', e)
        }
    },
}
