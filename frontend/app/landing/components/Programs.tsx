"use client"

import FlowingMenu from "@/components/FlowingMenu"

export const Programs = () => {
  const items = [
    {
      link: "https://summerofcode.withgoogle.com/",
      text: "GSoC",
      hoverText: "Google Summer of Code",
      image:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Google_Summer_of_Code_sun_logo_2022.svg/1200px-Google_Summer_of_Code_sun_logo_2022.svg.png",
    },
    {
      link: "https://lfx.linuxfoundation.org/",
      text: "LFX",
      hoverText: "Linux Foundation Mentorship",
      image:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Linux_Foundation_logo_2013.svg/1200px-Linux_Foundation_logo_2013.svg.png",
    },
    {
      link: "https://www.esoc.dev/",
      text: "ESoC",
      hoverText: "European Summer of Code",
      image: "https://www.esoc.dev/logo.png",
    },
    {
      link: "https://summerofbitcoin.org/",
      text: "SoB",
      hoverText: "Summer of Bitcoin",
      image:
        "https://assets.softr-files.com/applications/5abf9a13-d06f-44d6-b50c-187328a34a81/assets/c44fe3ae-957b-45e6-b30f-37986cc291f3.png",
    },
  ]

  return (
    <section className="h-[800px] w-full relative bg-black flex flex-col">
      <div className="pt-20 pb-10 text-center z-10">
        <h2 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tight">
          Supported Programs
        </h2>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto">
          Explore the top open source programs we support and streamline your
          contributions
        </p>
      </div>
      <div className="flex-1 relative">
        <FlowingMenu items={items} bgColor="#000000" />
      </div>
    </section>
  )
}
