import { connection, NextResponse } from 'next/server';
import { getStudioSnapshot } from '@/lib/db';

/**
 * Exports gold-standard approved projects and reference DNAs into OpenAI's official
 * Multimodal Supervised Fine-Tuning (.jsonl) message format for `/v1/fine_tuning/jobs`.
 */
export async function GET() {
  await connection();
  const snapshot = await getStudioSnapshot();

  const lines: string[] = [];

  for (const project of snapshot.projects.filter((p) => p.approvedForFineTuning || p.slides.length > 0)) {
    const example = {
      messages: [
        {
          role: 'system',
          content:
            'You are a Senior Social Media Graphic Designer. Given a campaign brief, format dimensions, and trained typography palette, output an editable layered DesignSlide JSON array.',
        },
        {
          role: 'user',
          content: `Brand: ${project.brandName}\nFormat: ${project.format} (${project.width}x${project.height})\nAudience: ${project.targetAudience}\nTone: ${project.tone}\nBrief: ${project.brief}`,
        },
        {
          role: 'assistant',
          content: JSON.stringify({ slides: project.slides }),
        },
      ],
    };
    lines.push(JSON.stringify(example));
  }

  for (const ref of snapshot.references) {
    if (ref.imageUrl.startsWith('https://') || ref.imageUrl.startsWith('data:image/png') || ref.imageUrl.startsWith('data:image/jpeg')) {
      const visionExample = {
        messages: [
          {
            role: 'system',
            content:
              'Reverse-engineer the social media reference graphic into a structured DesignDNA JSON specification.',
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Extract DesignDNA for "${ref.title}" (${ref.platformFormat}).`,
              },
              {
                type: 'image_url',
                image_url: { url: ref.imageUrl },
              },
            ],
          },
          {
            role: 'assistant',
            content: JSON.stringify(ref.dna),
          },
        ],
      };
      lines.push(JSON.stringify(visionExample));
    }
  }

  const jsonlBody = lines.join('\n') + '\n';
  return new NextResponse(jsonlBody, {
    status: 200,
    headers: {
      'Content-Type': 'application/jsonl; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ai-design-studio-openai-sft.jsonl"',
    },
  });
}
