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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { createCompanion } from "@/lib/actions/companion.actions";

const formSchema = z.object({
  name: z.string().trim().min(1, "Companion name is required."),
  subject: z.string().min(1, "Choose a subject."),
  topic: z.string().trim().min(1, "Enter a topic for your companion."),
  voice: z.string().min(1, "Choose a voice."),
  style: z.string().min(1, "Choose a speaking style."),
  duration: z
    .string()
    .regex(/^[1-9]\d*$/, "Enter a duration of at least 1 minute."),
})

type CompanionFormValues = z.infer<typeof formSchema>

const selectClassName =
  "input h-10 w-full rounded-md border border-input bg-background px-3 text-sm capitalize"

const CompanionForm = () => {
  const [submitted, setSubmitted] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const router = useRouter()
  const form = useForm<CompanionFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      subject: "",
      topic: "",
      voice: "",
      style: "",
      duration: "15",
    },
  })

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setSubmitted(false)
    setSubmitError(null)

    try {
      const companion = await createCompanion({
        ...values,
        duration: Number(values.duration),
      })

      setSubmitted(true)
      router.push(`/companions/${companion.id}`)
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
              <FormLabel className="text-sm font-medium">Companion name</FormLabel>
              <FormControl>
                <Input
                  placeholder="Enter the companion name"
                  className="input h-10 rounded-md border border-black bg-white px-3 text-sm"
                  {...field}
                />
              </FormControl>
              <FormDescription className="text-sm text-muted-foreground">
                This is the name your companion will use during lessons.
              </FormDescription>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="subject"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium">Subject</FormLabel>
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
              <FormLabel className="text-sm font-medium">
                What should the companion help with?
              </FormLabel>
              <FormControl>
                <textarea
                  {...field}
                  rows={4}
                  placeholder="For example: derivatives and integrals"
                  className="input min-h-24 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </FormControl>
              <FormMessage className="text-sm text-destructive" />
            </FormItem>
          )}
        />

        <div className="grid gap-6 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="voice"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel className="text-sm font-medium">Voice</FormLabel>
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
                <FormLabel className="text-sm font-medium">Style</FormLabel>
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
        </div>

        <FormField
          control={form.control}
          name="duration"
          render={({ field }) => (
            <FormItem className="space-y-2">
              <FormLabel className="text-sm font-medium">
                Estimated session duration in minutes
              </FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  step={1}
                  className="input h-10 rounded-md border border-black bg-white px-3 text-sm"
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
        <Button type="submit" className="w-full cursor-pointer" disabled={form.formState.isSubmitting}>
          Build Your Companion
        </Button>
      </form>
    </Form>
  )
}

export default CompanionForm
