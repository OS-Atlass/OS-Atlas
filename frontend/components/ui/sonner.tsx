"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-right"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-brand-base group-[.toaster]:text-white group-[.toaster]:border-brand-accent/30 group-[.toaster]:shadow-brand-accent/10 group-[.toaster]:rounded-xl group-[.toaster]:backdrop-blur-md",
          description: "group-[.toast]:text-white/70",
          actionButton:
            "group-[.toast]:bg-brand-accent group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:bg-white/10 group-[.toast]:text-white/70",
          error:
            "group-[.toaster]:border-red-500/30 group-[.toaster]:bg-red-950/50 group-[.toaster]:text-red-200",
          success:
            "group-[.toaster]:border-green-500/30 group-[.toaster]:bg-green-950/50 group-[.toaster]:text-green-200",
          warning:
            "group-[.toaster]:border-yellow-500/30 group-[.toaster]:bg-yellow-950/50 group-[.toaster]:text-yellow-200",
          info: "group-[.toaster]:border-blue-500/30 group-[.toaster]:bg-blue-950/50 group-[.toaster]:text-blue-200",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
