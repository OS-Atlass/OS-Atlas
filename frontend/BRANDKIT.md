# Brandkit - Open Source Tracker

## Primary Brand Color

**#271E37** - Dark Purple (Main Brand Color)

## Color Palette

### Base Colors

- **Darkest**: `#0F0B18` - Very Dark Purple (Backgrounds, darkest accents)
- **Darker**: `#1A1528` - Dark Purple (Cards, elevated surfaces)
- **Base**: `#271E37` - Main Brand Color (Primary elements, text)
- **Light**: `#3D2F4F` - Medium Purple (Secondary elements)
- **Lighter**: `#533F67` - Light Purple (Hover states, accents)
- **Lightest**: `#6A4F7F` - Very Light Purple (Subtle accents)
- **Accent**: `#8A6FA0` - Purple Accent (Buttons, links, highlights)
- **Highlight**: `#B899D6` - Light Purple Highlight (Gradients, highlights)

### Usage Guidelines

#### Dark Mode (Default for Landing Page)

- **Background**: `#0F0B18` (Darkest)
- **Cards/Surfaces**: `#1A1528` (Darker)
- **Primary Text**: White (`#FFFFFF`)
- **Accent Colors**: `#8A6FA0` and `#B899D6`
- **Borders**: `#271E37` with opacity variations

#### Light Mode

- **Background**: White (`#FFFFFF`)
- **Cards/Surfaces**: White with subtle purple tints
- **Primary Text**: `#271E37` (Base)
- **Accent Colors**: `#8A6FA0` and `#533F67`
- **Borders**: Light purple with opacity

### Component Color Mapping

#### Buttons

- **Primary**: Gradient from `#533F67` to `#8A6FA0`
- **Hover**: Enhanced gradient with `#B899D6` highlights
- **Borders**: `#8A6FA0` with 50% opacity

#### Cards

- **Background**: `#271E37` with 40% opacity + backdrop blur
- **Borders**: `#8A6FA0` with 30% opacity
- **Hover Borders**: `#B899D6` with increased opacity

#### Text

- **Headings**: Gradient from white via `#B899D6` to `#8A6FA0`
- **Body Text**: White with 80-90% opacity
- **Links**: `#B899D6` on hover

#### Backgrounds

- **Main Background**: Gradient from `#0F0B18` via `#1A1528` to `#271E37`
- **Decorative Elements**: Purple shades with varying opacity (15-25%)

### Glassmorphism Effects

- **Background**: `#271E37` with 30-40% opacity
- **Backdrop Blur**: `backdrop-blur-xl` or `backdrop-blur-md`
- **Borders**: `#8A6FA0` with 30-50% opacity

### Shadows

- **Primary Shadows**: Purple-tinted shadows using `rgba(138,111,160,0.4)`
- **Hover Shadows**: Enhanced purple shadows `rgba(138,111,160,0.6)`

## Typography

- **Font Family**: Geist Sans (default)
- **Headings**: Bold, gradient text using brand colors
- **Body**: Medium weight, white/light purple

## Spacing & Layout

- **Border Radius**: `0.625rem` (10px) standard
- **Padding**: Consistent spacing using Tailwind scale
- **Max Width**: `7xl` (1280px) for content containers

## Animation

- **Gradients**: Animated gradients using `animate-gradient`
- **Hover Effects**: Scale, color transitions, shadow enhancements
- **Transitions**: Smooth 300-500ms transitions

## Accessibility

- **Contrast Ratios**: Maintain WCAG AA standards
- **Text Contrast**: White text on dark purple backgrounds
- **Focus States**: Visible focus indicators using brand accent colors
