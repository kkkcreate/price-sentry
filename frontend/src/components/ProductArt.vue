<script setup lang="ts">
import type { Art } from '../domain'
defineProps<{ kind: Art }>()
</script>
<template>
  <div class="product-art" :class="kind">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="99" rx="32" ry="5" fill="#000" opacity=".07" />
      <g v-if="kind === 'headphone'" transform="rotate(-14 60 60)"><path d="M30 69V48a30 30 0 0 1 60 0v21" fill="none" stroke="#262c33" stroke-width="10"/><path d="M31 49a29 29 0 0 1 58 0" fill="none" stroke="#737b83" stroke-width="3"/><rect x="23" y="52" width="21" height="40" rx="10" fill="#222831"/><rect x="76" y="52" width="21" height="40" rx="10" fill="#222831"/><rect x="28" y="56" width="8" height="31" rx="4" fill="#414954"/><path d="M83 58v26" stroke="#5b6470" stroke-width="2"/></g>
      <g v-else-if="kind === 'controller'" transform="rotate(-12 60 60)"><path d="M29 39Q60 32 91 39L103 82Q104 98 89 91L72 77H48L30 91Q15 99 18 80Z" fill="#34383d"/><path d="M31 43Q60 38 89 43" stroke="#5d636a" stroke-width="2" fill="none"/><circle cx="40" cy="56" r="11" fill="#171b21"/><circle cx="40" cy="56" r="7" fill="#565d64"/><circle cx="70" cy="72" r="10" fill="#1d2228"/><path d="M42 70v14 M35 77h14" stroke="#191e23" stroke-width="5"/><g fill="#8a9296"><circle cx="84" cy="49" r="3"/><circle cx="92" cy="57" r="3"/><circle cx="76" cy="57" r="3"/><circle cx="84" cy="65" r="3"/></g></g>
      <g v-else-if="kind === 'coffee'"><path d="M37 46L28 91Q58 101 84 90L77 46Z" fill="#2c3339"/><ellipse cx="57" cy="46" rx="21" ry="6" fill="#50585f"/><path d="M80 55Q106 46 98 75L84 80" fill="none" stroke="#262d33" stroke-width="7"/><path d="M33 64Q13 67 17 36L26 27" fill="none" stroke="#353c43" stroke-width="6"/><path d="M27 24l-5 8" stroke="#343c44" stroke-width="5"/><rect x="48" y="32" width="18" height="7" rx="3" fill="#b98d66"/><path d="M40 53l-6 34" stroke="#606a72" stroke-width="2"/><rect x="24" y="95" width="66" height="6" rx="3" fill="#242b32"/></g>
      <g v-else-if="kind === 'speaker'" transform="rotate(-9 60 60)"><rect x="15" y="36" width="90" height="55" rx="13" fill="#34322f"/><rect x="21" y="42" width="78" height="43" rx="8" fill="#615646"/><path v-for="n in 12" :key="n" :d="`M${24+n*5} 45v37`" stroke="#242423" stroke-width="2"/><path v-for="n in 8" :key="`h${n}`" :d="`M24 ${44+n*4}h72`" stroke="#8d7d60" stroke-width="1"/><text x="60" y="68" text-anchor="middle" fill="#ece3c7" font-size="13" font-style="italic" font-family="Georgia">Marshall</text><rect x="51" y="32" width="18" height="4" rx="2" fill="#c0a35f"/></g>
      <g v-else-if="kind === 'watch'" transform="rotate(16 60 60)"><rect x="45" y="7" width="30" height="105" rx="13" fill="#b1c0be"/><rect x="32" y="31" width="56" height="59" rx="17" fill="#c9d0d3"/><rect x="36" y="35" width="48" height="51" rx="13" fill="#172b2d"/><circle cx="60" cy="60" r="17" fill="none" stroke="#c0dc75" stroke-width="3"/><path d="M60 44v16l10 7" stroke="#fff" stroke-width="2" fill="none"/><rect x="88" y="48" width="4" height="12" rx="2" fill="#889b9e"/></g>
      <g v-else-if="kind === 'keyboard'" transform="rotate(-12 60 60)"><rect x="9" y="39" width="102" height="48" rx="5" fill="#777d82"/><rect x="12" y="41" width="96" height="41" rx="3" fill="#333a41"/><g v-for="row in 4" :key="row"><rect v-for="col in 12" :key="col" :x="13+col*7" :y="37+row*9" width="5" height="6" rx="1" :fill="col === 1 ? '#d98f62' : '#d0d3d0'"/></g></g>
      <g v-else fill="none" stroke="#7995bd" stroke-width="3" stroke-linejoin="round"><path d="M26 40l34-18 34 18v42L60 100 26 82V40z M26 40l34 18 34-18 M60 58v42 M43 31l34 18v18"/></g>
    </svg>
  </div>
</template>
<style scoped>
.product-art { width: 76px; height: 76px; flex: 0 0 auto; border-radius: 12px; background: #f0f3f7; display:grid; place-items:center; overflow:hidden; }
.product-art svg { width:92%; height:92%; }
.coffee { background:#f2eeea; }.speaker { background:#f0eee9; }.watch { background:#edf2ef; }.controller { background:#f0eef5; }.keyboard { background:#eef1f4; }
</style>
