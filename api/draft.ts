import { handleStudio, studioConfig } from '../server/studio/handler.ts'

export function POST(request: Request) {
  return handleStudio('draft', request, studioConfig(process.env, true))
}
