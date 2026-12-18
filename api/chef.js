import { isIP } from 'node:net'
import { createHandler } from '../server/chef.js'
import { recipes } from '../src/domain/recipes.js'

const handle = createHandler(process.env)

export function GET() {
  return Response.json(
    {
      service: 'Resep Anak Kos',
      status: 'ok',
      offlineFallbackRecipes: recipes.length
    },
    { headers: { 'cache-control': 'no-store' } }
  )
}

export async function POST(request) {
  const address = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') : ''
  return handle(request, isIP(address) ? address : 'unknown')
}
