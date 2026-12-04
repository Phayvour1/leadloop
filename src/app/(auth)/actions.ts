"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";
import { createUser, findUserByEmail } from "@/lib/auth/user-store";
import { rateLimit } from "@/lib/rate-limit";
import { getRepository } from "@/lib/repo";
import { pruneSampleWorkspaces } from "@/lib/repo/stores";
import { starterWorkspaceData } from "@/lib/seed";

export type AuthState = { error?: string; fields?: Record<string, string> } | undefined;

async function limited(bucket: string, max = 10) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return !rateLimit(`${bucket}:${ip}`, max, 10 * 60_000).ok;
}

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return /^\/app(\/[\w\-/]*)?(\?[\w=&%-]*)?$/.test(next) ? next : "/app";
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(80),
  company: z.string().trim().min(2, "What's the company called?").max(80),
  email: z.email("That email doesn't look right.").max(120),
  password: z.string().min(8, "Use at least 8 characters.").max(200),
});

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(["name", "company", "email", "password"].map((key) => [key, String(formData.get(key) ?? "")]));
  const fields = { name: raw.name, company: raw.company, email: raw.email };
  if (await limited("auth")) return { error: "Too many attempts. Try again in a few minutes.", fields };

  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, fields };

  const email = parsed.data.email.toLowerCase();
  const taken = { error: "An account with this email already exists. Sign in instead.", fields };
  if (await findUserByEmail(email)) return taken;

  const user = await createUser({
    id: randomUUID(),
    name: parsed.data.name,
    company: parsed.data.company,
    email,
    passwordHash: await hashPassword(parsed.data.password),
    createdAt: new Date().toISOString(),
  });
  if (!user) return taken;

  const workspace = `ws-${user.id}`;
  await getRepository(workspace).initialise(starterWorkspaceData(user.company));
  await createSession({ sub: user.id, name: user.name, company: user.company, workspace });
  redirect("/app?welcome=1");
}

const loginSchema = z.object({
  email: z.email("Enter the email you signed up with."),
  password: z.string().min(1, "Enter your password."),
});

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const raw = { email: String(formData.get("email") ?? ""), password: String(formData.get("password") ?? "") };
  const fields = { email: raw.email };
  if (await limited("auth")) return { error: "Too many attempts. Try again in a few minutes.", fields };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, fields };

  const user = await findUserByEmail(parsed.data.email);
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Email or password is incorrect.", fields };
  }

  await createSession({ sub: user.id, name: user.name, company: user.company, workspace: `ws-${user.id}` });
  redirect(safeNext(formData.get("next")));
}

/**
 * One click into a private copy of the sample agency's pipeline, so visitors can try
 * everything without registering. Each visitor gets their own copy; untouched copies
 * are pruned after 8 days.
 */
export async function openSampleWorkspace(formData: FormData) {
  if (await limited("sample", 20)) redirect("/login?error=busy");
  const id = randomBytes(10).toString("base64url");
  await pruneSampleWorkspaces().catch(() => undefined);
  await createSession({ sub: `sample-${id}`, name: "Maya Okafor", company: "Northwind Studio", workspace: `sample-${id}`, sample: true });
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
