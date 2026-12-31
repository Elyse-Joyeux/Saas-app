"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { subjects } from "@/constants"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { createCompanion, updateCompanion } from "@/lib/actions/companion.actions";

const formSchema = z.object({
  name: z.string().trim().min(1, "Companion name is required."),
  subject: z.string().min(1, "Choose a subject."),
  topic: z.string().trim().min(1, "Enter a topic for your companion."),
  voice: z.string().min(1, "Choose a voice."),
  style: z.string().min(1, "Choose a speaking style."),
  duration: z
    .string()
    .regex(/^[1-9]\d*$/, "Enter a duration of at least 1 minute.")
    .refine((v) => Number(v) <= 120, "Keep lessons to 120 minutes or less."),
})

type CompanionFormValues = z.infer<typeof formSchema>

const selectClassName =
  "input h-11 w-full rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 text-sm capitalize"

type CompanionFormProps = {
  /** Existing companion to edit. Omit to build a new one. */
  companion?: { id: string; name: string; subject: string; topic: string; voice: string; style: string; duration: number }
  /** Defaults from the learner's settings. */
  defaults?: { voice?: string; style?: string; duration?: number }
}

const CompanionForm = ({ companion, defaults }: CompanionFormProps = {}) => {
  const [submitted, setSubmitted] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const router = useRouter()
  const form = useForm<CompanionFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: companion?.name ?? "",
      subject: companion?.subject ?? "",
      topic: companion?.topic ?? "",
      voice: companion?.voice ?? defaults?.voice ?? "",
      style: companion?.style ?? defaults?.style ?? "",
      duration: String(companion?.duration ?? defaults?.duration ?? 15),
    },
  })

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setSubmitted(false)
    setSubmitError(null)

    try {
      const payload = { ...values, duration: Number(values.duration) }
      const saved = companion
        ? await updateCompanion(companion.id, payload)
        : await createCompanion(payload)

      setSubmitted(true)
      router.push(`/companions/${saved.id}`)
      router.refresh()
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Could not save your companion.",
      )
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        onChange={() => {
          setSubmitted(false)
          setSubmitError(null)
        }}
        className="space-y-6"
        noValidate
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium text-slate-200">Companion name</FormLabel>
              <FormControl>
                <Input
                  placeholder="Enter the companion name - ex: Calculus King"
                  className="input h-11 rounded-[0.8rem] px-4 text-sm"
                  {...field}
                />
              </FormControl>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="subject"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium text-slate-200">Subject</FormLabel>
              <FormControl>
                <select {...field} className={selectClassName}>
                  <option value="">Select a subject</option>
                  {subjects.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="topic"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium text-slate-200">
                What should this companion teach?
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="Enter the topic you want to learn - ex: Derivatives"
                  className="input h-11 rounded-[0.8rem] px-4 text-sm"
                  {...field}
                />
              </FormControl>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="voice"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium text-slate-200">Voice Type</FormLabel>
              <FormControl>
                <select {...field} className={selectClassName}>
                  <option value="">Select a voice</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </FormControl>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="style"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium text-slate-200">Speaking Style</FormLabel>
              <FormControl>
                <select {...field} className={selectClassName}>
                  <option value="">Select a style</option>
                  <option value="formal">Formal</option>
                  <option value="casual">Casual</option>
                </select>
              </FormControl>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="duration"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium text-slate-200">
                Estimated session duration in minutes
              </FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  step={1}
                  className="input h-11 rounded-[0.8rem] px-4 text-sm"
                  {...field}
                />
              </FormControl>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        {submitted && (
          <p role="status" className="text-sm text-muted-foreground">Companion saved.</p>
        )}
        {submitError && (
          <p role="alert" className="text-sm text-destructive">{submitError}</p>
        )}
        <Button type="submit" className="btn-primary h-12 w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting
            ? companion ? "Saving..." : "Building..."
            : companion ? "Save changes" : "Build Companion"}
        </Button>
      </form>
    </Form>
  )
}

export default CompanionForm
