"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useId } from "react";
import { useFormStatus } from "react-dom";

import { login, openSampleWorkspace, signup } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="xl" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : children}
    </Button>
  );
}

function Field({ label, hint, error, ...props }: Omit<React.ComponentProps<typeof Input>, "id"> & { label: string; hint?: string; error?: boolean }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} className="h-9 text-[13.5px]" aria-invalid={error || undefined} {...props} />
      {hint && <p className="text-[11.5px] text-subtle">{hint}</p>}
    </div>
  );
}

function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-hot/25 bg-hot/10 px-3 py-2 text-[12.5px] text-hot">
      {message}
    </p>
  );
}

function SampleSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="xl" className="w-full" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : label}
    </Button>
  );
}

export function SampleEntry({ label = "Open the sample workspace" }: { label?: string }) {
  const next = useSearchParams().get("next") ?? "";
  return (
    <form action={openSampleWorkspace}>
      <input type="hidden" name="next" value={next} />
      <SampleSubmit label={label} />
    </form>
  );
}

function Divider() {
  return (
    <div className="my-6 flex items-center gap-3 text-[11.5px] text-subtle">
      <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const busy = params.get("error") === "busy" ? "Too many sample workspaces opened from here. Try again in a few minutes." : undefined;
  return (
    <>
      <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Sign in to Leadloop</h1>
      <p className="mt-1.5 text-[13.5px] text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-accent-ink hover:underline">
          Create an account
        </Link>
      </p>
      <form action={action} className="mt-7 space-y-3.5">
        <input type="hidden" name="next" value={next} />
        <Field name="email" type="email" label="Work email" autoComplete="email" required defaultValue={state?.fields?.email} />
        <Field name="password" type="password" label="Password" autoComplete="current-password" required error={Boolean(state?.error)} />
        <ErrorNote message={state?.error ?? busy} />
        <Submit>
          Sign in <ArrowRight />
        </Submit>
      </form>
      <Divider />
      <SampleEntry />
      <p className="mt-3 text-[12px] leading-relaxed text-subtle">
        A private copy of Northwind Studio&apos;s pipeline: 40 scored enquiries, their replies and routing. Change anything; it&apos;s yours.
      </p>
    </>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signup, undefined);
  return (
    <>
      <h1 className="text-[22px] font-semibold tracking-[-0.03em]">Create your workspace</h1>
      <p className="mt-1.5 text-[13.5px] text-muted">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-accent-ink hover:underline">
          Sign in
        </Link>
      </p>
      <form action={action} className="mt-7 space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field name="name" label="Your name" autoComplete="name" required defaultValue={state?.fields?.name} />
          <Field name="company" label="Company" autoComplete="organization" required defaultValue={state?.fields?.company} />
        </div>
        <Field name="email" type="email" label="Work email" autoComplete="email" required defaultValue={state?.fields?.email} />
        <Field name="password" type="password" label="Password" autoComplete="new-password" minLength={8} required hint="At least 8 characters." />
        <ErrorNote message={state?.error} />
        <Submit>
          Create workspace <ArrowRight />
        </Submit>
        <p className="text-[12px] leading-relaxed text-subtle">Free for up to 100 leads a month. No card.</p>
      </form>
      <Divider />
      <SampleEntry label="Look around the sample workspace first" />
    </>
  );
}
