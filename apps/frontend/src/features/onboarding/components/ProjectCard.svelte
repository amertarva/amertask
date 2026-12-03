<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import type { TeamWithRole } from "$lib/types";
  import { getInitials } from "$lib/utils/constants";
  import { Badge } from "$lib/components/ui/badge/index.js";

  interface Props {
    team: TeamWithRole;
  }

  let { team }: Props = $props();

  function formatType(type?: string): string {
    if (!type) return "Proyek";
    const map: Record<string, string> = {
      it: "IT",
      konstruksi: "Konstruksi",
      tugas: "Tugas",
    };
    return map[type.toLowerCase()] ?? type;
  }

  function formatRole(role: string): string {
    const map: Record<string, string> = {
      owner: "Owner",
      pm: "PM",
      admin: "Admin",
      member: "Member",
    };
    return map[role.toLowerCase()] ?? role;
  }
</script>

<Link
  href={`/projects/${team.slug}`}
  class="group flex min-h-24 items-center gap-3.5 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
>
  <div
    class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-sm font-bold text-primary"
  >
    {getInitials(team.name)}
  </div>

  <div class="min-w-0 flex-1">
    <div class="flex items-center gap-2">
      <h3 class="truncate text-base font-semibold text-foreground">
        {team.name}
      </h3>
    </div>
    <p class="mt-0.5 font-mono text-xs text-muted-foreground">{team.slug}</p>
    <div class="mt-2 flex flex-wrap items-center gap-1.5">
      <Badge variant="secondary" class="text-[11px]">
        {formatType(team.type)}
      </Badge>
      <Badge variant="outline" class="text-[11px]">
        {formatRole(team.role)}
      </Badge>
    </div>
  </div>

  <ArrowRight
    class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
    strokeWidth={1.75}
  />
</Link>
