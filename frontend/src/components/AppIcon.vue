<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: number }>(), { size: 20 })
const paths: Record<string, string> = {
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  bag: 'M5 7h14l1 14H4L5 7z M9 8V6a3 3 0 0 1 6 0v2',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  chart: 'M4 3v17h17 M7 14l4-5 4 3 6-8',
  plus: 'M12 5v14 M5 12h14', search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  down: 'M12 3v16 M5 12l7 7 7-7', chevron: 'M9 5l7 7-7 7',
  chevrondown: 'M6 9l6 6 6-6', close: 'M6 6l12 12 M6 18L18 6', check: 'M4 12l5 5L20 6',
  pause: 'M8 5v14 M16 5v14', play: 'M7 4l14 8-14 8V4z', trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  clock: 'M12 8v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  tag: 'M20 13l-7 7a2 2 0 0 1-3 0l-8-8V3h9l9 7a2 2 0 0 1 0 3z M7 7h.01',
  external: 'M14 3h7v7 M21 3l-11 11 M10 3H3v18h18v-7',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
  shield: 'M12 2l9 4v6c0 6-9 10-9 10S3 18 3 12V6l9-4z M8 12l3 3 5-6',
  chat: 'M21 11a9 8 0 0 1-9 8H8l-5 3 1-6a8 8 0 0 1-1-5 9 8 0 1 1 18 0 M8 11h.01 M12 11h.01 M16 11h.01',
  help: 'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3 M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  box: 'M3 7l9-5 9 5v11l-9 4-9-4V7z M3 7l9 5 9-5 M12 12v10 M7 4l10 6',
  filter: 'M4 5h16 M7 12h10 M10 19h4', spark: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z',
  menu: 'M4 6h16 M4 12h16 M4 18h16', moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10',
  refresh: 'M20 7V2 M20 7h-5 M20 7a9 9 0 1 0 1 8', info: 'M12 11v6 M12 7h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'
}
</script>
<template><svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name] || paths.box" /></svg></template>
