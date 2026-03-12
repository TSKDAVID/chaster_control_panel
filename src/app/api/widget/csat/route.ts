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
    const { conversation_id, rating, feedback } = await req.json();

    if (!conversation_id || !rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "conversation_id and rating (1-5) are required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const supabase = createAdminClient();

    // Get company_id from conversation
    const { data: convo } = await supabase
      .from("conversations")
      .select("company_id")
      .eq("id", conversation_id)
      .single();

    if (!convo) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404, headers: corsHeaders }
      );
    }

    const { data, error } = await supabase
      .from("csat_ratings")
      .upsert(
        {
          conversation_id,
          company_id: convo.company_id,
          rating,
          feedback: feedback || null,
        },
        { onConflict: "conversation_id" }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500, headers: corsHeaders }
      );
    }

    return NextResponse.json({ success: true, data }, { headers: corsHeaders });
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400, headers: corsHeaders }
    );
  }
}
