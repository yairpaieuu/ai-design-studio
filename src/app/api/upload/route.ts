import { NextResponse } from 'next/server';
import { storeAssetBuffer } from '@/lib/storage';

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get('file');
    const folderRaw = String(form.get('folder') || 'uploads');
    const folder = (
      ['fonts', 'references', 'generated', 'uploads', 'logos'].includes(folderRaw)
        ? folderRaw
        : 'uploads'
    ) as 'fonts' | 'references' | 'generated' | 'uploads' | 'logos';

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Missing file in form data' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const url = await storeAssetBuffer({
      buffer,
      filename: file.name || 'asset.bin',
      contentType: file.type || 'application/octet-stream',
      folder,
    });

    return NextResponse.json({
      ok: true,
      url,
      filename: file.name,
      contentType: file.type,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
