"use client"

import React, { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Navbar } from "@/components/landing_page/Navbar"
import { Footer } from "@/components/landing_page/Footer"
import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Share2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface BlogPost {
  id: number
  slug: string
  heading: string
  title: string
  subHeading: string
  description: string
  img: string
  date: string
  author: string
  categories: string[]
  content?: string
}

const getCategoryColors = (category: string) => {
  const colors: Record<string, { text: string; bg: string; border: string }> = {
    Guide: {
      text: "text-emerald-400",
      bg: "bg-emerald-500/20",
      border: "border-emerald-500/30",
    },
    Programs: {
      text: "text-amber-400",
      bg: "bg-amber-500/20",
      border: "border-amber-500/30",
    },
    Technology: {
      text: "text-blue-400",
      bg: "bg-blue-500/20",
      border: "border-blue-500/30",
    },
    Community: {
      text: "text-rose-400",
      bg: "bg-rose-500/20",
      border: "border-rose-500/30",
    },
  }
  return (
    colors[category] || {
      text: "text-cyan-400",
      bg: "bg-cyan-500/20",
      border: "border-cyan-500/30",
    }
  )
}

export default function BlogPostDetail() {
  const params = useParams()
  const [post, setPost] = useState<BlogPost | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const response = await fetch("/data/blog.json")
        const data: BlogPost[] = await response.json()
        const foundPost = data.find((p) => p.slug === params.slug)
        setPost(foundPost || null)
      } catch (error) {
        console.error("Error fetching blog post:", error)
      } finally {
        setLoading(false)
      }
    }
    if (params.slug) {
      fetchPost()
    }
  }, [params.slug])

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-4xl font-black mb-4">POST NOT FOUND</h1>
        <p className="text-gray-400 mb-8 max-w-md">
          The intelligence report you are looking for has been moved or purged
          from our servers.
        </p>
        <Link
          href="/blog"
          className="flex items-center gap-2 px-6 py-3 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-cyan-400 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Terminal
        </Link>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-black text-white selection:bg-cyan-500/30 overflow-x-hidden">
      <Navbar />

      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
      </div>

      <main className="relative z-10">
        {/* Hero Header */}
        <section className="relative w-full h-[70vh] min-h-[500px] max-h-[800px] overflow-hidden">
          <Image
            src={post.img}
            alt={post.title}
            fill
            className="object-cover opacity-60"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="absolute top-24 left-4 md:left-8 z-20"
            >
              <Link
                href="/blog"
                className="group flex items-center gap-2.5 px-6 py-3 rounded-xl bg-white/[0.03] backdrop-blur-md border border-white/10 text-white font-black text-[10px] uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all duration-300 shadow-2xl"
              >
                <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                Return to Hub
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1 className="text-4xl md:text-7xl font-black mb-10 leading-tight tracking-tight text-white drop-shadow-2xl">
                {post.title}
              </h1>

              <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 bg-white/[0.02] backdrop-blur-2xl border border-white/5 rounded-3xl md:rounded-full shadow-2xl">
                {/* Author Entity */}
                <div className="flex items-center gap-3 px-4 py-2 hover:bg-white/[0.03] rounded-full transition-colors group/author cursor-default">
                  <div className="relative">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-950 border border-white/10 flex items-center justify-center text-sm font-black text-white group-hover/author:border-cyan-500/50 transition-colors">
                      {post.author.charAt(0)}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-cyan-500 rounded-full border-2 border-black shadow-[0_0_10px_rgba(34,211,238,0.5)]" />
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] leading-none mb-1.5">
                      Agent
                    </span>
                    <span className="text-xs font-black text-white uppercase tracking-tight leading-none">
                      {post.author}
                    </span>
                  </div>
                </div>

                <div className="hidden md:block w-px h-6 bg-white/10 mx-1" />

                {/* Classification Categories */}
                <div className="flex items-center gap-2 px-3">
                  {post.categories.map((cat) => (
                    <span
                      key={cat}
                      className={cn(
                        "px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-[0.15em] border transition-all duration-500 hover:shadow-[0_0_15px_rgba(255,255,255,0.05)]",
                        getCategoryColors(cat).text,
                        getCategoryColors(cat).bg.replace("/20", "/10"),
                        getCategoryColors(cat).border.replace("/30", "/20")
                      )}
                    >
                      {cat}
                    </span>
                  ))}
                </div>

                <div className="hidden md:block w-px h-6 bg-white/10 mx-1" />

                {/* Mission Intelligence */}
                <div className="flex items-center gap-8 px-6 py-2">
                  <div className="flex flex-col text-left">
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.2em] leading-none mb-2">
                      Date Logged
                    </span>
                    <span className="text-[11px] font-black text-white uppercase tracking-tight leading-none">
                      {post.date}
                    </span>
                  </div>
                  <div className="flex flex-col text-left relative pl-8 before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-px before:h-8 before:bg-white/5">
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.2em] leading-none mb-2">
                      Duration
                    </span>
                    <div className="flex items-center gap-2 text-[11px] font-black text-cyan-400 uppercase tracking-tight leading-none group cursor-default">
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                      {post.content
                        ? Math.ceil(post.content.split(/\s+/).length / 200)
                        : 5}{" "}
                      MIN READ
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Article Content */}
        <section className="px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto -mt-24 pb-32">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="bg-zinc-900/80 backdrop-blur-3xl border border-white/10 rounded-[40px] p-8 md:p-16 shadow-2xl relative"
          >
            {/* Summary Box */}
            <div className="mb-12 p-8 rounded-3xl bg-cyan-500/5 border border-cyan-500/20">
              <h3 className="text-cyan-400 text-xs font-black uppercase tracking-widest mb-4">
                Tips & Insights Regarding
              </h3>
              <p className="text-gray-300 text-xl font-medium leading-relaxed italic">
                &ldquo;{post.subHeading}&rdquo;
              </p>
            </div>

            {/* Main Content */}
            <div
              className="prose prose-invert prose-lg max-w-none 
                                prose-headings:font-black prose-headings:tracking-tight prose-headings:uppercase prose-headings:text-white
                                prose-p:text-gray-400 prose-p:leading-relaxed prose-p:mb-8
                                prose-strong:text-cyan-400 prose-strong:font-black
                                prose-a:text-cyan-400 prose-a:no-underline hover:prose-a:underline
                                prose-ul:list-disc prose-ul:pl-6 prose-li:text-gray-400 prose-li:mb-2
                                prose-h2:text-3xl prose-h2:mt-16 prose-h2:mb-8 prose-h2:border-l-4 prose-h2:border-cyan-500 prose-h2:pl-6
                                prose-h3:text-2xl prose-h3:mt-12 prose-h3:mb-6
                                prose-hr:border-white/10
                            "
              dangerouslySetInnerHTML={{
                __html: post.content || post.description,
              }}
            />

            {/* Footer Section of Post */}
            <div className="mt-20 pt-10 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                  Transmit Intel:
                </span>
                <div className="flex gap-2">
                  {/* Twitter / X */}
                  <button
                    onClick={() =>
                      window.open(
                        `https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(window.location.href)}`,
                        "_blank"
                      )
                    }
                    className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all group"
                    title="Share on X"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </button>

                  {/* LinkedIn */}
                  <button
                    onClick={() =>
                      window.open(
                        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`,
                        "_blank"
                      )
                    }
                    className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-[#0077b5] hover:border-[#0077b5] hover:text-white transition-all"
                    title="Share on LinkedIn"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                    </svg>
                  </button>

                  {/* Facebook */}
                  <button
                    onClick={() =>
                      window.open(
                        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`,
                        "_blank"
                      )
                    }
                    className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-[#1877f2] hover:border-[#1877f2] hover:text-white transition-all"
                    title="Share on Facebook"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </button>

                  {/* Instagram (Copy Link fallback) */}
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href)
                      toast.success("Link copied for Instagram sharing!", {
                        description: "The URL is now in your clipboard.",
                        icon: <Share2 className="w-4 h-4 text-cyan-400" />,
                      })
                    }}
                    className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center hover:bg-[#e4405f] hover:border-[#e4405f] hover:text-white transition-all"
                    title="Copy Link for Instagram"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162 0 3.403 2.759 6.162 6.162 6.162s6.162-2.759 6.162-6.162c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.791-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.209-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                  </button>

                  {/* Generic Share / Link */}
                  <button
                    onClick={() => {
                      if (navigator.share) {
                        navigator
                          .share({
                            title: post.title,
                            text: post.subHeading,
                            url: window.location.href,
                          })
                          .then(() => toast.success("Shared successfully!"))
                          .catch(() => { })
                      } else {
                        navigator.clipboard.writeText(window.location.href)
                        toast.success("Intel Link Copied!", {
                          description:
                            "Paste and share the transmission link anywhere.",
                        })
                      }
                    }}
                    className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 hover:bg-cyan-500 hover:text-black transition-all"
                    title="Share Link"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
