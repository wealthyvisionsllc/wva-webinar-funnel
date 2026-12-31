import { handleZoomEvent } from "@/lib/zoom/events";
import { verifyZoomSignature, zoomValidationResponse } from "@/lib/integrations/payments";

export async function POST(request: Request) {
  const secret = process.env.ZOOM_WEBHOOK_SECRET_TOKEN;
  if (!secret) return Response.json({ ok: false }, { status: 503 });
  const raw = await request.text();
  let body: { event?: string; event_ts?: number; payload?: { plainToken?: string; object?: Record<string, unknown> } };
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (body.event === "endpoint.url_validation" && body.payload?.plainToken) {
    if (
      request.headers.get("x-zm-signature") &&
      !verifyZoomSignature(
        raw,
        request.headers.get("x-zm-signature"),
        request.headers.get("x-zm-request-timestamp"),
        secret,
      )
    ) {
      return Response.json({ ok: false }, { status: 401 });
    }
    return Response.json(zoomValidationResponse(body.payload.plainToken, secret));
  }
  if (
    !verifyZoomSignature(
      raw,
      request.headers.get("x-zm-signature"),
      request.headers.get("x-zm-request-timestamp"),
      secret,
    )
  ) {
    return Response.json({ ok: false }, { status: 401 });
  }
  try {
    const result = await handleZoomEvent(body);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("zoom_webhook_failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false }, { status: 500 });
  }
}
