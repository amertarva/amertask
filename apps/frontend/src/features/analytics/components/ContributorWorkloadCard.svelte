<script lang="ts">
  import { Users } from "@lucide/svelte";
  import { getInitials } from "$lib/utils/constants";
  import * as Avatar from "$lib/components/ui/avatar/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";

  interface ContributorRow {
    userId: string;
    name: string;
    avatar?: string;
    initials: string;
    count: number;
  }

  interface Props {
    contributors: ContributorRow[];
  }

  let { contributors }: Props = $props();

  const sorted = $derived([...contributors].sort((a, b) => b.count - a.count));
  const totalAssigned = $derived(
    sorted.reduce((sum, item) => sum + item.count, 0),
  );
  const maxCount = $derived(
    sorted.length > 0 ? Math.max(1, sorted[0].count) : 1,
  );
</script>

<Card.Root>
  <Card.Header class="pb-3">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Users class="size-4 text-primary" strokeWidth={1.75} />
        <Card.Title class="text-base">Kontribusi & Beban Anggota</Card.Title>
      </div>
      <Badge variant="secondary" class="text-[11px] tabular-nums">
        {sorted.length} kontributor
      </Badge>
    </div>
    <Card.Description class="text-xs">
      Distribusi {totalAssigned} isu yang ditugaskan pada rentang waktu terpilih.
    </Card.Description>
  </Card.Header>
  <Card.Content>
    {#if sorted.length === 0}
      <p class="py-8 text-center text-sm text-muted-foreground">
        Belum ada isu yang ditugaskan kepada anggota pada periode ini.
      </p>
    {:else}
      <div class="space-y-3.5">
        {#each sorted as person, idx (person.userId)}
          {@const sharePct =
            totalAssigned > 0 ? Math.round((person.count / totalAssigned) * 100) : 0}
          {@const barWidth = Math.max(6, Math.round((person.count / maxCount) * 100))}
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2.5">
              <div class="flex min-w-0 items-center gap-2.5">
                <span class="w-4 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                  {idx + 1}
                </span>
                <Avatar.Root class="size-7 shrink-0">
                  {#if person.avatar}
                    <Avatar.Image src={person.avatar} alt={person.name} />
                  {/if}
                  <Avatar.Fallback class="bg-primary/15 text-primary text-[11px] font-semibold">
                    {person.initials || getInitials(person.name)}
                  </Avatar.Fallback>
                </Avatar.Root>
                <span class="truncate text-sm font-medium text-foreground">
                  {person.name}
                </span>
              </div>

              <div class="flex shrink-0 items-center gap-2 text-xs tabular-nums">
                <span class="font-semibold text-foreground">{person.count} isu</span>
                <Badge variant="outline" class="h-5 px-1.5 font-mono text-[10px]">
                  {sharePct}%
                </Badge>
              </div>
            </div>

            <div class="ml-6 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                class={`h-full rounded-full transition-all duration-300 ${
                  idx === 0 ? "bg-primary" : "bg-primary/70"
                }`}
                style={`width: ${barWidth}%;`}
              ></div>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </Card.Content>
</Card.Root>
