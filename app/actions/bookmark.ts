// app/actions/bookmarks.ts
"use server";

import { createSupabaseAdmin } from "@/lib/supabase-server";
import { getCurrentUserId } from "@/lib/auth";
import { ActionResponse } from "@/types/actionResponseTypes";
import { bookmarkCreate, bookmarkUpdate, Bookmark } from "@/types/bookmarkTypes";
import { revalidatePath } from "next/cache";

export async function createBookmark(bookmarkData: bookmarkCreate): Promise<ActionResponse<Bookmark[]>> {
  const { title, url } = bookmarkData;
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Unauthorized", statusCode: 401 };

    const supabase = createSupabaseAdmin();
    if (!supabase) throw new Error("Supabase not configured");

    const { data: existing } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("user_id", userId)
      .eq("url", url)
      .single();

    if (existing) return { success: false, error: "URL already bookmarked", statusCode: 409 };

    const { data, error } = await supabase
      .from("bookmarks")
      .insert({ title, url, user_id: userId })
      .select();

   if(error){
    return { success:false,error:error.message,statusCode:409 }
   }
   revalidatePath('/bookmarks')
   return { success: true, data: data as Bookmark[], message: "Bookmark created successfully", statusCode: 201 };
  } catch (err) {
    return { 
      success: false, 
      error: err instanceof Error ? err.message : "Unknown error",
      statusCode: 500
    };
  }
}


export async function deleteBookmark(id: string) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Unauthorized", statusCode: 401 };

    const supabase = createSupabaseAdmin();
    if (!supabase) throw new Error("Supabase not configured");

    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return { success: false, error: error.message, statusCode: 400 };
    return { success: true, data: null, message: "Bookmark deleted successfully", statusCode: 200 };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Unknown error", statusCode: 500 };
  }
}

export async function editBookmark(
  id: string,
  data: bookmarkUpdate
): Promise<ActionResponse<Bookmark | null>> {
  const { title, url } = data;
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Unauthorized", statusCode: 401 };

    const supabase = createSupabaseAdmin();
    if (!supabase) throw new Error("Supabase not configured");

    if (!title?.trim() || !url?.trim()) {
      return { success: false, error: "Title and URL are required", statusCode: 400 };
    }

    const { data: existingRow } = await supabase
      .from("bookmarks")
      .select("user_id")
      .eq("id", id)
      .eq("user_id", userId)
      .single();

    if (!existingRow) return { success: false, error: "Bookmark not found", statusCode: 404 };

    const { data: duplicate } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("user_id", userId)
      .eq("url", url)
      .neq("id", id)
      .maybeSingle();

    if (duplicate) {
      return { success: false, error: "URL already bookmarked", statusCode: 409 };
    }

    const { data: updated, error } = await supabase
      .from("bookmarks")
      .update({ title: title.trim(), url: url.trim() })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      return { success: false, error: error.message, statusCode: 400 };
    }

    revalidatePath("/bookmarks");
    return {
      success: true,
      data: updated as Bookmark,
      message: "Bookmark updated successfully",
      statusCode: 200,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
      statusCode: 500,
    };
  }
}


export async function getAllBookmarks() {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false, error: "Unauthorized", statusCode: 401, data: [] };

    const supabase = createSupabaseAdmin();
    if (!supabase) throw new Error("Supabase not configured");

    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) return { success: false, error: error.message, statusCode: 400 };
    if (!data || data.length === 0) return { success: true, data: [], message: "No Bookmark found", statusCode: 200 };
    return { success: true, data, statusCode: 200 };
  } catch (err) {
    console.error("Server error:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error", statusCode: 500 };
  }
}