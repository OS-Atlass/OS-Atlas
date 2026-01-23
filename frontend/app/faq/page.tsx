import Link from "next/link"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"

export default function FAQPage() {
    const faqs = [
        {
            question: "What is OS Atlas?",
            answer:
                "OS Atlas (Open Source Atlas) is a comprehensive platform designed to help developers explore and track open-source mentorship programs. We provide detailed information about organizations, deadlines, and resources for programs like Google Summer of Code (GSoC), LFX, Summer of Bitcoin, and more.",
        },
        {
            question: "Is OS Atlas free to use?",
            answer:
                "Yes, we offer free features for everyone to get started. We also have Pro and Premium plans available for users who need more advanced capabilities and tools.",
        },
        {
            question: "How do I track a program?",
            answer:
                "You can browse through our \"Programs\" section or search for specific organizations. Once you find a program you are interested in, you can view its details, timeline, and application requirements directly on our platform.",
        },
        {
            question: "Do you provide mentorship?",
            answer:
                "We actually don't provide mentorship directly, but we connect you to mentors. They come to OS Atlas as mentors, and you can find them on the Mentors page in the dashboard. It is a premium feature.",
        },
        {
            question: "How can I contribute to OS Atlas?",
            answer:
                "OS Atlas is currently not an open-source project. However, you can still contribute by providing feedback, reporting bugs, or suggesting features to help us improve.",
        },
        {
            question: "Where can I report a bug or suggest a feature?",
            answer: (
                <>
                    You can reach out to us via our "Contact Us" page or report it
                    directly through the{" "}
                    <Link
                        href="/dashboard/settings/report_bug"
                        className="text-primary hover:underline font-medium"
                    >
                        Report Bug
                    </Link>{" "}
                    page in your dashboard settings. We value community feedback and strive
                    to improve the platform based on your suggestions.
                </>
            ),
        },
    ]

    return (
        <div className="container mx-auto px-4 pt-16 pb-16 max-w-3xl">
            <div className="text-center mb-12">
                <h1 className="text-4xl font-bold tracking-tight mb-4 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                    Frequently Asked Questions
                </h1>
                <p className="text-muted-foreground text-lg">
                    Everything you need to know about OS Atlas.
                </p>
            </div>

            <Accordion type="single" collapsible className="w-full space-y-4">
                {faqs.map((faq, index) => (
                    <AccordionItem
                        key={index}
                        value={`item-${index}`}
                        className="border px-4 rounded-lg bg-card/50 backdrop-blur-sm shadow-sm hover:bg-card/80 transition-all duration-200"
                    >
                        <AccordionTrigger className="text-left text-lg font-medium py-4 hover:no-underline hover:text-primary transition-colors">
                            {faq.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground leading-relaxed pb-4 text-base">
                            {faq.answer}
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </div>
    )
}
