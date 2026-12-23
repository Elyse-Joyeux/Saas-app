"use client"

import * as React from "react"
import {
  Controller,
  FormProvider,
  useFormContext,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

const Form = FormProvider

type FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = { name: TName }

const FormFieldContext = React.createContext<FormFieldContextValue | null>(null)

function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(props: ControllerProps<TFieldValues, TName>) {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  )
}

type FormItemContextValue = { id: string }
const FormItemContext = React.createContext<FormItemContextValue | null>(null)

function useFormField() {
  const fieldContext = React.useContext(FormFieldContext)
  const itemContext = React.useContext(FormItemContext)
  const { getFieldState, formState } = useFormContext()

  if (!fieldContext || !itemContext) {
    throw new Error("Form components must be used inside FormField and FormItem.")
  }

  const fieldState = getFieldState(fieldContext.name, formState)
  return {
    id: itemContext.id,
    name: fieldContext.name,
    formItemId: `${itemContext.id}-form-item`,
    formDescriptionId: `${itemContext.id}-form-item-description`,
    formMessageId: `${itemContext.id}-form-item-message`,
    ...fieldState,
  }
}

function FormItem({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const id = React.useId()
  return (
    <FormItemContext.Provider value={{ id }}>
      <div className={className} {...props} />
    </FormItemContext.Provider>
  )
}

function FormLabel({
  className,
  ...props
}: React.ComponentProps<"label">) {
  const field = useFormField()
  return (
    <label
      className={className}
      htmlFor={field.formItemId}
      data-invalid={field.error ? "true" : undefined}
      {...props}
    />
  )
}

function FormControl({
  children,
}: {
  children: React.ReactElement<Record<string, unknown>>
}) {
  const field = useFormField()
  return React.cloneElement(children, {
    id: field.formItemId,
    "aria-describedby": field.error
      ? `${field.formDescriptionId} ${field.formMessageId}`
      : field.formDescriptionId,
    "aria-invalid": Boolean(field.error),
  })
}

function FormDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  const field = useFormField()
  return <p id={field.formDescriptionId} className={className} {...props} />
}

function FormMessage({
  className,
  children,
  ...props
}: React.ComponentProps<"p">) {
  const field = useFormField()
  const body = field.error?.message ?? children
  if (!body) return null
  return (
    <p id={field.formMessageId} className={className} {...props}>
      {String(body)}
    </p>
  )
}

export { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage }
