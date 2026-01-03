import React from "react"

type StarBorderProps<T extends React.ElementType> =
  React.ComponentPropsWithoutRef<T> & {
    as?: T
    innerClassName?: string
    color?: string
    speed?: React.CSSProperties["animationDuration"]
    thickness?: number
  }

const StarBorder = <T extends React.ElementType = "button">({
  as,
  className = "",
  innerClassName = "",
  color = "white",
  speed = "6s",
  thickness = 1,
  children,
  ...rest
}: StarBorderProps<T>) => {
  const Component = (as || "button") as unknown as React.ComponentType<{
    className?: string
    style?: React.CSSProperties
    children?: React.ReactNode
  }>

  return (
    <Component
      className={`relative inline-block overflow-hidden rounded-[20px] ${className}`}
      {...rest}
      style={{
        padding: `${thickness}px`,
        ...(rest.style as React.CSSProperties),
      }}
    >
      <div
        className="absolute w-[300%] h-[100%] bottom-[-20px] right-[-250%] rounded-full animate-star-movement-bottom z-0"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 50%)`,
          animationDuration: speed,
          filter: "blur(8px)",
        }}
      ></div>
      <div
        className="absolute w-[300%] h-[100%] top-[-20px] left-[-250%] rounded-full animate-star-movement-top z-0"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 50%)`,
          animationDuration: speed,
          filter: "blur(8px)",
        }}
      ></div>
      <div
        className={`relative z-1 flex items-center justify-center rounded-[20px] ${innerClassName}`}
      >
        {children}
      </div>
    </Component>
  )
}

export default StarBorder

// tailwind.config.js
// module.exports = {
//   theme: {
//     extend: {
//       animation: {
//         'star-movement-bottom': 'star-movement-bottom linear infinite alternate',
//         'star-movement-top': 'star-movement-top linear infinite alternate',
//       },
//       keyframes: {
//         'star-movement-bottom': {
//           '0%': { transform: 'translate(0%, 0%)', opacity: '1' },
//           '100%': { transform: 'translate(-100%, 0%)', opacity: '0' },
//         },
//         'star-movement-top': {
//           '0%': { transform: 'translate(0%, 0%)', opacity: '1' },
//           '100%': { transform: 'translate(100%, 0%)', opacity: '0' },
//         },
//       },
//     },
//   }
// }
