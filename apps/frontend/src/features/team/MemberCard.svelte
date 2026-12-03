<script lang="ts">
  import { ChevronRight } from "@lucide/svelte";
  import Link from "$lib/router/Link.svelte";
  import type { TeamMember } from "$lib/types";
  import { getInitials } from "$lib/utils/constants";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";

  interface Props {
    teamSlug: string;
    member: TeamMember;
    isCurrentUser?: boolean;
  }

  let { teamSlug, member, isCurrentUser = false }: Props = $props();

  function formatRole(role: string): string {
    const map: Record<string, string> = {
      owner: "Owner",
      pm: "Project Manager",
      admin: "Admin",
      member: "Member",
    };
    return map[role.toLowerCase()] ?? role;
  }
</script>

<Link
  href={`/projects/${teamSlug}/team/${member.id}`}
  class="flex min-h-20 items-center gap-3.5 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-card/80"
>
  <Avatar.Root class="size-11 shrink-0">
    {#if member.avatar}
      <Avatar.Image src={member.avatar} alt={member.name} />
    {/if}
    <Avatar.Fallback class="bg-primary/15 text-primary text-sm font-semibold">
      {member.initials || getInitials(member.name)}
    </Avatar.Fallback>
  </Avatar.Root>

  <div class="min-w-0 flex-1">
    <div class="flex flex-wrap items-center gap-1.5">
      <p class="truncate text-sm font-semibold text-foreground">{member.name}</p>
      {#if isCurrentUser}
        <Badge variant="outline" class="text-[10px]">Anda</Badge>
      {/if}
    </div>
    <p class="truncate text-xs text-muted-foreground">{member.email}</p>
    <div class="mt-2 flex items-center gap-2">
      <Badge variant="secondary" class="text-[11px]">
        {formatRole(member.role)}
      </Badge>
    </div>
  </div>

  <ChevronRight class="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
</Link>
