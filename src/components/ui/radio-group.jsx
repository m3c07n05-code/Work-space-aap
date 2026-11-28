import * as React from "react";
import { Circle } from "lucide-react";
import { cn } from "@/lib/utils";

const RadioGroupContext = React.createContext({ value: "", onValueChange: () => {} });

export function RadioGroup({ value, onValueChange, className, children, ...props }) {
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange }}>
      <div role="radiogroup" className={cn("grid gap-2", className)} {...props}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

export function RadioGroupItem({ value: itemValue, className, ...props }) {
  const { value, onValueChange } = React.useContext(RadioGroupContext);
  const checked = value === itemValue;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={() => onValueChange?.(itemValue)}
      className={cn(
        "aspect-square h-4 w-4 rounded-full border border-primary text-primary shadow focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center cursor-pointer",
        className
      )}
      {...props}
    >
      {checked && <Circle className="h-2.5 w-2.5 fill-primary text-primary" />}
    </button>
  );
}
