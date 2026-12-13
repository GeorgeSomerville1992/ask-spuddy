import { claudeAnswerSource } from '../server/answer.js'
import { createAskHandler } from '../server/handler.js'

const handleAsk = createAskHandler(claudeAnswerSource())

/** Vercel Function: POST /api/ask */
export default {
  fetch(request: Request) {
    return handleAsk(request)
  },
}
