import { connection, NextResponse } from 'next/server';
import {
  deleteRecord,
  getActiveStorageMode,
  getStudioSnapshot,
  upsertRecord,
} from '@/lib/db';
import { DEFAULT_OPENAI_MODELS } from '@/lib/openai-client';
import type { DesignProject } from '@/lib/types';

export async function GET() {
  await connection();
  const snapshot = await getStudioSnapshot();
  return NextResponse.json({
    ...snapshot,
    meta: {
      hasServerApiKey: Boolean(process.env.OPENAI_API_KEY?.trim()),
      defaultModels: DEFAULT_OPENAI_MODELS,
      storage: getActiveStorageMode(),
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === 'save_project' && body.project) {
      const project: DesignProject = {
        ...body.project,
        updatedAt: new Date().toISOString(),
      };
      const saved = await upsertRecord('projects', project);
      return NextResponse.json({ ok: true, project: saved });
    }

    if (body.action === 'save_logo' && body.logo) {
      const logo = {
        id: body.logo.id || `logo_${Date.now()}`,
        name: String(body.logo.name || 'Brand Logo').trim(),
        url: String(body.logo.url || '').trim(),
        createdAt: body.logo.createdAt || new Date().toISOString(),
      };
      if (!logo.url) {
        return NextResponse.json({ error: 'Logo URL is required' }, { status: 400 });
      }
      const saved = await upsertRecord('logos', logo);
      return NextResponse.json({ ok: true, logo: saved });
    }

    if (body.action === 'delete_record' && body.collection && body.id) {
      const deleted = await deleteRecord(body.collection, body.id);
      return NextResponse.json({ ok: deleted });
    }

    return NextResponse.json({ error: 'Invalid studio action' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Studio API error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
