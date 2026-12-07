<script lang="ts">
  // The flights of a scan (#53, #747): ships, origin, target and arrival, by
  // arrival, for the panel of the Auspex-Phalanx (Galaxy.svelte) and of the
  // Auspex-Sondenschiff (Fleet.svelte).
  import type { Countdown } from '../logic/overview.ts';
  import Due from './Due.svelte';

  let {
    flights,
  }: {
    flights: {
      ships: string;
      from: string;
      to: string;
      due: Countdown;
      prey?: string;
    }[];
  } = $props();
</script>

<table class="scan">
  <tbody>
    <tr>
      <th>Schiffe</th><th>Herkunft</th><th>Ziel</th><th>Ankunft</th>
      {#if flights.some((flight) => flight.prey)}<th></th>{/if}
    </tr>
    {#each flights as flight, i (i)}
      <tr>
        <td>{flight.ships}</td>
        <td>{flight.from}</td>
        <td>{flight.to}</td>
        <td><Due due={flight.due} /></td>
        {#if flights.some((other) => other.prey)}
          <td>
            {#if flight.prey}
              <button class="small" data-act="gintercept" data-id={flight.prey}>
                Abfangen
              </button>
            {/if}
          </td>
        {/if}
      </tr>
    {/each}
  </tbody>
</table>
