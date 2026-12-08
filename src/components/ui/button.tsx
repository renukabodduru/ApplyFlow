import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-zinc-900 text-white shadow-sm hover:bg-zinc-800 border border-zinc-900",
        accent:
          "bg-orange-500 text-white shadow-sm hover:bg-orange-600 border border-orange-500",
        secondary:
          "bg-white text-zinc-800 border border-stone-200 shadow-2xs hover:bg-stone-50 hover:border-stone-300",
        ghost:
          "text-zinc-600 hover:bg-stone-100 hover:text-zinc-900",
        danger:
          "bg-rose-600 text-white shadow-sm hover:bg-rose-700 border border-rose-600",
        softDanger:
          "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100",
      },
      size: {
        sm: "h-8 px-3 text-xs rounded-lg",
        md: "h-9.5 px-4 text-sm",
        lg: "h-11 px-5 text-sm rounded-xl",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
