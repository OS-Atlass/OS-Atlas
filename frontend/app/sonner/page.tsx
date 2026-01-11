"use client"

import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export default function SonnerTestPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-background text-foreground p-8">
      <h1 className="text-4xl font-bold mb-8">Toast Style Test (Top Right)</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-md w-full">
        <Button
          onClick={() => toast("Default toast message")}
          variant="outline"
          className="w-full"
        >
          Default Toast
        </Button>

        <Button
          onClick={() =>
            toast.success("Operation successful!", {
              description: "Your changes have been saved.",
            })
          }
          className="bg-green-600 hover:bg-green-700 text-white w-full"
        >
          Success Toast
        </Button>

        <Button
          onClick={() =>
            toast.error("Something went wrong", {
              description: "Please try again later.",
            })
          }
          variant="destructive"
          className="w-full"
        >
          Error Toast
        </Button>

        <Button
          onClick={() =>
            toast.info("New updates available", {
              description: "Check out the latest features.",
            })
          }
          className="bg-blue-600 hover:bg-blue-700 text-white w-full"
        >
          Info Toast
        </Button>

        <Button
          onClick={() =>
            toast.warning("Warning: Low battery", {
              description: "Please plug in your device.",
            })
          }
          className="bg-yellow-600 hover:bg-yellow-700 text-white w-full"
        >
          Warning Toast
        </Button>

        <Button
          onClick={() =>
            toast("Event has been created", {
              action: {
                label: "Undo",
                onClick: () => console.log("Undo"),
              },
            })
          }
          variant="secondary"
          className="w-full"
        >
          Toast with Action
        </Button>
      </div>

      <div className="mt-12 p-6 rounded-xl border border-border bg-card max-w-md">
        <h2 className="text-xl font-bold mb-4">Theme Context</h2>
        <p className="text-muted-foreground">
          This background allows checking contrast and integration with the
          &quot;Cyber-Industrial&quot; theme.
        </p>
      </div>
    </div>
  )
}
