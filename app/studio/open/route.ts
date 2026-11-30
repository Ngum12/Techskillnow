import { NextResponse } from "next/server";
import { rememberRequest, requestByKey } from "@/lib/studio/server";

/** Private link: checks the key, remembers the request in this browser, then opens it without the key in the address bar. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const request = await requestByKey(url.searchParams.get("r") ?? "", url.searchParams.get("k") ?? "");
  if (!request) return NextResponse.redirect(new URL("/studio/orders?link=invalid", url.origin), 303);
  await rememberRequest(request.reference, request.access_token);
  return NextResponse.redirect(new URL(`/studio/orders/${request.reference}`, url.origin), 303);
}
