import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'
import { generateContent } from './config/config'

jest.mock('./config/config', () => ({
  generateContent: jest.fn(),
}))

function submitPrompt(text) {
  const prompt = screen.getByRole('textbox', { name: 'Prompt' })
  fireEvent.change(prompt, { target: { value: text } })
  fireEvent.submit(prompt.closest('form'))
}

describe('Gemini chat', () => {
  beforeEach(() => {
    window.localStorage.clear()
    generateContent.mockReset()
  })

  test('keeps follow-up turns in the same chat and allows returning to recent chats', async () => {
    generateContent
      .mockResolvedValueOnce('First answer')
      .mockResolvedValueOnce('Follow-up answer')
    render(<App />)

    submitPrompt('What is Gemini?')
    expect(await screen.findByText('First answer')).toBeInTheDocument()

    submitPrompt('Tell me more')
    expect(await screen.findByText('Follow-up answer')).toBeInTheDocument()
    expect(generateContent).toHaveBeenLastCalledWith('Tell me more', {
      history: [
        { role: 'user', text: 'What is Gemini?', image: undefined },
        { role: 'model', text: 'First answer', image: undefined },
      ],
      image: null,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start a new chat' }))
    expect(screen.getByText('How can I help you today?')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'What is Gemini?' }))
    expect(screen.getByText('Follow-up answer')).toBeInTheDocument()
    await waitFor(() => {
      expect(window.localStorage.getItem('gemini-chat-history')).toContain('Tell me more')
    })
  })

  test('sends an attached image with the prompt', async () => {
    generateContent.mockResolvedValue('This is a test image.')
    render(<App />)

    const file = new File(['image data'], 'sample.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Choose an image'), { target: { files: [file] } })
    expect(await screen.findByAltText('Selected image: sample.png')).toBeInTheDocument()

    submitPrompt('Describe this image')
    expect(await screen.findByText('This is a test image.')).toBeInTheDocument()
    expect(generateContent).toHaveBeenCalledWith(
      'Describe this image',
      expect.objectContaining({ image: expect.objectContaining({ mimeType: 'image/png' }) })
    )
  })
})
