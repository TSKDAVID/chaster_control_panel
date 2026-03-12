import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Public routes that don't require authentication
  const publicRoutes = ["/login", "/signup", "/", "/demo"];
  const isPublicRoute =
    publicRoutes.includes(pathname) || pathname.startsWith("/api/widget");

  // If not authenticated and trying to access protected route
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // If authenticated, check role-based access
  if (user) {
    // Allow /setup-profile without further checks (user has auth but may lack profile)
    if (pathname === "/setup-profile") {
      return supabaseResponse;
    }

    // Redirect authenticated users away from auth pages
    if (pathname === "/login" || pathname === "/signup") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }

    // Fetch user profile for role & suspension checks
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, email, is_suspended")
      .eq("id", user.id)
      .single();

    // Suspended users get redirected to /suspended (except the page itself)
    if (profile?.is_suspended && pathname !== "/suspended") {
      const url = request.nextUrl.clone();
      url.pathname = "/suspended";
      return NextResponse.redirect(url);
    }

    // Role-based route guards
    if (pathname.startsWith("/admin") || pathname.startsWith("/chaster-hq")) {

      // Chaster HQ: only super-admin role OR the designated owner email
      if (pathname.startsWith("/chaster-hq")) {
        const ownerEmail = process.env.SUPER_ADMIN_EMAIL;
        const isSuperAdmin =
          profile?.role === "super-admin" ||
          (ownerEmail && profile?.email === ownerEmail);

        if (!isSuperAdmin) {
          const url = request.nextUrl.clone();
          url.pathname = "/dashboard";
          return NextResponse.redirect(url);
        }
      }

      // Admin routes: block staff users
      if (pathname.startsWith("/admin") && profile?.role === "staff") {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        return NextResponse.redirect(url);
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
