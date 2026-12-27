import { getStore } from '@netlify/blobs'
import type { Config } from '@netlify/functions'
import { handle } from '../../serwer/pokoje.mjs'

export default async (req: Request) => handle(req, getStore({ name: 'pokoje', consistency: 'strong' }))

export const config: Config = {
  path: '/api/pokoj',
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 150 },
}
