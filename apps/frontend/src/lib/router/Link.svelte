<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";
  import { router } from "./router.svelte";

  interface Props extends HTMLAnchorAttributes {
    href: string;
    replace?: boolean;
    children?: Snippet;
  }

  let {
    href,
    replace = false,
    onclick,
    children,
    ...restProps
  }: Props = $props();

  function handleClick(event: MouseEvent) {
    onclick?.(event as MouseEvent & { currentTarget: EventTarget & HTMLAnchorElement });
    if (event.defaultPrevented) return;
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (restProps.target && restProps.target !== "_self") return;
    if (/^(https?:|mailto:|tel:)/.test(href)) return;

    event.preventDefault();
    router.navigate(href, { replace });
  }
</script>

<a {href} onclick={handleClick} {...restProps}>
  {@render children?.()}
</a>
