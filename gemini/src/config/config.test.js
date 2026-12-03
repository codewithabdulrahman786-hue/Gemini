import { generateContent } from './config'

describe('generateContent', () => {
  beforeEach(() => {
    global.fetch = jest.fn()
  })

  afterEach(() => {
    delete global.fetch
  })

  test('sends the prompt, conversation history, and attached image to the backend', async () => {
    global.fetch.mockResolvedValue({
      headers: { get: () => 'application/json' },
      ok: true,
      json: async () => ({ text: 'Image answer' }),
    })

    const answer = await generateContent('What is in this picture?', {
      image: { dataUrl: 'data:image/png;base64,YWJj' },
      history: [{ role: 'user', text: 'Earlier question' }],
    })

    const request = JSON.parse(global.fetch.mock.calls[0][1].body)
    expect(answer).toBe('Image answer')
    expect(request).toEqual({
      prompt: 'What is in this picture?',
      image: { mimeType: 'image/png', data: 'YWJj' },
      history: [{ role: 'user', text: 'Earlier question', image: undefined }],
    })
  })

  test('reports when the API server returns HTML instead of JSON', async () => {
    global.fetch.mockResolvedValue({
      headers: { get: () => 'text/html' },
    })

    await expect(generateContent('Hello')).rejects.toThrow('Gemini API server is not running')
  })
})
