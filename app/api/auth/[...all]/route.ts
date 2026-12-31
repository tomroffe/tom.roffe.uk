import { authConfigured, getAuth } from "@/lib/auth";

async function handler(request: Request): Promise<Response> {
  if (!authConfigured()) return new Response("Not found", { status: 404 });
  return getAuth().handler(request);
}

export { handler as GET, handler as POST };
