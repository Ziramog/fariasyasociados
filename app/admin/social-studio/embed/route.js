export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { resolveServerSocialAccess } from '@/utils/socialServerGate';

export async function GET() {
  try {
    const { access } = await resolveServerSocialAccess();
    if (!access.visible || !access.enabled) {
      return new NextResponse(
        'Acceso no autorizado o Módulo Social Pro no habilitado',
        { status: 403 }
      );
    }

    const htmlPath = path.join(
      process.cwd(),
      'data',
      'social-studio',
      'Farias_Social_Studio_2_9.html'
    );
    if (!fs.existsSync(htmlPath)) {
      return new NextResponse('Editor Social Studio 2.9 no encontrado', { status: 404 });
    }

    const html = fs.readFileSync(htmlPath, 'utf8');

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Frame-Options': 'SAMEORIGIN',
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    console.error('[SocialStudio-Embed] Error:', err);
    return new NextResponse('Error al cargar Social Studio', { status: 500 });
  }
}
