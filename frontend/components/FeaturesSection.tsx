"use client"

import SpotlightCard from "@/components/SpotlightCard"
import { Search, Users, Building2, Map, BarChart3, Globe, Layout, GitCompare, Heart } from "lucide-react"

export default function FeaturesSection() {
    const features = [
        {
            title: "Smart Project Discovery",
            description: "AI-driven project matching based on your skills and interests.",
            icon: Search
        },
        {
            title: "Mentorship Connect",
            description: "Connect with industry experts for 1:1 guidance and career growth.",
            icon: Users
        },
        {
            title: "Organization Hub",
            description: "Powerful tools to manage and scale open source communities.",
            icon: Building2
        },
        {
            title: "Interactive Roadmaps",
            description: "Visual learning paths to master open source development.",
            icon: Map
        },
        {
            title: "Contribution Analytics",
            description: "Deep insights into your coding impact and professional growth.",
            icon: BarChart3
        },
        {
            title: "Global Community",
            description: "Collaborate with a worldwide network of passionate developers.",
            icon: Globe
        },
        {
            title: "Project Showcase",
            description: "Highlight your best open source contributions and projects.",
            icon: Layout
        },
        {
            title: "Program Comparison",
            description: "Compare different open source programs to find your perfect fit.",
            icon: GitCompare
        },
        {
            title: "Opportunity Wishlist",
            description: "Save and organize programs you want to apply for.",
            icon: Heart
        }
    ]

    return (
        <div className="relative z-20 w-full min-h-screen flex flex-col items-center justify-start max-w-7xl mx-auto px-4 pt-40 pb-14 snap-start shrink-0">
            <h2 className="text-3xl md:text-5xl font-light text-center text-white mb-16 tracking-widest">
                FEATURES
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {features.map((feature, index) => (
                    <SpotlightCard key={index} className="bg-white/5 border-white/10 h-full" spotlightColor="rgba(255, 255, 255, 0.2)">
                        <div className="flex flex-col items-start h-full">
                            <div className="mb-4 p-3 rounded-lg bg-white/5 border border-white/10">
                                <feature.icon className="w-6 h-6 text-white" />
                            </div>
                            <h3 className="text-xl font-light text-white mb-3 tracking-wider">{feature.title}</h3>
                            <p className="text-gray-400 text-sm leading-relaxed tracking-wide">
                                {feature.description}
                            </p>
                        </div>
                    </SpotlightCard>
                ))}
            </div>
        </div>
    )
}
