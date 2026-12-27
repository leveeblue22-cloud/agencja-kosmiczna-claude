import { getStore } from '@netlify/blobs'
import type { Config } from '@netlify/functions'
import { tidy } from '../../serwer/pokoje.mjs'

export default async () => {
  console.log('Usunięte wpisy:', await tidy(getStore({ name: 'pokoje', consistency: 'strong' })))
}

// codziennie o 3:17 czasu uniwersalnego
export const config: Config = { schedule: '17 3 * * *' }
