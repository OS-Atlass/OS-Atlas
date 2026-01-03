"use client"

import React, { useEffect, useState, useMemo } from "react"
import { Navbar } from "../components/Navbar"
import { Newsletter } from "../components/Newsletter"
import { Footer } from "../components/Footer"
import { motion, AnimatePresence, LayoutGroup } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { Calendar, User, ArrowRight, Tag, Search, Filter, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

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
}

const getCategoryColors = (category: string) => {
    const colors: Record<string, { text: string, bg: string, border: string }> = {
        "Guide": { text: "text-emerald-400", bg: "bg-emerald-500/20", border: "border-emerald-500/30" },
        "Programs": { text: "text-amber-400", bg: "bg-amber-500/20", border: "border-amber-500/30" },
        "Technology": { text: "text-blue-400", bg: "bg-blue-500/20", border: "border-blue-500/30" },
        "Community": { text: "text-rose-400", bg: "bg-rose-500/20", border: "border-rose-500/30" },
    }
    return colors[category] || { text: "text-cyan-400", bg: "bg-cyan-500/20", border: "border-cyan-500/30" }
}

export default function BlogPage() {
    const [posts, setPosts] = useState<BlogPost[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedCategory, setSelectedCategory] = useState("All")
    const [searchQuery, setSearchQuery] = useState("")

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const response = await fetch("/data/blog.json")
                const data = await response.json()
                setPosts(data)
            } catch (error) {
                console.error("Error fetching blog posts:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchPosts()
    }, [])

    const categories = useMemo(() => {
        const allCats = posts.flatMap(p => p.categories)
        const cats = ["All", ...new Set(allCats)]
        return cats
    }, [posts])

    const filteredPosts = useMemo(() => {
        return posts.filter(post => {
            const matchesCategory = selectedCategory === "All" || post.categories.includes(selectedCategory)
            const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                post.description.toLowerCase().includes(searchQuery.toLowerCase())
            return matchesCategory && matchesSearch
        })
    }, [posts, selectedCategory, searchQuery])

    const featuredPost = posts[0]
    const displayHero = !!featuredPost
    const displayPosts = useMemo(() => {
        return filteredPosts.filter(post => post.id !== featuredPost?.id)
    }, [filteredPosts, featuredPost])

    return (
        <div className="relative min-h-screen bg-black text-white selection:bg-cyan-500/30 overflow-x-hidden">
            <Navbar />

            {/* Background Elements */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full opacity-50" />
                <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
            </div>

            <main className="relative z-10 pt-32 pb-32">
                {/* Header Section*/}

                {/* Hero Feature - If applicable */}
                {displayHero && (
                    <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto mb-24">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 1 }}
                            className="group relative h-[60vh] min-h-[500px] w-full rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] bg-zinc-900"
                        >
                            <Image
                                src={featuredPost.img}
                                alt={featuredPost.title}
                                fill
                                className="object-cover transition-transform duration-1000 group-hover:scale-105 opacity-60"
                                priority
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />

                            <div className="absolute inset-0 p-8 md:p-16 flex flex-col justify-end">
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.5, duration: 0.8 }}
                                    className="max-w-3xl"
                                >
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="px-3 py-1 bg-cyan-500/20 border border-cyan-500/30 rounded-full">
                                            <span className="text-cyan-400 text-[10px] font-black uppercase tracking-widest">Recommended</span>
                                        </div>
                                        <span className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">{featuredPost.date}</span>
                                    </div>

                                    <h2 className="text-3xl md:text-6xl font-black mb-6 leading-tight tracking-tight text-white group-hover:text-cyan-400 transition-colors">
                                        {featuredPost.title}
                                    </h2>

                                    <p className="text-gray-300 text-lg md:text-xl mb-8 line-clamp-2 max-w-2xl font-medium">
                                        {featuredPost.subHeading}
                                    </p>

                                    <Link
                                        href={`/landing/blog/${featuredPost.slug}`}
                                        className="inline-flex items-center gap-3 px-8 py-4 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-cyan-400 hover:shadow-[0_0_30px_rgba(34,211,238,0.4)] transition-all duration-500 group/btn"
                                    >
                                        Read Full Article
                                        <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                                    </Link>
                                </motion.div>
                            </div>
                        </motion.div>
                    </section>
                )}

                {/* Filters & Search Row */}
                <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto mb-16 relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    {/* Category Pills */}
                    <div className="flex flex-wrap gap-1 p-1 bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl relative">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={cn(
                                    "px-8 py-3 rounded-xl text-sm font-bold transition-all duration-300 relative z-10",
                                    selectedCategory === cat
                                        ? "text-black"
                                        : "text-gray-500 hover:text-gray-300"
                                )}
                            >
                                {selectedCategory === cat && (
                                    <motion.div
                                        layoutId="activeCategory"
                                        className="absolute inset-0 bg-white shadow-[0_0_20px_rgba(255,255,255,0.3)] rounded-xl"
                                        transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                                    />
                                )}
                                <span className="relative z-20">{cat}</span>
                            </button>
                        ))}
                    </div>

                    {/* Search Bar */}
                    <div className="relative group w-full lg:w-80">
                        <input
                            type="text"
                            placeholder="Filter intelligence..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:border-white/20 focus:ring-4 focus:ring-white/5 transition-all font-bold text-xs uppercase tracking-tight text-white"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-cyan-400 transition-colors pointer-events-none" />
                    </div>
                </div>

                {/* Blog Grid */}
                <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    {loading ? (
                        <div className="flex justify-center py-32">
                            <div className="w-12 h-12 border-2 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
                        </div>
                    ) : (
                        <LayoutGroup>
                            <motion.div
                                layout
                                className="flex flex-col gap-12"
                            >
                                <AnimatePresence mode="popLayout">
                                    {displayPosts.map((post, index) => (
                                        <motion.div
                                            key={post.id}
                                            layout
                                            initial={{ opacity: 0, y: 30 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.98 }}
                                            transition={{ duration: 0.6, delay: index * 0.1 }}
                                            className="group relative flex flex-col md:flex-row gap-8 lg:gap-12"
                                        >
                                            {/* Image Section */}
                                            <div className="relative w-full md:w-2/5 aspect-[16/10] md:aspect-auto md:h-[350px] rounded-3xl overflow-hidden border border-white/5 bg-zinc-900/50">
                                                <Image
                                                    src={post.img}
                                                    alt={post.title}
                                                    fill
                                                    className="object-cover opacity-70 group-hover:opacity-100 group-hover:scale-105 transition-all duration-1000"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />

                                                {/* Category Overlay for Mobile */}
                                                <div className="absolute top-4 left-4 md:hidden">
                                                    <span className={cn(
                                                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border backdrop-blur-md",
                                                        getCategoryColors(post.categories[0]).text,
                                                        getCategoryColors(post.categories[0]).bg,
                                                        getCategoryColors(post.categories[0]).border
                                                    )}>
                                                        {post.categories[0]}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Content Section */}
                                            <div className="flex-1 flex flex-col justify-center py-4">
                                                <div className="flex items-center gap-4 mb-6 hidden md:flex">
                                                    <span className={cn(
                                                        "px-3 py-1 rounded-lg text-[10px] font-bold border",
                                                        getCategoryColors(post.categories[0]).text,
                                                        getCategoryColors(post.categories[0]).bg.replace('/20', '/10'),
                                                        getCategoryColors(post.categories[0]).border.replace('/30', '/20')
                                                    )}>
                                                        {post.categories[0]}
                                                    </span>
                                                    <div className="h-px w-8 bg-white/10" />
                                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{post.date}</span>
                                                </div>

                                                <h3 className="text-2xl md:text-4xl font-black tracking-tight mb-6 text-white group-hover:text-cyan-400 transition-colors leading-[1.1]">
                                                    {post.title}
                                                </h3>

                                                <p className="text-gray-400 text-lg mb-10 line-clamp-2 leading-relaxed font-medium max-w-2xl">
                                                    {post.description}
                                                </p>

                                                <div className="flex items-center justify-between mt-auto pt-8 border-t border-white/5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-xs font-black text-cyan-400">
                                                            {post.author.charAt(0)}
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="text-[11px] font-black text-white uppercase tracking-wider">{post.author}</span>
                                                        </div>
                                                    </div>

                                                    <Link
                                                        href={`/landing/blog/${post.slug}`}
                                                        className="flex items-center gap-3 px-6 py-3 rounded-xl bg-white/[0.03] border border-white/10 text-white hover:bg-white hover:text-black hover:scale-105 transition-all duration-300"
                                                    >
                                                        <span className="text-[10px] font-black uppercase tracking-widest">Explore Intel</span>
                                                        <ArrowRight className="w-4 h-4" />
                                                    </Link>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </motion.div>
                        </LayoutGroup>
                    )}

                    {!loading && filteredPosts.length === 0 && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="py-32 text-center"
                        >
                            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/5 mb-6 border border-white/10">
                                <Search className="w-8 h-8 text-gray-700" />
                            </div>
                            <h3 className="text-2xl font-black mb-2 text-white uppercase tracking-tight">No records found</h3>
                            <p className="text-gray-500 font-medium">Adjust your filtration parameters to locate specific intelligence.</p>
                            <button
                                onClick={() => { setSelectedCategory("All"); setSearchQuery(""); }}
                                className="mt-8 px-6 py-2 border border-cyan-500/50 rounded-xl text-cyan-400 text-xs font-black uppercase tracking-widest hover:bg-cyan-500 hover:text-black transition-all"
                            >
                                Reset Terminal
                            </button>
                        </motion.div>
                    )}
                </section>
            </main>
            <Footer />
        </div>
    )
}
