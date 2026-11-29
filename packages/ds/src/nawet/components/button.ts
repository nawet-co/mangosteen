import { Button as ButtonPrimitive } from "@effect/ui-kit/Button";

import { buttonVariants } from "../core/recipes/button.ts";
import type { ButtonVariantProps } from "../core/recipes/button.ts";
import { cn } from "../core/utils.ts";

type ButtonOptions<Msg, R> = NonNullable<
  Parameters<typeof ButtonPrimitive<Msg, R>>[1]
> &
  ButtonVariantProps & { readonly className?: string };

export const Button = <Msg, R = never>(
  h: Parameters<typeof ButtonPrimitive<Msg, R>>[0],
  options: ButtonOptions<NoInfer<Msg>, R> = {}
): ReturnType<typeof ButtonPrimitive<Msg, R>> => {
  const { className, size, variant, ...primitiveOptions } = options;

  return ButtonPrimitive(h, primitiveOptions)
    .attr("data-slot", "button")
    .class(
      cn(
        buttonVariants({ size, variant }),
        "aria-disabled:cursor-default aria-disabled:opacity-50",
        className
      )
    );
};
