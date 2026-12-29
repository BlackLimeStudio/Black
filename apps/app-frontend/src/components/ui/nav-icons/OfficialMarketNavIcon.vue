<!-- SPDX-FileCopyrightText: 2026 Black Studio -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

<template>
    <NavIconSvg :motion="motion">
        <g class="store-awning">
            <path d="M3 9l1.5-5.2A2 2 0 0 1 6.43 2.4h11.14a2 2 0 0 1 1.93 1.4L21 9" />
            <path d="M3 9a2.4 2.4 0 0 0 4.8 0 2.4 2.4 0 0 0 4.8 0 2.4 2.4 0 0 0 4.8 0A2.4 2.4 0 0 0 21 9" />
        </g>
        <g class="store-front">
            <path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
            <path class="store-door" d="M10 21v-5.5a1.5 1.5 0 0 1 1.5-1.5h1a1.5 1.5 0 0 1 1.5 1.5V21" />
        </g>
    </NavIconSvg>
</template>

<script setup lang="ts">
import { bob, frames, type NavIconMotion } from './motion'
import NavIconSvg from './NavIconSvg.vue'

/** 悬停时店铺轻轻上下浮动，像在“营业”。 */
const sway = frames(
    'transform',
    [
        [0, 'translateY(0)'],
        [0.4, 'translateY(-1.6px)'],
        [0.75, 'translateY(0.4px)'],
        [1, 'translateY(0)'],
    ],
    'ease-out',
)

/** 点击时门帘一开一合。 */
const open = frames(
    'transform',
    [
        [0, 'scaleY(1)'],
        [0.2, 'scaleY(0.6)'],
        [0.5, 'scaleY(1.08)'],
        [0.8, 'scaleY(0.97)'],
        [1, 'scaleY(1)'],
    ],
    'ease-out',
)

const motion: NavIconMotion = {
    '.store-front': {
        enter: { keyframes: sway, duration: 600 },
        idle: { keyframes: bob((y) => `translateY(${y}px)`, -1.2), duration: 1800, delay: 500 },
        activate: { keyframes: sway, duration: 480 },
    },
    '.store-awning': {
        enter: { keyframes: sway, duration: 600 },
        activate: { keyframes: open, duration: 480 },
    },
}
</script>

<style scoped>
.store-awning {
    transform-origin: 12px 6px;
}

.store-front {
    transform-origin: 12px 16px;
}

.store-door {
    transform-origin: 12px 21px;
}
</style>