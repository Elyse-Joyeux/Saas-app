"use client";

import Vapi from "@vapi-ai/web"

// Uses the learner's own public key when given, otherwise Mentoro's.
export function createVapiClient(ownKey?: string | null) {
  const publicKey = ownKey || process.env.NEXT_PUBLIC_VAPI_WEB_TOKEN;
  return publicKey ? new Vapi(publicKey) : null;
}
