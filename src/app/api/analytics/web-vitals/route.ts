import { NextResponse } from 'next/server';
import { z } from 'zod';

const CORE_WEB_VITALS = ['CLS', 'FID', 'INP', 'LCP'] as const;

const webVitalSchema = z.object({
  name: z.enum(CORE_WEB_VITALS),
  value: z.number().finite(),
  rating: z.enum(['good', 'needs-improvement', 'poor']),
  path: z.string().optional(),
  timestamp: z.number().finite().optional(),
});

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = webVitalSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid web-vitals payload',
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  // Only the validated, known fields are logged; unknown keys are stripped and
  // the raw request body is never echoed back to the client.
  console.info('[Analytics Stub]', parsed.data);
  return NextResponse.json({ ok: true }, { status: 202 });
}
