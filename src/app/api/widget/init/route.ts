import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return NextResponse.json(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  try {
    const {
      company_id,
      customer_name,
      customer_email,
      browser,
      os,
      device,
      current_page,
      referrer,
    } = await req.json();

    if (!company_id || !customer_name || !customer_email) {
      return NextResponse.json(
        { error: "company_id, customer_name, and customer_email are required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const supabase = createAdminClient();

    // 0. Check if visitor is blocked
    const { data: blocked } = await supabase
      .from("blocked_visitors")
      .select("id")
      .eq("company_id", company_id)
      .or(`email.eq.${customer_email},ip_address.eq.${req.headers.get("x-forwarded-for") || "unknown"}`)
      .limit(1);

    if (blocked && blocked.length > 0) {
      return NextResponse.json(
        { error: "blocked", message: "Chat is currently unavailable." },
        { status: 403, headers: corsHeaders }
      );
    }

    // Get IP from headers
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

    // 1. Upsert widget customer with visitor intelligence
    const { data: customer, error: customerError } = await supabase
      .from("widget_customers")
      .upsert(
        {
          company_id,
          name: customer_name,
          email: customer_email,
          browser: browser || null,
          os: os || null,
          device: device || null,
          current_page: current_page || null,
          referrer: referrer || null,
          ip_address: ip,
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "company_id,email" }
      )
      .select()
      .single();

    if (customerError) {
      return NextResponse.json(
        { error: customerError.message },
        { status: 500, headers: corsHeaders }
      );
    }

    // 2. Find an open conversation for this customer
    const { data: existingConversation } = await supabase
      .from("conversations")
      .select("id")
      .eq("company_id", company_id)
      .eq("customer_email", customer_email)
      .eq("status", "open")
      .limit(1)
      .single();

    if (existingConversation) {
      return NextResponse.json(
        {
          conversation_id: existingConversation.id,
          customer_id: customer.id,
        },
        { headers: corsHeaders }
      );
    }

    // 3. Create a new conversation
    const { data: newConversation, error: convError } = await supabase
      .from("conversations")
      .insert({
        company_id,
        customer_name,
        customer_email,
        status: "open",
        type: "customer",
        widget_customer_id: customer.id,
      })
      .select()
      .single();

    if (convError) {
      return NextResponse.json(
        { error: convError.message },
        { status: 500, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      {
        conversation_id: newConversation.id,
        customer_id: customer.id,
      },
      { headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400, headers: corsHeaders }
    );
  }
}
