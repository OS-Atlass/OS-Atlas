"use client"

import React from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import CardSwap, { Card } from "../../../components/CardSwap"
import {
  BarChart3,
  PieChart,
  Heart,
  Users,
  ArrowRight,
  Check,
  Calendar,
  MessageSquare,
  Clock,
  Video,
  FileText,
  CheckCircle2,
} from "lucide-react"

export const Features = () => {
  const [activeFilter, setActiveFilter] = React.useState("GSoC")
  const [isComparing, setIsComparing] = React.useState(false)

  return (
    <section
      className="w-full py-24 bg-black text-white relative overflow-hidden"
      id="features"
    >
      {/* Background gradients and grid */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[500px] h-[500px] bg-blue-500/10 blur-[120px] rounded-full opacity-20" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/10 blur-[120px] rounded-full opacity-20" />
      </div>

      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex flex-col items-center text-center mb-20 relative z-10">
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            <span className="bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60">
              Everything You Need
            </span>
          </h2>
          <p className="text-lg text-neutral-400 max-w-2xl">
            Powerful tools designed to help you navigate the open source
            ecosystem, track contributions, and accelerate your growth.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
          {/* Left Side: Content */}
          <div className="flex flex-col gap-8 z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 mb-4">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-xs font-medium text-blue-400 tracking-wide uppercase">
                  Feature 01
                </span>
              </div>
              <h3 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
                <span className="text-white">Your Personal </span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                  Command Center
                </span>
              </h3>
              <p className="text-lg text-neutral-400 leading-relaxed max-w-xl">
                Taking control of your open source journey has never been
                easier. Everything you need to track, manage, and grow is right
                at your fingertips.
              </p>
            </div>

            <div className="flex flex-col gap-6">
              {[
                {
                  icon: BarChart3,
                  title: "Deep Analytics",
                  desc: "Visualize your contribution impact across all your repositories.",
                  color: "text-blue-400",
                  bg: "bg-blue-500/10",
                },
                {
                  icon: Heart,
                  title: "Smart Wishlist",
                  desc: "Curate and organize the projects you care about most.",
                  color: "text-red-400",
                  bg: "bg-red-500/10",
                },
                {
                  icon: Users,
                  title: "Mentor Connectivity",
                  desc: "Direct lines to industry veterans for guidance and code reviews.",
                  color: "text-purple-400",
                  bg: "bg-purple-500/10",
                },
              ].map((feature, idx) => (
                <div key={idx} className="flex items-start gap-4 group">
                  <div
                    className={`mt-1 w-10 h-10 rounded-lg ${feature.bg} flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform`}
                  >
                    <feature.icon className={`w-5 h-5 ${feature.color}`} />
                  </div>
                  <div>
                    <h4 className="text-base font-semibold text-white mb-1 group-hover:text-blue-300 transition-colors">
                      {feature.title}
                    </h4>
                    <p className="text-sm text-neutral-400 leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button className="relative inline-flex h-12 overflow-hidden rounded-full p-[1px] focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:ring-offset-slate-50 cursor-pointer">
                <span className="absolute inset-[-1000%] animate-[spin_2s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#E2CBFF_0%,#393BB2_50%,#E2CBFF_100%)]" />
                <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full bg-slate-950 px-8 py-1 text-sm font-medium text-white backdrop-blur-3xl">
                  Explore Dashboard <ArrowRight className="ml-2 w-4 h-4" />
                </span>
              </button>
            </div>
          </div>

          {/* Right Side: CardSwap */}
          <div className="relative h-[600px] w-full flex items-center justify-center perspective-[1000px] -mt-44">
            <CardSwap cardDistance={40} verticalDistance={60} skewAmount={0}>
              {/* Card 1: Analytics */}
              <Card className="w-80 h-[420px] bg-neutral-900/90 backdrop-blur-md rounded-2xl border border-white/10 p-6 shadow-2xl flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-400">
                    Total Contributions
                  </span>
                  <BarChart3 className="w-5 h-5 text-blue-500" />
                </div>
                <div className="text-3xl font-bold text-white">1,248</div>
                <div className="h-32 w-full bg-gradient-to-t from-blue-500/20 to-transparent rounded-lg relative overflow-hidden">
                  <div className="absolute bottom-0 left-0 w-full flex items-end justify-between px-2 pb-2 gap-1">
                    {[40, 70, 50, 90, 60].map((h, i) => (
                      <div
                        key={i}
                        className="w-full bg-blue-500 rounded-t-sm"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
              </Card>

              {/* Card 2: Statistics */}
              <Card className="w-80 h-[420px] bg-neutral-900/90 backdrop-blur-md rounded-2xl border border-white/10 p-6 shadow-2xl flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-400">
                    Activity Split
                  </span>
                  <PieChart className="w-5 h-5 text-green-500" />
                </div>
                <div className="flex-1 flex items-center justify-center relative">
                  {/* Simple CSS Circle/Pie representation */}
                  <div className="w-32 h-32 rounded-full border-[6px] border-neutral-800 border-t-green-500 border-r-green-500 rotate-45" />
                  <div className="absolute inset-0 flex items-center justify-center flex-col">
                    <span className="text-2xl font-bold">85%</span>
                    <span className="text-xs text-neutral-500">Code</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-neutral-400">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-500 rounded-full" /> Code
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 bg-neutral-700 rounded-full" />{" "}
                    Issues
                  </div>
                </div>
              </Card>

              {/* Card 3: Wishlist */}
              <Card className="w-80 h-[420px] bg-neutral-900/90 backdrop-blur-md rounded-2xl border border-white/10 p-6 shadow-2xl flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-400">
                    Saved Projects
                  </span>
                  <Heart className="w-5 h-5 text-red-500 fill-red-500/20" />
                </div>
                <div className="flex flex-col gap-3 mt-2">
                  {["React", "TensorFlow", "Kubernetes"].map((proj, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2 rounded bg-white/5"
                    >
                      <span className="font-medium text-sm">{proj}</span>
                      <div className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
                    </div>
                  ))}
                </div>
                <button className="mt-auto w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium transition-colors cursor-pointer">
                  View All
                </button>
              </Card>

              {/* Card 4: Mentor */}
              <Card className="w-80 h-[420px] bg-neutral-900/90 backdrop-blur-md rounded-2xl border border-white/10 p-6 shadow-2xl flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-400">Your Mentor</span>
                  <Users className="w-5 h-5 text-purple-500" />
                </div>
                <div className="flex flex-col items-center gap-3 mt-4">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-2xl font-bold">
                    JD
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-lg">Jane Doe</div>
                    <div className="text-xs text-neutral-400">
                      Senior Engineer @ Google
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <span className="px-2 py-1 rounded-full bg-blue-500/20 text-blue-300 text-[10px]">
                      React
                    </span>
                    <span className="px-2 py-1 rounded-full bg-purple-500/20 text-purple-300 text-[10px]">
                      System Design
                    </span>
                  </div>
                </div>
              </Card>
            </CardSwap>
          </div>
        </div>

        {/* Feature 02: Mentor Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10 mt-32">
          {/* Left Side: Video Placeholder */}
          <div className="relative order-2 lg:order-1 h-[400px] w-full bg-neutral-900/50 rounded-2xl border border-white/10 overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-blue-500/10 opacity-50" />

            {/* Grid Pattern in Video Placeholder */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:20px_20px]" />

            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-neutral-500 text-lg font-medium">
                here will be video
              </span>
            </div>
          </div>

          {/* Right Side: Content */}
          <div className="flex flex-col gap-8 z-10 order-1 lg:order-2">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 mb-4">
                <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
                <span className="text-xs font-medium text-purple-400 tracking-wide uppercase">
                  Feature 02
                </span>
              </div>
              <h3 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
                <span className="text-white">Empower the </span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
                  Next Generation
                </span>
              </h3>
              <p className="text-lg text-neutral-400 leading-relaxed max-w-xl">
                Become a beacon in the open source community. Share your
                expertise, review code, and guide aspiring developers through
                their journey.
              </p>
              <p className="text-lg text-neutral-400 leading-relaxed max-w-xl mt-4">
                Connect with developers who share your passion. Set your weekly
                availability to match your schedule, list your areas of
                expertise, and start making a difference. From code reviews to
                career advice, your guidance shapes the future of open source.
              </p>
            </div>

            <div className="pt-2">
              <button className="relative inline-flex h-12 overflow-hidden rounded-full p-[1px] focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:ring-offset-slate-50 cursor-pointer">
                <span className="absolute inset-[-1000%] animate-[spin_2s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#E2CBFF_0%,#393BB2_50%,#E2CBFF_100%)]" />
                <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full bg-slate-950 px-8 py-1 text-sm font-medium text-white backdrop-blur-3xl">
                  Become a Mentor <ArrowRight className="ml-2 w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Feature 03: Organization Browser */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10 mt-32">
          {/* Left Side: Content */}
          <div className="flex flex-col gap-8 z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 mb-4">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs font-medium text-green-400 tracking-wide uppercase">
                  Feature 03
                </span>
              </div>
              <h3 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
                <span className="text-white">Discover Every </span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-400">
                  Opportunity
                </span>
              </h3>
              <p className="text-lg text-neutral-400 leading-relaxed max-w-xl">
                Stop tab-switching. Access a centralized database of
                organizations from GSoC, LFX, and more.
              </p>
              <p className="text-lg text-neutral-400 leading-relaxed max-w-xl mt-4">
                Filter by tech stack, category, and compare programs
                side-by-side to find your perfect match.
              </p>
            </div>

            <div className="pt-2">
              <button className="relative inline-flex h-12 overflow-hidden rounded-full p-[1px] focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:ring-offset-slate-50 cursor-pointer">
                <span className="absolute inset-[-1000%] animate-[spin_2s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#E2CBFF_0%,#393BB2_50%,#E2CBFF_100%)]" />
                <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full bg-slate-950 px-8 py-1 text-sm font-medium text-white backdrop-blur-3xl">
                  Browse Organizations <ArrowRight className="ml-2 w-4 h-4" />
                </span>
              </button>
            </div>
          </div>

          {/* Right Side: Ecosystem Explorer */}
          <div className="relative h-[550px] w-full flex items-center justify-center perspective-[1000px]">
            {/* Ambient Background Glow */}
            <div className="absolute inset-0 bg-gradient-to-tr from-green-500/5 via-transparent to-blue-500/5 rounded-full blur-3xl" />

            {/* Explorer Container */}
            <div className="relative w-full h-full max-w-md mx-auto">
              {/* Filter Tabs (Redesigned Segmented Control) */}
              <div className="absolute top-0 left-0 right-0 flex justify-center z-20">
                <div className="p-1.5 rounded-full bg-neutral-900/80 backdrop-blur-xl border border-white/10 flex relative shadow-2xl overflow-hidden">
                  {["GSoC", "SoB", "LFX", "ESoC"].map((filter) => {
                    const isActive = activeFilter === filter
                    return (
                      <button
                        key={filter}
                        onClick={() => {
                          setActiveFilter(filter)
                          setIsComparing(false)
                        }}
                        className={`relative z-10 px-6 py-2 rounded-full text-xs font-bold tracking-wide transition-colors duration-300 ${
                          isActive
                            ? "text-white"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeTab"
                            className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full shadow-[0_0_20px_rgba(37,99,235,0.5)]"
                            transition={{
                              type: "spring",
                              bounce: 0.2,
                              duration: 0.6,
                            }}
                          />
                        )}
                        <span className="relative z-10">{filter}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Main Visualization Area */}
              <div className="absolute inset-0 top-16 bottom-16 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {!isComparing ? (
                    <motion.div
                      key="cloud"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
                      transition={{ duration: 0.5 }}
                      className="relative w-full h-full"
                    >
                      {/* Center Hub */}
                      {/* Center Hub */}
                      <div
                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/10 flex items-center justify-center shadow-[0_0_50px_rgba(0,0,0,0.5)] z-10 group cursor-pointer transition-colors duration-500 bg-neutral-900`}
                      >
                        {/* Logo Display */}
                        <div className="relative z-10 w-16 h-16 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                          <Image
                            src={
                              activeFilter === "GSoC"
                                ? "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png"
                                : activeFilter === "LFX"
                                  ? "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png"
                                  : activeFilter === "SoB"
                                    ? "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png"
                                    : "https://www.esoc.dev/logo.png"
                            }
                            alt={activeFilter}
                            fill
                            className={`object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.2)] ${
                              activeFilter === "LFX"
                                ? "brightness-0 invert"
                                : ""
                            }`}
                            unoptimized
                          />
                        </div>

                        {/* Ripple Effect (Dynamic Color) */}
                        <div
                          className={`absolute inset-0 rounded-full border animate-[ping_3s_linear_infinite] opacity-20 ${
                            activeFilter === "GSoC"
                              ? "border-orange-500 bg-orange-500/5 shadow-[0_0_30px_rgba(249,115,22,0.3)]"
                              : activeFilter === "LFX"
                                ? "border-blue-500 bg-blue-500/5 shadow-[0_0_30px_rgba(59,130,246,0.3)]"
                                : activeFilter === "SoB"
                                  ? "border-orange-600 bg-orange-600/5 shadow-[0_0_30px_rgba(234,88,12,0.3)]"
                                  : "border-blue-400 bg-blue-400/5 shadow-[0_0_30px_rgba(96,165,250,0.3)]"
                          }`}
                        />
                        <div
                          className={`absolute inset-0 rounded-full border animate-[ping_3s_linear_infinite_1.5s] opacity-10 ${
                            activeFilter === "GSoC"
                              ? "border-yellow-500"
                              : activeFilter === "LFX"
                                ? "border-cyan-500"
                                : activeFilter === "SoB"
                                  ? "border-red-500"
                                  : "border-indigo-500"
                          }`}
                        />
                      </div>

                      {/* Orbiting Icons */}
                      {/* Orbiting Icons */}
                      {(() => {
                        const PROGRAM_ORGS = {
                          GSoC: [
                            {
                              name: "TensorFlow",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/2/2d/Tensorflow_logo.svg",
                            },
                            {
                              name: "React",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg",
                            },
                            {
                              name: "Python",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/c/c3/Python-logo-notext.svg",
                            },
                            {
                              name: "Chromium",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/2/28/Chromium_Logo.svg",
                            },
                            {
                              name: "Blender",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/0/0c/Blender_logo_no_text.svg",
                            },
                            {
                              name: "Electron",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/9/91/Electron_Software_Framework_Logo.svg",
                            },
                          ],
                          LFX: [
                            {
                              name: "Linux",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/3/35/Tux.svg",
                            },
                            {
                              name: "Kubernetes",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/3/39/Kubernetes_logo_without_workmark.svg",
                            },
                            {
                              name: "Hyperledger",
                              logo: "https://products.containerize.com/blockchain-platforms/hyperledger-fabric/menu_image.png",
                            },
                            {
                              name: "CNCF",
                              logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSTAH72vcg--P_4d7merteZ_c80JyGbn0XlFg&s",
                            },
                            {
                              name: "Prometheus",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/3/38/Prometheus_software_logo.svg",
                            },
                            {
                              name: "GraphQL",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/1/17/GraphQL_Logo.svg",
                            },
                          ],
                          SoB: [
                            {
                              name: "BDK",
                              logo: "https://v5.airtableusercontent.com/v3/u/49/49/1767715200000/RJJQ0VRAqIgaoRXGWhHS1Q/7ohv-9dHMpBAkTPAzcowqH0zYkIjMg1GY7q2MRuWPzseuD4h7uiEPzhOP2FAcTy4maonjpcTtgLXf8icnml-1RZNJFBYqKdmsaYbFYguS5sxS70APudqOsKNa120su_J6qEBpGe7xjpbm8DVFG8V_w/6_0805cG_BwJZ4iwUgztzkNK7d9AgaCz0TdqgTL3whQ",
                            },
                            {
                              name: "Bitcoin Core",
                              logo: "https://upload.wikimedia.org/wikipedia/commons/4/46/Bitcoin.svg",
                            },
                            {
                              name: "Ark",
                              logo: "https://v5.airtableusercontent.com/v3/u/49/49/1767715200000/Bvv4QgA6Z4qrP6CBtxso2g/J0yabdTIlSlcXuiJ61zJulVKFwtE-Efeou7Bcxk8-2SX3cul1xBnIxL-cMwakVS2acqvkH1SYG1AR2OknLqhPkVHmk05jeHVeiOMdYbxwRrA73Ea9ZCC4gFfyuA0gbqyI1vvTTclkNuWdcWbRXz_kg/HTQc_QSoqQDw3O-R4H3kyh23tWj5fDn5zCLKJsLExwo",
                            }, // Placeholder for Ark Protocol, using generic or falling back
                            {
                              name: "Angor",
                              logo: "https://v5.airtableusercontent.com/v3/u/49/49/1767715200000/BYQCASkBMG1einNPUUhjAw/JaUkkN5E_vq4Ef3tJasgLgkLyROA_63_gfYYPQVdrRRCLhmLoBkO6qm1nCk6YR8pb0YtTGYPqkNS28dDFJJ7aRbc0t6Za48jtSf9fAXQjcoeVe31U-7Qh34YEqMpUQUE9wc9MknqNaD8ouslnUB1zw/ZkFh-hgTRtcpTt5hdaRP78boTiHcaMRkw1lalPNDBJk",
                            },
                            {
                              name: "Alby",
                              logo: "https://v5.airtableusercontent.com/v3/u/49/49/1767715200000/gLdmbMfXd2RkRAbL36-Bhw/PJqIK-xs0qWG17J77decedZHG9lCG5WINSeZQwIYK_6Mk277HiTRTGPczwUSg1F6N5ry5RsMJzJTP7hjp1fIVqLT39AqQl9LMJUev_DSU0C50DMWytkV9Mp4S7ilDRcj6-YI4sqVpVr21kYVnDGeKZ6HrO20K-h7hsEq-hiWFdNltvC3X8TadPJ_Fx0h91zR/AC9729KHDsb_bP_CW1nYO0zZO326fYL6QjSa1N0MFtE",
                            },
                            {
                              name: "Breez",
                              logo: "https://v5.airtableusercontent.com/v3/u/49/49/1767715200000/nTXNMgGqvfWMJx_4ld_TIw/HmluGIfqJup4JoXNs_OV1ldrNbyiHNEepzLQvYdar2hKcHCwpPJ-bMr__sNRBekyJsBqsNOM-MJ43jB73BJ7vvn7QGQ9sblQ6utgtEKC9xpRtnRWNUB9CD7StPBIynnfQK-zJTkIIcy3IhLf4rTVgg/zUZOgAaLpqJAiI1HrGvIQE5uHqZgDPcF3v6f1CApRf4",
                            },
                          ],
                          ESoC: [
                            {
                              name: "Hyperactive",
                              logo: "https://www.esoc.dev/projects/icons/hyperactive-logo-square.png",
                            },
                            {
                              name: "OpenML",
                              logo: "https://www.esoc.dev/projects/icons/openml-logo-square.png",
                            },
                            {
                              name: "Pixi",
                              logo: "https://www.esoc.dev/projects/icons/pixi-logo-square.webp",
                            },
                            {
                              name: "pgmpy",
                              logo: "https://www.esoc.dev/projects/icons/pgmpy-logo-square.png",
                            },
                            {
                              name: "Pykalman",
                              logo: "https://www.esoc.dev/projects/icons/pykalman-logo-square.png",
                            },
                            {
                              name: "Rattler",
                              logo: "https://www.esoc.dev/projects/icons/rattler-logo-square.jpg",
                            },
                          ],
                        }

                        const currentOrgs =
                          PROGRAM_ORGS[
                            activeFilter as keyof typeof PROGRAM_ORGS
                          ] || PROGRAM_ORGS["GSoC"]
                        const radius = 130

                        return currentOrgs.map((item, i) => {
                          const angle = (i / currentOrgs.length) * 2 * Math.PI
                          const x = Math.cos(angle) * radius
                          const y = Math.sin(angle) * radius

                          return (
                            <motion.div
                              key={item.name}
                              initial={{ opacity: 0, scale: 0 }}
                              animate={{
                                opacity: 1,
                                scale: 1,
                                x: x,
                                y: y,
                              }}
                              transition={{
                                type: "spring",
                                damping: 12,
                                stiffness: 100,
                                delay: i * 0.1,
                              }}
                              className="absolute top-1/2 left-1/2 -ml-6 -mt-6 w-12 h-12"
                            >
                              {/* Floating Animation Wrapper */}
                              <motion.div
                                animate={{ y: [0, -10, 0] }}
                                transition={{
                                  duration: 3,
                                  repeat: Infinity,
                                  ease: "easeInOut",
                                  delay: i * 0.2,
                                }}
                                className="w-full h-full flex items-center justify-center p-1 cursor-pointer hover:scale-125 transition-transform drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
                              >
                                <div className="relative w-full h-full">
                                  <Image
                                    src={item.logo}
                                    alt={item.name}
                                    fill
                                    className="object-contain"
                                    unoptimized
                                  />
                                </div>
                              </motion.div>
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-black/50 backdrop-blur-sm border border-white/10 text-[10px] text-white"
                              >
                                {item.name}
                              </motion.div>
                            </motion.div>
                          )
                        })
                      })()}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="compare"
                      initial={{ opacity: 0, scale: 1.1, filter: "blur(10px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0 }}
                      className="flex gap-4 items-center justify-center h-full w-full"
                    >
                      {/* Card left */}
                      <div className="w-44 bg-neutral-900/90 border border-white/10 rounded-2xl p-4 flex flex-col gap-3 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/20 blur-2xl -mr-8 -mt-8" />
                        <div className="w-10 h-10 rounded-lg bg-blue-500 flex items-center justify-center text-black font-bold">
                          Re
                        </div>
                        <div>
                          <div className="font-bold text-white">React</div>
                          <div className="text-[10px] text-neutral-400">
                            Web Framework
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-neutral-500">
                            <span>Stars</span>
                            <span>200k</span>
                          </div>
                          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full w-[95%] bg-green-500" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-neutral-500">
                            <span>Issues</span>
                            <span>500+</span>
                          </div>
                          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full w-[40%] bg-blue-500" />
                          </div>
                        </div>
                      </div>

                      {/* VS Badge */}
                      <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-white z-10 shrink-0">
                        VS
                      </div>

                      {/* Card right */}
                      <div className="w-44 bg-neutral-900/90 border border-white/10 rounded-2xl p-4 flex flex-col gap-3 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/20 blur-2xl -mr-8 -mt-8" />
                        <div className="w-10 h-10 rounded-lg bg-emerald-500 flex items-center justify-center text-black font-bold">
                          Vu
                        </div>
                        <div>
                          <div className="font-bold text-white">Vue.js</div>
                          <div className="text-[10px] text-neutral-400">
                            Web Framework
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-neutral-500">
                            <span>Stars</span>
                            <span>180k</span>
                          </div>
                          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full w-[85%] bg-green-500" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-neutral-500">
                            <span>Issues</span>
                            <span>300+</span>
                          </div>
                          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full w-[30%] bg-blue-500" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 04: Mentorship & Reviews */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10 mt-32">
          {/* Left Side: Visual */}
          <div className="relative order-2 lg:order-1 h-[500px] w-full bg-neutral-900/50 rounded-2xl border border-white/10 overflow-hidden shadow-2xl flex flex-col items-center justify-center p-8 group">
            <div className="absolute inset-0 bg-gradient-to-bl from-purple-500/5 via-transparent to-pink-500/5" />

            {/* Calendar Card */}
            <div className="relative w-72 bg-neutral-900 border border-white/10 rounded-2xl p-6 shadow-2xl z-10 group-hover:-translate-y-2 transition-transform duration-500">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                  Upcoming Session
                </span>
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
                  <Video className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-lg font-bold">
                  JD
                </div>
                <div>
                  <div className="font-bold text-white">Jane Doe</div>
                  <div className="text-xs text-neutral-400">
                    Senior Engineer @ Google
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-3 text-sm text-neutral-300">
                  <Calendar className="w-4 h-4 text-purple-400" />
                  <span>Tomorrow, 10:00 AM</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-neutral-300">
                  <Clock className="w-4 h-4 text-pink-400" />
                  <span>45 Minutes</span>
                </div>
              </div>
              <div className="mt-6">
                <button className="w-full py-2 rounded-lg bg-white text-black text-sm font-semibold hover:bg-neutral-200 transition-colors">
                  Join Call
                </button>
              </div>
            </div>

            {/* Floating Review Cards */}
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-12 right-12 bg-neutral-800/90 backdrop-blur-md border border-white/10 p-3 rounded-xl flex items-center gap-3 shadow-xl z-0"
            >
              <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                <FileText className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <div className="text-sm font-medium text-white">Resume.pdf</div>
                <div className="text-[10px] text-green-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Reviewed
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1,
              }}
              className="absolute bottom-20 left-12 bg-neutral-800/90 backdrop-blur-md border border-white/10 p-3 rounded-xl flex items-center gap-3 shadow-xl z-20"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <FileText className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <div className="text-sm font-medium text-white">
                  GSoC Proposal
                </div>
                <div className="text-[10px] text-yellow-400 flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" /> Comments Added
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Side: Content */}
          <div className="flex flex-col gap-8 z-10 order-1 lg:order-2">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 mb-4">
                <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
                <span className="text-xs font-medium text-pink-400 tracking-wide uppercase">
                  Feature 04
                </span>
              </div>
              <h3 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
                <span className="text-white">Expert Guidance </span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-rose-400">
                  1:1 Sessions
                </span>
              </h3>
              <p className="text-lg text-neutral-400 leading-relaxed max-w-xl">
                Connect personally with mentors. Schedule video calls for
                in-depth guidance, mock interviews, or career advice.
              </p>
              <p className="text-lg text-neutral-400 leading-relaxed max-w-xl mt-4">
                Get your critical documents reviewed. Receive detailed feedback
                on your Resume, Cover Letter, and Project Proposals to stand
                out.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {[
                "Personalized 1:1 Video Sessions",
                "Resume & Cover Letter Reviews",
                "Project Proposal Feedback",
                "Mock Interviews",
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-pink-500/20 flex items-center justify-center">
                    <Check className="w-3 h-3 text-pink-400" />
                  </div>
                  <span className="text-neutral-300">{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button className="relative inline-flex h-12 overflow-hidden rounded-full p-[1px] focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:ring-offset-slate-50 cursor-pointer">
                <span className="absolute inset-[-1000%] animate-[spin_2s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#E2CBFF_0%,#393BB2_50%,#E2CBFF_100%)]" />
                <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full bg-slate-950 px-8 py-1 text-sm font-medium text-white backdrop-blur-3xl">
                  Find a Mentor <ArrowRight className="ml-2 w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Features
