import mammoth from 'mammoth';

export async function POST(request) {
  try {
    const arrayBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await mammoth.extractRawText({ buffer });
    const text = result.value.trim();

    if (!text) {
      return Response.json({ error: 'Could not extract text from document' }, { status: 400 });
    }

    // Truncate if extremely long (>50k chars) to avoid token limits
    const truncated = text.length > 50000
      ? text.slice(0, 50000) + '\n\n[Document truncated for length]'
      : text;

    return Response.json({ text: truncated });
  } catch (error) {
    console.error('DOCX extraction error:', error);
    return Response.json({ error: 'Failed to extract document text' }, { status: 500 });
  }
}
