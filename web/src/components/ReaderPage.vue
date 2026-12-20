<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { OverlayRegion } from '../reader/overlay'
import { primarySm, secondaryMd } from './buttons'

/** DESIGN 7.1 secondary at 36px, beside a primary sm; touch area padded to 44. */
const secondarySm =
  "relative inline-flex h-9 items-center justify-center rounded-full bg-paper px-4 text-meta font-extrabold text-ink inset-ring-2 inset-ring-line before:absolute before:-inset-1 before:content-[''] hover:bg-blush active:bg-blush"

const props = withDefaults(
  defineProps<{
    src: string
    pageNumber: number
    // Whether the page holds its image now (reader/pageWindow.ts). Off, it
    // keeps a box of the size it last loaded at.
    active: boolean
    // OCR boxes for this page (reader/overlay.ts) and the open one.
    regions?: OverlayRegion[]
    selectedId?: string | null
    // Outline every box, or only the open one.
    hints?: boolean
  }>(),
  { regions: () => [], selectedId: null, hints: true },
)
const emit = defineEmits<{
  select: [segmentId: string | null]
  collect: [region: OverlayRegion]
  analyse: [region: OverlayRegion]
}>()

type State = 'loading' | 'loaded' | 'error'
const state = ref<State>('loading')
const attempt = ref(0)

// A retry needs a URL the browser has not already failed on. The backend
// ignores the query string; the browser's cache does not.
const url = computed(() =>
  attempt.value === 0 ? props.src : `${props.src}${props.src.includes('?') ? '&' : '?'}retry=${attempt.value}`,
)

function retry() {
  attempt.value += 1
  state.value = 'loading'
}

// The page's own size, once it has loaded. A released page and a page
// loading again take exactly this box, so neither moves the pages below.
const natural = ref<{ width: number; height: number } | null>(null)
const sizedBox = computed(() =>
  natural.value ? { width: `${natural.value.width}px`, aspectRatio: `${natural.value.width} / ${natural.value.height}` } : undefined,
)
// Leaving the window drops the image; coming back starts a fresh load.
watch(
  () => props.active,
  (active) => {
    if (!active && state.value === 'loaded') state.value = 'loading'
  },
)
function onLoad(event: Event) {
  const img = event.target as HTMLImageElement
  natural.value = { width: img.naturalWidth, height: img.naturalHeight }
  state.value = 'loaded'
}

/** Keep the popover inside the page: anchor it to whichever edge of the box is nearer the middle. */
function popoverStyle(r: OverlayRegion) {
  const center = r.left + r.width / 2
  const below = r.top + r.height < 70
  const vertical = below ? { top: `${r.top + r.height}%` } : { bottom: `${100 - r.top}%` }
  if (center < 30) return { ...vertical, left: `${r.left}%` }
  if (center > 70) return { ...vertical, right: `${100 - r.left - r.width}%` }
  return { ...vertical, left: `${center}%`, transform: 'translateX(-50%)' }
}
</script>

<template>
  <!--
    Before it loads, the image reserves a page-shaped box. The API gives no
    dimensions, and an unloaded image is zero pixels tall -- so without this,
    every page of the chapter would sit at the same spot and the reader could
    not tell which pages are on screen, nor scroll to a resumed one.

    The box is 900:1549, the page shape measured across the library (iOS's
    defaultPageHeightRatio), not a guess. A page that loads into it may well be
    shorter -- a webtoon cut into squares is -- and the reader holds the page
    being read still when one above changes (scrollAnchor.ts on Safari, the
    browser's own scroll anchoring elsewhere).

    Once loaded it takes its natural size, capped at the column's 800px and
    never upscaled: a narrow page stays narrow and centred. From then on that
    size is the box, image or not.
  -->
  <div v-if="state !== 'error'" class="relative mx-auto w-fit max-w-full" :class="natural ? '' : 'w-full'">
    <img
      v-if="active"
      :src="url"
      :alt="`第 ${pageNumber} 頁`"
      decoding="async"
      class="mx-auto block"
      :class="[natural ? 'h-auto max-w-full' : 'aspect-[900/1549] w-full', state === 'loaded' ? '' : 'bg-mist']"
      :style="sizedBox"
      @load="onLoad"
      @error="state = 'error'"
    />
    <div
      v-else
      class="mx-auto block bg-mist"
      :class="natural ? 'h-auto max-w-full' : 'aspect-[900/1549] w-full'"
      :style="sizedBox"
    />
    <!--
      OCR boxes over the loaded image, in percent of it. Each carries an outline
      so a box that missed its bubble can still be found. The outlines are three
      stacked rings (DESIGN 7.17): no single colour stays visible on every
      manga, but one of pink, white and ink always does. A translated line has
      the pink ring, a line with only the original has none -- a difference in
      shape, not only in colour. The open one is twice as thick and filled.
      With hints off, only the open one is outlined.
    -->
    <template v-if="state === 'loaded'">
      <button
        v-for="r in regions"
        :key="r.segmentId + r.left + r.top"
        type="button"
        :aria-label="r.source"
        class="absolute cursor-pointer rounded-tile transition-[background-color,box-shadow] duration-120 ease-standard hover:bg-brand-wash focus-visible:bg-brand-wash focus-visible:shadow-ring-selected focus-visible:outline-none"
        :class="r.segmentId === selectedId ? 'bg-brand-wash shadow-ring-selected' : !hints ? '' : r.text === null ? 'shadow-ring-hint-plain' : 'shadow-ring-hint'"
        :style="{ left: `${r.left}%`, top: `${r.top}%`, width: `${r.width}%`, height: `${r.height}%` }"
        @click.stop="emit('select', r.segmentId === selectedId ? null : r.segmentId)"
      />
      <template v-for="r in regions" :key="'pop' + r.segmentId + r.left + r.top">
        <!-- White with an ink frame, like a speech balloon. Grows in with `scale`, which leaves popoverStyle's transform alone. -->
        <div
          v-if="r.segmentId === selectedId"
          class="absolute z-10 my-3 w-72 max-w-[90%] rounded-card border-2 border-ink bg-paper p-3.5 text-left shadow-overlay motion-safe:animate-[popover-in_120ms_var(--ease-standard)]"
          :style="popoverStyle(r)"
          @click.stop
        >
          <p class="text-body" :class="r.text === null ? 'text-ink-faint' : 'text-ink'">{{ r.text ?? '（這句還沒有翻譯）' }}</p>
          <p class="mt-2 border-t border-line pt-2 text-meta font-bold text-ink-soft" lang="vi">{{ r.source }}</p>
          <div class="mt-3 flex justify-end gap-2">
            <!-- Only a line with a reviewed translation: the analysis explains that translation. -->
            <button v-if="r.text !== null" type="button" :class="secondarySm" @click="emit('analyse', r)">深入查詢</button>
            <button type="button" :class="primarySm" @click="emit('collect', r)">加入句子</button>
          </div>
        </div>
      </template>
    </template>
  </div>
  <div v-else class="flex aspect-[900/1549] w-full flex-col items-center justify-center gap-3 bg-mist">
    <p class="text-meta text-ink-soft">第 {{ pageNumber }} 頁載入失敗</p>
    <button type="button" :class="secondaryMd" @click="retry">重試</button>
  </div>
</template>

<style>
@keyframes popover-in {
  from {
    opacity: 0;
    scale: 0.96;
  }
}
</style>
