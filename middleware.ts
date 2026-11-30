import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { corsHeaders, securityHeaders } from "@/lib/headers";

export function middleware(request: NextRequest) {
  const headers = [
    ...securityHeaders(process.env.NODE_ENV === "production"),
    ...corsHeaders(request.headers.get("origin"), (process.env.CORS_ORIGINS || "").split(",").map((item) => item.trim()).filter(Boolean)),
  ];
  if (request.method === "OPTIONS") {
    const response = new NextResponse(null, { status: 204 });
    for (const [key, value] of headers) response.headers.set(key, value);
    return response;
  }
  const response = NextResponse.next();
  for (const [key, value] of headers) response.headers.set(key, value);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
