"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Session, submitSessionFeedback, API_BASE_URL } from "@/lib/api"
import { Loader2, Star, AlertCircle, CheckCircle, XCircle } from "lucide-react"
import { useRouter, usePathname } from "next/navigation"

// We need a specific fetch for sessions that need feedback
// Since we can't easily modify the main fetchSessions API query without backend changes,
// we will fetch recent sessions and filter them client-side for now.
// Ideally, backend should provide /sessions/pending-feedback

export default function SessionFeedbackModal() {
    const { user, token } = useAuth()
    const router = useRouter()
    const pathname = usePathname()
    const [submitting, setSubmitting] = useState(false)
    const [sessionToreview, setSessionToReview] = useState<Session | null>(null)

    // Form State
    const [rating, setRating] = useState(0)
    const [status, setStatus] = useState<string>("")
    const [notes, setNotes] = useState("")
    const [error, setError] = useState("")

    useEffect(() => {
        if (!token || !user) {
            return
        }

        const checkPendingFeedback = async () => {
            try {
                // Fetch sessions (Assuming we have a way to get them. We'll use the generic getSessions and filter)
                // We need an endpoint that returns sessions. existing getSessions uses /api/mentor/sessions
                // which works for both roles if implemented correctly.

                const response = await fetch(
                    `${API_BASE_URL}/api/mentor/sessions?status=ACCEPTED`,
                    {
                        headers: { Authorization: `Bearer ${token}` },
                    }
                )

                if (!response.ok) return

                const data = await response.json()
                const sessions: Session[] = data.sessions || []

                // Filter for sessions that:
                // 1. Have ended (endTime < now)
                // 2. Do NOT have feedback from current user
                const now = new Date()

                const pendingSession = sessions.find((s) => {
                    const endTime = new Date(s.endTime)
                    const isEnded = endTime < now

                    if (!isEnded) return false

                    if (user.isMentor) {
                        // If I am mentor, check if I have given feedback
                        // API needs to return my feedback status.
                        // Currently Session interface has mentorFeedback field
                        return !s.mentorFeedback
                    } else {
                        return !s.studentFeedback
                    }
                })

                if (pendingSession) {
                    setSessionToReview(pendingSession)
                }
            } catch (err) {
                console.error("Error checking pending feedback:", err)
            } finally {
                // Stop loading
            }
        }

        checkPendingFeedback()
        // Poll every minute? Or just once on mount. User said pop up "after session timing ends".
        // If user is online, we might want to poll.
        const interval = setInterval(checkPendingFeedback, 60000)
        return () => clearInterval(interval)
    }, [token, user])

    const handleSubmit = async () => {
        if (!sessionToreview || !status) {
            setError("Please select an option")
            return
        }
        if (!user?.isMentor && rating === 0) {
            setError("Please provide a rating")
            return
        }

        try {
            setSubmitting(true)
            setError("")

            await submitSessionFeedback(token!, sessionToreview._id, {
                rating: user?.isMentor ? undefined : rating,
                status,
                notes,
            })

            // Clear session and maybe fetch next one
            setSessionToReview(null)
            setRating(0)
            setStatus("")
            setNotes("")

            // Refresh page or trigger context update?
            router.refresh()
        } catch (err: unknown) {
            setError((err as Error).message || "Failed to submit feedback")
        } finally {
            setSubmitting(false)
        }
    }

    if (!sessionToreview || pathname?.startsWith("/pgpnsn")) return null

    const isMentor = user?.isMentor

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl relative">
                {/* Glow effect */}
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50" />

                <div className="p-6">
                    <div className="text-center mb-6">
                        <h2 className="text-xl font-bold text-white mb-2">
                            Session Feedback Required
                        </h2>
                        <p className="text-sm text-zinc-400">
                            Your session with{" "}
                            <span className="text-cyan-400 font-medium">
                                {isMentor
                                    ? sessionToreview.menteeId &&
                                        typeof sessionToreview.menteeId === "object"
                                        ? sessionToreview.menteeId.username
                                        : "Student"
                                    : sessionToreview.mentorId &&
                                        typeof sessionToreview.mentorId === "object"
                                        ? sessionToreview.mentorId.username
                                        : "Mentor"}
                            </span>{" "}
                            has ended.
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">
                            Please provide feedback to continue.
                        </p>
                    </div>

                    {!isMentor && (
                        <div className="mb-6 flex justify-center gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    onClick={() => setRating(star)}
                                    className="focus:outline-none transition-transform hover:scale-110"
                                >
                                    <Star
                                        className={`w-8 h-8 ${star <= rating
                                                ? "fill-yellow-400 text-yellow-400"
                                                : "text-zinc-600"
                                            }`}
                                    />
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="space-y-3 mb-6">
                        <p className="text-sm font-medium text-zinc-300 mb-2">
                            How did it go?
                        </p>

                        {isMentor ? (
                            // Mentor Options
                            <>
                                <button
                                    onClick={() => setStatus("Happened")}
                                    className={`w-full p-4 rounded-lg border text-left transition-all flex items-center gap-3 ${status === "Happened"
                                            ? "bg-cyan-900/20 border-cyan-500/50 text-white"
                                            : "bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:bg-zinc-800"
                                        }`}
                                >
                                    <CheckCircle
                                        className={`w-5 h-5 ${status === "Happened" ? "text-cyan-400" : "text-zinc-600"}`}
                                    />
                                    <span>Session happened nicely</span>
                                </button>
                                <button
                                    onClick={() => setStatus("Student Missed")}
                                    className={`w-full p-4 rounded-lg border text-left transition-all flex items-center gap-3 ${status === "Student Missed"
                                            ? "bg-red-900/20 border-red-500/50 text-white"
                                            : "bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:bg-zinc-800"
                                        }`}
                                >
                                    <AlertCircle
                                        className={`w-5 h-5 ${status === "Student Missed" ? "text-red-400" : "text-zinc-600"}`}
                                    />
                                    <span>I joined but student didn&apos;t</span>
                                </button>
                                <button
                                    onClick={() => setStatus("Mentor Issue")}
                                    className={`w-full p-4 rounded-lg border text-left transition-all flex items-center gap-3 ${status === "Mentor Issue"
                                            ? "bg-orange-900/20 border-orange-500/50 text-white"
                                            : "bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:bg-zinc-800"
                                        }`}
                                >
                                    <XCircle
                                        className={`w-5 h-5 ${status === "Mentor Issue" ? "text-orange-400" : "text-zinc-600"}`}
                                    />
                                    <span>I couldn&apos;t join for some reason</span>
                                </button>
                            </>
                        ) : (
                            // Student Options
                            <>
                                <button
                                    onClick={() => setStatus("Happened")}
                                    className={`w-full p-4 rounded-lg border text-left transition-all flex items-center gap-3 ${status === "Happened"
                                            ? "bg-cyan-900/20 border-cyan-500/50 text-white"
                                            : "bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:bg-zinc-800"
                                        }`}
                                >
                                    <CheckCircle
                                        className={`w-5 h-5 ${status === "Happened" ? "text-cyan-400" : "text-zinc-600"}`}
                                    />
                                    <span>Session happened nicely</span>
                                </button>
                                <button
                                    onClick={() => setStatus("Mentor Missed")}
                                    className={`w-full p-4 rounded-lg border text-left transition-all flex items-center gap-3 ${status === "Mentor Missed"
                                            ? "bg-red-900/20 border-red-500/50 text-white"
                                            : "bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:bg-zinc-800"
                                        }`}
                                >
                                    <AlertCircle
                                        className={`w-5 h-5 ${status === "Mentor Missed" ? "text-red-400" : "text-zinc-600"}`}
                                    />
                                    <span>I joined but mentor didn&apos;t</span>
                                </button>
                                <button
                                    onClick={() => setStatus("Student Issue")}
                                    className={`w-full p-4 rounded-lg border text-left transition-all flex items-center gap-3 ${status === "Student Issue"
                                            ? "bg-orange-900/20 border-orange-500/50 text-white"
                                            : "bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:bg-zinc-800"
                                        }`}
                                >
                                    <XCircle
                                        className={`w-5 h-5 ${status === "Student Issue" ? "text-orange-400" : "text-zinc-600"}`}
                                    />
                                    <span>I couldn&apos;t join for some reason</span>
                                </button>
                            </>
                        )}
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-900/20 border border-red-500/20 rounded text-red-400 text-sm text-center">
                            {error}
                        </div>
                    )}

                    <button
                        onClick={handleSubmit}
                        disabled={submitting || !status || (!isMentor && rating === 0)}
                        className="w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                    >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        Submit Feedback
                    </button>
                </div>
            </div>
        </div>
    )
}
