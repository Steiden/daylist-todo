import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

type CheckboxProps = {
  checked: boolean;
  label: string;
  onCheckedChange: (checked: boolean) => void;
};

// A small accessible checkbox primitive styled in the shadcn/ui visual language.
export function Checkbox({ checked, label, onCheckedChange }: CheckboxProps) {
  return (
    <button
      aria-checked={checked}
      aria-label={label}
      className={cn(
        "inline-flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
        checked
          ? "border-primary bg-primary text-white"
          : "border-slate-300 bg-white text-transparent hover:border-primary hover:bg-primary/5",
      )}
      onClick={() => onCheckedChange(!checked)}
      role="checkbox"
      type="button"
    >
      <Check aria-hidden="true" className="size-3.5 stroke-[3]" />
    </button>
  );
}
