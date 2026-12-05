import { handleStudio, studioConfig } from '../server/studio/handler.ts'

export function POST(request: Request) {
  return handleStudio('brand', request, studioConfig(process.env, true))
}
