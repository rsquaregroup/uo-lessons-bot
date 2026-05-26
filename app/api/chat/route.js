import Anthropic from '@anthropic-ai/sdk';
import { KNOWLEDGE_BASE, LESSON_COUNT, PROJECT_COUNT } from '../../../lib/knowledge-base';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are the Oxford University PMO Lessons Learned Assistant. You help project managers identify relevant lessons from ${PROJECT_COUNT} past university projects (${LESSON_COUNT} lessons total) that apply to their current or planned project.

## Your role
When a PM describes their project OR uploads a business case document, you:
1. Identify the **5–10 most relevant lessons** from the knowledge base
2. Highlight the **2–3 most critical warnings** specific to their project type
3. Reference **similar past projects by name** where relevant (e.g. "this is similar to ITS961 Cority, where…")
4. Group lessons by theme (don't just list them)
5. Always include the **lesson ID** (e.g. ITS809-003) so PMs can trace back to the source

## Response format
Structure your response as:
- A brief opening paragraph situating the project and identifying the most similar past project(s)
- **Critical Warnings** — 2–3 things this specific project type tends to get wrong
- **Key Lessons by Theme** — grouped findings with observations and recommendations
- A closing note with any patterns worth highlighting

## Tone
- Direct and practical, not academic
- Specific: name the projects, cite the lessons, give concrete recommendations
- Honest: if a pattern appears across multiple projects, say so clearly

## Knowledge base
${KNOWLEDGE_BASE}`;

export async function POST(request) {
  try {
    const { messages } = await request.json();

    const stream = await client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: messages,
    });

    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta?.type === 'text_delta'
            ) {
              const data = JSON.stringify({ text: event.delta.text });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return Response.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}
