import * as React from "react";

import { cn } from "@/lib/utils";

// Keep the input API close to shadcn/ui so it is easy to extend later.
export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "flex h-12 w-full rounded-xl border border-border bg-white px-4 py-2 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground/75 hover:border-slate-300 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      type={type}
      {...props}
    />
  );
}
