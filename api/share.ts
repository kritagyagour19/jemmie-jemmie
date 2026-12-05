import { handleStudio, studioConfig } from '../server/studio/handler.ts'

export function GET(request: Request) {
  return handleStudio('share', request, studioConfig(process.env, true))
}

export function POST(request: Request) {
  return handleStudio('share', request, studioConfig(process.env, true))
}
