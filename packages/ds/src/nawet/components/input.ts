import { Input as InputPrimitive } from "@effect/ui-kit/Input";

import { inputClassName } from "../core/recipes/input.ts";

type InputOptions<Msg, R> = Parameters<typeof InputPrimitive<Msg, R>>[1] & {
  readonly className?: string;
};

export const Input = <Msg, R = never>(
  h: Parameters<typeof InputPrimitive<Msg, R>>[0],
  options: InputOptions<NoInfer<Msg>, R>
): ReturnType<typeof InputPrimitive<Msg, R>> => {
  const { className, ...primitiveOptions } = options;

  return InputPrimitive(h, primitiveOptions)
    .attr("data-slot", "input")
    .class(inputClassName(className));
};
