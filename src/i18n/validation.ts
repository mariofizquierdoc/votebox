// Replaces the browser's native validation bubbles (shown in the browser's own language)
// with our Spanish messages. Use only from client components.
import type { FormEvent } from "react";

type Field = HTMLInputElement | HTMLTextAreaElement;

/** For text/email/password inputs and textareas. */
export function fieldValidity(messages: { valueMissing?: string; typeMismatch?: string }) {
  return {
    onInvalid: (e: FormEvent<Field>) => {
      const el = e.currentTarget;
      el.setCustomValidity(""); // clear first so `validity` reflects the real problem
      if (el.validity.valueMissing && messages.valueMissing) el.setCustomValidity(messages.valueMissing);
      else if (el.validity.typeMismatch && messages.typeMismatch) el.setCustomValidity(messages.typeMismatch);
    },
    onInput: (e: FormEvent<Field>) => e.currentTarget.setCustomValidity(""),
  };
}

/**
 * For a required radio group. The custom message is set on each radio that fires `invalid`,
 * so it has to be cleared on every radio of the group once one is chosen; otherwise the
 * group would stay invalid.
 */
export function radioValidity(message: string) {
  return {
    onInvalid: (e: FormEvent<HTMLInputElement>) => e.currentTarget.setCustomValidity(message),
    onChange: (e: FormEvent<HTMLInputElement>) => {
      const { form, name } = e.currentTarget;
      const group = form?.elements.namedItem(name);
      if (group instanceof RadioNodeList) {
        group.forEach((node) => (node as HTMLInputElement).setCustomValidity(""));
      } else {
        e.currentTarget.setCustomValidity("");
      }
    },
  };
}
