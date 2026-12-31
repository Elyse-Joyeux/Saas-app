// Liveness check for uptime monitors and deploy health probes.
export function GET() {
  return Response.json({ status: "ok", service: "mentoro" });
}
