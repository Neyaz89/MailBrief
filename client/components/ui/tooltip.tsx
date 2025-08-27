import * as React from "react";
import { cn } from "@/lib/utils";

// Simple Tooltip context to coordinate Trigger and Content
interface TooltipContextValue {
  open: boolean;
  setOpen: (v: boolean) => void;
}

const TooltipCtx = React.createContext<TooltipContextValue | null>(null);

// Provider is a no-op wrapper for API compatibility
const TooltipProvider: React.FC<{ children: React.ReactNode; delayDuration?: number }> = ({ children }) => (
  <>{children}</>
);

// Root wrapper controlling open state
const Tooltip: React.FC<{
  children: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}> = ({ children, defaultOpen = false, open, onOpenChange }) => {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const isControlled = typeof open === "boolean";
  const valueOpen = isControlled ? (open as boolean) : internalOpen;

  const setOpen = React.useCallback(
    (v: boolean) => {
      if (!isControlled) setInternalOpen(v);
      onOpenChange?.(v);
    },
    [isControlled, onOpenChange]
  );

  const ctx = React.useMemo(() => ({ open: valueOpen, setOpen }), [valueOpen, setOpen]);

  return <TooltipCtx.Provider value={ctx}>{children}</TooltipCtx.Provider>;
};

// Trigger handles hover/focus to toggle tooltip
const TooltipTrigger = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement> & { asChild?: boolean }>(
  ({ asChild, onMouseEnter, onMouseLeave, onFocus, onBlur, onTouchStart, onTouchEnd, children, ...rest }, ref) => {
    const ctx = React.useContext(TooltipCtx);
    const child = React.isValidElement(children) ? (children as React.ReactElement) : null;

    const handlers = {
      onMouseEnter: (e: React.MouseEvent<HTMLSpanElement>) => {
        ctx?.setOpen(true);
        onMouseEnter?.(e);
      },
      onMouseLeave: (e: React.MouseEvent<HTMLSpanElement>) => {
        ctx?.setOpen(false);
        onMouseLeave?.(e);
      },
      onFocus: (e: React.FocusEvent<HTMLSpanElement>) => {
        ctx?.setOpen(true);
        onFocus?.(e);
      },
      onBlur: (e: React.FocusEvent<HTMLSpanElement>) => {
        ctx?.setOpen(false);
        onBlur?.(e);
      },
      onTouchStart: (e: React.TouchEvent<HTMLSpanElement>) => {
        ctx?.setOpen(true);
        onTouchStart?.(e);
      },
      onTouchEnd: (e: React.TouchEvent<HTMLSpanElement>) => {
        ctx?.setOpen(false);
        onTouchEnd?.(e);
      },
    } as const;

    if (asChild && child) {
      return React.cloneElement(child, {
        ref: (child as any).ref ?? ref,
        ...rest,
        ...handlers,
      });
    }

    return (
      <span ref={ref} {...rest} {...handlers}>
        {children}
      </span>
    );
  }
);
TooltipTrigger.displayName = "TooltipTrigger";

// Content renders the tooltip box when open
const TooltipContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { side?: "top" | "bottom" | "left" | "right"; sideOffset?: number }>(
  ({ className, side = "top", sideOffset = 4, style, children, ...rest }, ref) => {
    const ctx = React.useContext(TooltipCtx);
    if (!ctx) return null;

    const positionStyles: React.CSSProperties = (() => {
      const base: React.CSSProperties = { position: "absolute", zIndex: 50 };
      const offset = sideOffset;
      switch (side) {
        case "bottom":
          return { ...base, marginTop: offset };
        case "left":
          return { ...base, marginRight: offset };
        case "right":
          return { ...base, marginLeft: offset };
        case "top":
        default:
          return { ...base, marginBottom: offset };
      }
    })();

    return ctx.open ? (
      <div
        ref={ref}
        role="tooltip"
        className={cn(
          "rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md",
          "animate-in fade-in-0 zoom-in-95",
          className
        )}
        style={{ ...positionStyles, ...style }}
        {...rest}
      >
        {children}
      </div>
    ) : null;
  }
);
TooltipContent.displayName = "TooltipContent";

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
