import { Separator as SeparatorPrimitive } from "@effect/ui-kit/Separator";

import { cn } from "../core/utils.ts";

type SeparatorOptions<Msg, R> = NonNullable<
  Parameters<typeof SeparatorPrimitive<Msg, R>>[1]
> & { readonly className?: string };

export const Separator = <Msg, R = never>(
  h: Parameters<typeof SeparatorPrimitive<Msg, R>>[0],
  options: SeparatorOptions<Msg, R> = {}
): ReturnType<typeof SeparatorPrimitive<Msg, R>> => {
  const { className, ...primitiveOptions } = options;

  return SeparatorPrimitive(h, primitiveOptions)
    .attr("data-slot", "separator")
    .class(
      cn(
        "bg-border shrink-0 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        className
      )
    );
};
