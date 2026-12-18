import { forwardRef, type ReactNode } from 'react'
import { m, useReducedMotion, type HTMLMotionProps, type Variants } from 'motion/react'
import { cn } from '@/lib/utils'

type IconEffect = 'pop' | 'tilt' | 'spin' | 'nudge' | 'clock' | 'theme'

const CONTROL_VARIANTS: Variants = {
  rest: { y: 0, scale: 1 },
  hover: { y: -2, scale: 1.045 },
  press: { y: 0, scale: 0.93 },
}

const ICON_VARIANTS: Record<IconEffect, Variants> = {
  pop: {
    rest: { y: 0, scale: 1, rotate: 0 },
    hover: { y: -0.5, scale: 1.12, rotate: 0 },
    press: { y: 0, scale: 0.9, rotate: 0 },
  },
  tilt: {
    rest: { y: 0, scale: 1, rotate: 0 },
    hover: { y: 0, scale: 1.1, rotate: -8 },
    press: { y: 0, scale: 0.92, rotate: 0 },
  },
  spin: {
    rest: { scale: 1, rotate: 0 },
    hover: { scale: 1.08, rotate: 24 },
    press: { scale: 0.9, rotate: 8 },
  },
  nudge: {
    rest: { x: 0, scale: 1, rotate: 0 },
    hover: { x: 2, scale: 1.1, rotate: -4 },
    press: { x: 0, scale: 0.9, rotate: 0 },
  },
  clock: {
    rest: { scale: 1, rotate: 0 },
    hover: { scale: 1.12, rotate: -13 },
    press: { scale: 0.92, rotate: 0 },
  },
  theme: {
    rest: { scale: 1, rotate: 0 },
    hover: { scale: 1.14, rotate: 22 },
    press: { scale: 0.9, rotate: 8 },
  },
}

const TRANSITION = {
  type: 'spring',
  stiffness: 460,
  damping: 27,
  mass: 0.62,
} as const

interface MotionIconControlProps {
  icon?: ReactNode
  children?: ReactNode
  className?: string
  effect?: IconEffect
  interaction?: 'lift' | 'pop'
}

export const MotionIconButton = forwardRef<
  HTMLButtonElement,
  MotionIconControlProps & Omit<HTMLMotionProps<'button'>, 'children' | 'ref'>
>(function MotionIconButton(
  { icon, children, className, effect = 'pop', interaction = 'lift', ...props },
  ref,
) {
  const reducedMotion = useReducedMotion()
  return (
    <m.button
      ref={ref}
      type="button"
      initial="rest"
      animate="rest"
      whileHover={
        reducedMotion ? undefined : interaction === 'lift' ? 'hover' : 'hoverIcon'
      }
      whileTap={reducedMotion ? undefined : 'press'}
      variants={{
        ...CONTROL_VARIANTS,
        hoverIcon: { y: 0, scale: 1.035 },
      }}
      transition={TRANSITION}
      className={cn('touch-manipulation', className)}
      {...props}
    >
      {icon ? (
        <m.span
          data-motion-icon={effect}
          className="pointer-events-none inline-flex items-center justify-center"
          variants={{
            ...ICON_VARIANTS[effect],
            hoverIcon: ICON_VARIANTS[effect].hover,
          }}
          transition={TRANSITION}
        >
          {icon}
        </m.span>
      ) : null}
      {children}
    </m.button>
  )
})

export const MotionIconLink = forwardRef<
  HTMLAnchorElement,
  MotionIconControlProps & Omit<HTMLMotionProps<'a'>, 'children' | 'ref'>
>(function MotionIconLink(
  { icon, children, className, effect = 'pop', interaction = 'lift', ...props },
  ref,
) {
  const reducedMotion = useReducedMotion()
  return (
    <m.a
      ref={ref}
      initial="rest"
      animate="rest"
      whileHover={
        reducedMotion ? undefined : interaction === 'lift' ? 'hover' : 'hoverIcon'
      }
      whileTap={reducedMotion ? undefined : 'press'}
      variants={{
        ...CONTROL_VARIANTS,
        hoverIcon: { y: 0, scale: 1.035 },
      }}
      transition={TRANSITION}
      className={cn('touch-manipulation', className)}
      {...props}
    >
      {icon ? (
        <m.span
          data-motion-icon={effect}
          className="pointer-events-none inline-flex items-center justify-center"
          variants={{
            ...ICON_VARIANTS[effect],
            hoverIcon: ICON_VARIANTS[effect].hover,
          }}
          transition={TRANSITION}
        >
          {icon}
        </m.span>
      ) : null}
      {children}
    </m.a>
  )
})
