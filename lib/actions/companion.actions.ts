"use server"

import { auth } from "@clerk/nextjs/server";
import { createSupabaseClient } from "@/lib/supabase";

export async function createCompanion(formData: CreateCompanion) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Sign in to save a companion.");
  }

  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("companions")
    .insert({ ...formData, author: userId })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to create a companion.");
  }

  return { id: String(data.id) };
}
