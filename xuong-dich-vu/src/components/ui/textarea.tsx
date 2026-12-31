import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[76px] w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-sm shadow-[0_1px_2px_rgba(15,23,42,0.025)] transition-all placeholder:text-slate-400 focus-visible:border-[#1E2B7B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2B7B]/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
