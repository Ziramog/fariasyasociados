export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { resolveServerSocialAccess } from '@/utils/socialServerGate';

export async function GET() {
  try {
    const { access } = await resolveServerSocialAccess();
    return NextResponse.json(access, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    console.error('[SocialStudio-Status] Error:', err);
    return NextResponse.json(
      { visible: false, enabled: false, shadowed: false },
      { status: 500 }
    );
  }
}
