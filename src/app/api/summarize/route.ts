function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s+/g, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/`{1,3}[\s\S]*?`{1,3}/g, '')
    .replace(/\[(.+?)\]\(.+?\)/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/---+/g, '')
    .replace(/\n{2,}/g, '\n')
    .trim()
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?。])\s+|(?<=\n)/)
    .map(s => s.trim())
    .filter(s => s.length > 10)
}

function scoreSentences(sentences: string[]): { sentence: string; score: number }[] {
  const allWords = sentences.join(' ').toLowerCase().split(/\s+/)
  const stopWords = new Set([
    '이', '가', '은', '는', '을', '를', '의', '에', '에서', '와', '과', '도',
    '로', '으로', '하다', '있다', '없다', '그', '이것', '저것', '것', '수',
    '더', '또', '및', '등', '그리고', '하지만', '그러나', '따라서', '때문에',
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'shall', 'can', 'to', 'of', 'in', 'for',
    'on', 'with', 'at', 'by', 'from', 'and', 'or', 'but', 'not', 'this',
    'that', 'it', 'its',
  ])

  const wordFreq: Record<string, number> = {}
  for (const word of allWords) {
    const w = word.replace(/[^a-z가-힣]/g, '')
    if (w && !stopWords.has(w)) {
      wordFreq[w] = (wordFreq[w] ?? 0) + 1
    }
  }

  const maxFreq = Math.max(1, ...Object.values(wordFreq))
  for (const w in wordFreq) {
    wordFreq[w] /= maxFreq
  }

  return sentences.map((sentence, idx) => {
    const words = sentence.toLowerCase().split(/\s+/)
    const freqScore =
      words.reduce((sum, w) => {
        const clean = w.replace(/[^a-z가-힣]/g, '')
        return sum + (wordFreq[clean] ?? 0)
      }, 0) / Math.max(words.length, 1)

    // 앞 문장에 약간 가중치
    const positionScore = idx === 0 ? 0.3 : idx === 1 ? 0.15 : 0

    return { sentence, score: freqScore + positionScore }
  })
}

function summarize(title: string, content: string, maxSentences = 4): string {
  const cleaned = stripMarkdown(content)
  const sentences = splitSentences(cleaned)

  if (sentences.length === 0) {
    return title ? `이 메모는 "${title}"에 관한 내용입니다.` : '요약할 내용이 부족합니다.'
  }

  if (sentences.length <= maxSentences) {
    return sentences.join(' ')
  }

  const scored = scoreSentences(sentences)
  const top = scored
    .map((s, originalIdx) => ({ ...s, originalIdx }))
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.originalIdx - b.originalIdx)
    .map(s => s.sentence)

  return top.join(' ')
}

export async function POST(req: Request) {
  const { title, content }: { title: string; content: string } = await req.json()

  if (!content?.trim() && !title?.trim()) {
    return Response.json({ error: '요약할 내용이 없습니다.' }, { status: 400 })
  }

  const summary = summarize(title ?? '', content ?? '')
  return Response.json({ summary })
}
