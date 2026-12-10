<script lang="ts">
  // The list of conspicuous players of the tab „Automatisierung“ (#468,
  // stage 1; owner, 2026-11-28, decision 1): every player with at least one
  // signal at its threshold in the last 24 hours, with the signals that put
  // them on it (logic/admin.ts `botListLines`). The server computes it every
  // hour; the texts are in core/bot-list-texts.ts.
  import { BOT_LIST_TEXT } from '../../core/bot-list-texts.ts';
  import type { BotListLine } from '../logic/admin.ts';

  let { list }: { list: BotListLine[] } = $props();
</script>

<p class="dim">{BOT_LIST_TEXT.intro}</p>
{#if list.length}
  <ul data-admin="bot-list">
    {#each list as entry (entry.player)}
      <li>
        {entry.heading}
        <ul>
          {#each entry.lines as line (line)}
            <li>{line}</li>
          {/each}
        </ul>
      </li>
    {/each}
  </ul>
{:else}
  <p data-admin="bot-list-empty">{BOT_LIST_TEXT.empty}</p>
{/if}
