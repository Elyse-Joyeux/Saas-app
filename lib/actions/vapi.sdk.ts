"use client";

import Vapi from "@vapi-ai/web"

export function createVapiClient() {
  const publicKey = process.env.NEXT_PUBLIC_VAPI_WEB_TOKEN;
  return publicKey ? new Vapi(publicKey) : null;
}
