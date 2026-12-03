<script lang="ts">
  import { Chart, type ChartConfiguration } from "chart.js/auto";
  import type { Attachment } from "svelte/attachments";

  interface Props {
    config: ChartConfiguration;
    ariaLabel: string;
  }

  let { config, ariaLabel }: Props = $props();

  const attachChart: Attachment<HTMLCanvasElement> = (canvas) => {
    let instance: Chart | null = null;

    $effect(() => {
      if (instance) {
        instance.destroy();
      }
      instance = new Chart(canvas, config);
    });

    return () => {
      instance?.destroy();
      instance = null;
    };
  };
</script>

<div class="relative h-64 w-full">
  <canvas aria-label={ariaLabel} {@attach attachChart}></canvas>
</div>
