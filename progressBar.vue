<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
    name: 'progressBar',
    props: {
        progress: {
            type: Number,
            default: () => 0,
        },
        progressColor: {
            type: String,
            default: () => '#99CC03',
        },
        bgColor: {
            type: String,
            default: () => '#E5E5E5',
        },
        height: {
            type: Number,
            default: () => 5,
        },
    },
})
</script>
<template>
    <slot></slot>
    <div
        class="progress"
        :style="{ backgroundColor: bgColor, height: height + 'px' }"
    >
        <div
            class="progress--percentage"
            :style="{
                width: progress + '%',
                backgroundColor: progressColor,
                height: height + 'px',
            }"
        ></div>
    </div>
</template>

<style scoped>
.progress {
    width: 100%;
    height: 3px;
    margin-top: 15px;
    border-radius: 10px;
    position: relative;
    overflow: hidden;
}
.progress--percentage {
    position: absolute;
    height: 5px;
    margin-top: -1px;
    border-radius: 10px;
}
</style>
