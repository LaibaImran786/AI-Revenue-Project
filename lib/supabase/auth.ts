import { createClient } from "./client";

export interface SignUpProfileInput {
  fullName: string;
  businessName: string;
  email: string;
  password: string;
}

export function validateSignUp(input: SignUpProfileInput) {
  const errors: Partial<Record<keyof SignUpProfileInput, string>> = {};
  if (!input.fullName.trim()) errors.fullName = "Please enter your full name.";
  if (!input.businessName.trim()) errors.businessName = "Please enter your business name.";
  if (!input.email.trim()) errors.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))
    errors.email = "Please enter a valid email address.";
  if (!input.password) errors.password = "Please create a password.";
  else if (input.password.length < 8) errors.password = "Password must be at least 8 characters.";
  return errors;
}

export async function signInUser(email: string, password: string) {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { success: false, error: error.message } : { success: true, data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unable to sign in." };
  }
}

export async function signUpWithProfile(input: SignUpProfileInput) {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: { data: { full_name: input.fullName.trim(), business_name: input.businessName.trim() } },
    });
    if (error) return { success: false, error: error.message };

    if (data.user) {
      const { error: profileError } = await supabase.from("profiles").upsert({
        id: data.user.id,
        full_name: input.fullName.trim(),
        business_name: input.businessName.trim(),
        email: input.email.trim(),
      }, { onConflict: "id" });

      if (profileError && profileError.code !== "42P01")
        return { success: false, error: profileError.message };
    }
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unable to create account." };
  }
}
