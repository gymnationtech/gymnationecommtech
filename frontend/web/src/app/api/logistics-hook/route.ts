import { NextRequest, NextResponse } from 'next/server';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://gymnationecommtech-api.onrender.com/api/v1';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const res = await fetch(`${API_BASE}/webhooks/logistics`, {
      method: 'POST',
      headers: {
        'Content-Type': req.headers.get('content-type') || 'application/json',
        ...(req.headers.get('x-api-key') ? { 'x-api-key': req.headers.get('x-api-key')! } : {}),
      },
      body,
    });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
    });
  } catch {
    return NextResponse.json({ success: false, message: 'Webhook forward failed' }, { status: 502 });
  }
}

export async function GET() {
  return NextResponse.json({ success: true, message: 'Logistics webhook endpoint active' });
}
