import { NextResponse } from 'next/server';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import { storeAssetBuffer } from '@/lib/storage';
import type { SocialFormatId } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const prompt = String(body.prompt || '').trim();
    const formatId = (body.format || 'instagram_portrait') as SocialFormatId;

    if (!prompt) {
      return NextResponse.json({ error: 'Image art-direction prompt is required.' }, { status: 400 });
    }

    if (!client) {
      return NextResponse.json(
        {
          error:
            'OpenAI API key is required to generate live GPT-Image hero assets. Add your key in Studio Settings or compose with Editorial Solid/Gradient mode.',
        },
        { status: 401 }
      );
    }

    const size = formatId === 'instagram_square' ? '1024x1024' : '1024x1536';

    const artDirectedPrompt = `${prompt}
CRITICAL ART DIRECTION CONSTRAINTS:
- Reserve smooth, uncluttered negative copy-space for typography overlay.
- Strictly NO text, NO typography, NO letters, NO numbers, NO fake logos, NO UI buttons inside the generated image.
- High-craft commercial studio photography / editorial lighting.`;

    const res = await client.images.generate({
      model: config.imageModel,
      prompt: artDirectedPrompt,
      size,
      quality: 'medium',
    });

    const first = res.data?.[0];
    if (first?.b64_json) {
      const buffer = Buffer.from(first.b64_json, 'base64');
      const savedUrl = await storeAssetBuffer({
        buffer,
        filename: `hero_${formatId}.png`,
        contentType: 'image/png',
        folder: 'generated',
      });
      return NextResponse.json({
        ok: true,
        imageUrl: savedUrl,
        modelUsed: config.imageModel,
      });
    }

    if (first?.url) {
      return NextResponse.json({
        ok: true,
        imageUrl: first.url,
        modelUsed: config.imageModel,
      });
    }

    throw new Error('OpenAI Image API returned no image payload.');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Hero visual generation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
