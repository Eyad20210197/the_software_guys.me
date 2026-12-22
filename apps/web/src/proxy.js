import { NextResponse } from "next/server";
import { locales } from "./app/i18n.js";

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some(locale => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`));
  if (hasLocale) return NextResponse.next();
  request.nextUrl.pathname = `/en${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = { matcher: ["/((?!api|_next/static|_next/image|assets|favicon.ico|.*\\..*).*)"] };
