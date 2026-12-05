import { handleStudio, studioConfig } from '../server/studio/handler.ts'

export function GET(request: Request) {
  return handleStudio('studio-health', request, studioConfig(process.env, true))
}
