import * as React from "react";

export const Provider: React.FC<{ children: React.ReactNode; delayDuration?: number }> = ({ children }) => <>{children}</>;

export const Root: React.FC<{ children: React.ReactNode; defaultOpen?: boolean; open?: boolean; onOpenChange?: (o: boolean) => void }> = ({ children }) => <>{children}</>;

export const Trigger = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement> & { asChild?: boolean }>(
  ({ children, asChild, ...rest }, ref) => {
    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children as any, { ref, ...rest });
    }
    return (
      <span ref={ref} {...rest}>
        {children}
      </span>
    );
  }
);
Trigger.displayName = "Trigger";

export const Content = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { side?: "top"|"bottom"|"left"|"right"; sideOffset?: number }>(
  ({ children, style, ...rest }, ref) => (
    <div ref={ref} role="tooltip" style={{ position: "absolute", zIndex: 50, ...style }} {...rest}>
      {children}
    </div>
  )
);
Content.displayName = "Content";
