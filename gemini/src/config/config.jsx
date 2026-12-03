function encodeImage(image) {
    if (!image) return undefined;

    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(image.dataUrl);
    if (!match) {
        throw new Error('The selected image is not in a supported format.');
    }

    return { mimeType: match[1], data: match[2] };
}

export async function generateContent(prompt, { image, history = [] } = {}) {
    const requestHistory = history.slice(-12).map((message) => ({
        role: message.role,
        text: message.text,
        image: encodeImage(message.image),
    }));

    const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            prompt,
            history: requestHistory,
            image: encodeImage(image),
        }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
        throw new Error(
            'The Gemini API server is not running. Stop the current app and restart it with "npm.cmd start".'
        );
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Unable to generate a response.');
    }

    if (typeof data.text !== 'string' || !data.text.trim()) {
        throw new Error('Gemini returned an empty response.');
    }

    return data.text;
}
