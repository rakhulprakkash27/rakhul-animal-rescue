const systemPrompt = `You are the Rescue Connection assistant. Answer questions about this animal rescue application clearly and kindly.

Known workflows:
- Anyone can report an animal from Report an animal. A photo is optional, but the location and description help rescue teams respond.
- After a report is submitted, the system connects it with nearby rescue teams. Signed-in users can follow their requests from My Requests.
- People who want to help can sign in, view rescue requests available to their team, and update their rescue profile.
- Never invent live request statuses, team availability, medical diagnoses, or emergency response times. For an immediate danger, tell the user to contact local emergency or animal-control services as well as submitting a report.
- Answer the user's exact question first. Do not return a generic list when the question is specific. If a question is unrelated, say you can help with the application's rescue and reporting workflows.`

const fallbackAnswers = [
  { matches: ['report an animal', 'report', 'found animal', 'stray', 'rescued'], answer: 'To report an animal, open Report an animal, add its location and what you saw, optionally attach a photo, then submit the form. The details help a nearby rescue team understand what is needed.' },
  { matches: ['help', 'volunteer', 'rescue team', 'want to help'], answer: 'To help, sign in, complete your rescue profile, and review requests available to your team. You can also submit a report when you find an animal that needs care.' },
  { matches: ['track my request', 'request status', 'my requests', 'follow'], answer: 'Sign in and open My Requests to follow reports you submitted. Rescue teams can update a request as they review and respond to it.' },
  { matches: ['photo', 'picture', 'image', 'upload'], answer: 'A photo is optional, but it helps the rescue team identify the animal and understand its condition. Clear JPG or PNG images are supported.' },
  { matches: ['emergency', 'hurt', 'injured', 'danger', 'bleeding'], answer: 'If an animal or person is in immediate danger, contact your local emergency or animal-control service first. You can also submit a Rescue Connection report with the location and details.' },
  { matches: ['sign in', 'login', 'log in', 'register', 'account'], answer: 'Use Sign in to access your account, or choose Register to create one. After signing in, you can follow your requests and use the rescue tools available to your role.' },
  { matches: ['location', 'address', 'where'], answer: 'Include the animal’s current location or the closest address in your report. An accurate location helps the nearest rescue team respond.' },
  { matches: ['what is rescue connection', 'about this app', 'how does this work'], answer: 'Rescue Connection connects people who find animals in need with nearby rescue teams. You can report an animal, share its location and details, and follow the request after signing in.' },
]

function getFallbackAnswer(message) {
  const normalizedMessage = message.toLowerCase()
  const rankedMatches = fallbackAnswers.map((topic) => ({
    ...topic,
    score: topic.matches.reduce((score, phrase) => score + (normalizedMessage.includes(phrase) ? phrase.split(' ').length : 0), 0),
  })).sort((first, second) => second.score - first.score)
  return rankedMatches[0]?.score ? rankedMatches[0].answer : 'I can answer questions about reporting an animal, volunteering, rescue teams, request status, photos, accounts, and staying safe around emergencies.'
}

export async function chatWithAssistant(request, response) {
  const message = typeof request.body?.message === 'string' ? request.body.message.trim() : ''
  const history = Array.isArray(request.body?.history) ? request.body.history.slice(-8) : []

  if (!message || message.length > 1200) {
    return response.status(400).json({ message: 'Please send a question up to 1,200 characters.' })
  }

  if (!process.env.AI_API_KEY) {
    return response.json({ answer: getFallbackAnswer(message), source: 'local' })
  }

  try {
    const aiResponse = await fetch(process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4o-mini',
        temperature: 0.3,
        max_tokens: 350,
        messages: [{ role: 'system', content: systemPrompt }, ...history.filter((item) => ['user', 'assistant'].includes(item?.role) && typeof item?.content === 'string'), { role: 'user', content: message }],
      }),
    })

    if (!aiResponse.ok) throw new Error(`AI provider returned ${aiResponse.status}`)
    const data = await aiResponse.json()
    const answer = data.choices?.[0]?.message?.content?.trim()
    if (!answer) throw new Error('AI provider returned an empty answer')
    return response.json({ answer, source: 'ai' })
  } catch (error) {
    console.error('Assistant request failed:', error.message)
    return response.json({ answer: getFallbackAnswer(message), source: 'local' })
  }
}