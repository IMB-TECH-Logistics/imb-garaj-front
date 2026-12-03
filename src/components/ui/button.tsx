import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { cn } from "@/lib/utils"
import Spinner from "./spinner"

const buttonVariants = cva(
    "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 gap-3",
    {
        variants: {
            variant: {
                default:
                    "bg-primary/10 text-primary hover:bg-primary/15",
                destructive:
                    "bg-red-500/10 text-red-500 hover:bg-red-500/15",
                outline:
                    "border border-input !bg-background hover:bg-accent hover:text-accent-foreground",
                secondary:
                    "bg-secondary text-secondary-foreground hover:bg-secondary/80",
                ghost: "hover:bg-accent hover:text-accent-foreground text-muted-foreground",
                link: "text-primary underline-offset-4 hover:underline",
            },
            size: {
                default: "h-10 px-4 py-2",
                sm: "h-9 rounded-md px-3 gap-2",
                lg: "h-11 rounded-md px-8",
                icon: "h-10 w-10",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    },
)

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
        VariantProps<typeof buttonVariants> {
    asChild?: boolean | undefined
    loading?: boolean | undefined
    disabled?: boolean | undefined
    icon?: React.ReactNode | undefined
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            className,
            variant,
            size,
            asChild = false,
            loading,
            disabled,
            icon,
            ...props
        },
        ref,
    ) => {
        const Comp = asChild ? Slot : "button"
        return (
            <Comp
                className={cn(
                    buttonVariants({
                        variant,
                        size:
                            size ? size
                            : props.children ? "default"
                            : "icon",
                        className,
                    }),
                )}
                ref={ref}
                // GARAJ-05-UI-02: matnsiz (faqat ikonli) tugma nomi — title bo'lsa shu
                aria-label={props["aria-label"] ?? (!props.children && props.title ? props.title : undefined)}
                {...props}
                disabled={loading || disabled}
                aria-busy={loading || undefined}
            >
                {loading && (
                    <Spinner
                        size="sm"
                    />
                )}{" "}
                {!loading && icon} {props.children}
            </Comp>
        )
    },
)
Button.displayName = "Button"

export { Button, buttonVariants }
