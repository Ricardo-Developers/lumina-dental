import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/*
 * Botones de Lumina: forma de píldora, sin sombras, color plano.
 * Respuesta al toque con escala (transform), nunca cambiando el tamaño.
 * El foco usa el contorno global de globals.css (verde, o dorado sobre verde).
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding font-medium whitespace-nowrap select-none transition-[background-color,color,transform] duration-(--dur-tap) ease-(--ease-out) active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.1em]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),black_18%)]",
        gold: "bg-gold text-gold-ink hover:bg-[color-mix(in_oklab,var(--gold),white_22%)]",
        light: "bg-paper text-ink hover:bg-paper-2",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      // Mínimo 44 px de alto en todo lo que se toca con el dedo.
      size: {
        default: "h-12 gap-2 px-6 text-base",
        sm: "h-11 gap-1.5 px-4 text-[0.9375rem]",
        lg: "h-14 gap-2 px-8 text-[1.0625rem]",
        // Tamaño compacto solo para el panel con ratón; en táctil crece a 44 px.
        xs: "h-8 gap-1 px-3 text-sm pointer-coarse:h-11",
        icon: "size-12",
        "icon-sm": "size-11",
        "icon-xs": "size-8 pointer-coarse:size-11",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
