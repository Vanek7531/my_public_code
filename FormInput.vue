<template>
    <div class="form-input">
        <label v-if="label" class="form-text pb-2 text-secondary">
            {{ label }}
            <span v-if="props.required" class="text-danger">*</span>
            <div v-if="hint" class="text-muted">
                {{ hint }}
            </div>
        </label>
        <input
            v-model="modelValue"
            v-maska
            :type="type || 'text'"
            class="form-control input"
            :class="[{ 'is-invalid': error }, classInput]"
            :data-maska="mask"
            :disabled="disabled"
            :maxlength="maxLength"
            :placeholder="placeholder"
            :default-value="defaultValue"
            :style="{ width: width }"
            :readonly="readonly"
            @blur="emit('blur', $event)"
        />
        <div class="footer">
            <div class="description">
                {{ description }}
            </div>
            <div v-if="maxLength" class="form-text text-muted">
                {{ valueLength }} / {{ maxLength }}
            </div>
        </div>
        <div class="invalid-feedback">
            {{ error }}
        </div>
        <slot />
    </div>
</template>

<script setup lang="ts">
interface IPropsType {
    type?: string;
    label?: string;
    hint?: string;
    error?: string;
    mask?: string;
    maxLength?: number;
    placeholder?: string;
    width?: string;
    required?: boolean;
    defaultValue?: string;
    classInput?: string;
    readonly?: boolean;

    disabled?: boolean;
    customType?: string;
    description?: string;
}

interface IEmitsType {
    (e: 'blur', event: FocusEvent): void;
    (e: 'update:modelValue', value: string): void;
}

const props = withDefaults(defineProps<IPropsType>(), {
    defaultValue: '',
    classInput: '',
    disabled: false,
    readonly: false,
});

const modelValue = defineModel({
    type: String,
    default: () => null,
});

const emit = defineEmits<IEmitsType>();

const valueLength = computed(() => {
    if (modelValue.value === null || modelValue.value === undefined) {
        return 0;
    }

    return `${ modelValue.value }`.length || 0;
});

watch(() => modelValue.value, async (v) => {
    if (props.customType === 'number') {
        const newValue = `${ v }`.replace(/[^0-9,.]+/g, '');
        modelValue.value = newValue;

        if (props.maxLength) {
            modelValue.value = `${ newValue }`.slice(0, props.maxLength);
        }
    }
});
</script>

<style lang="scss" scoped>
.form-input {
    position: relative;
}

.input {
    &::-webkit-outer-spin-button,
    &::-webkit-inner-spin-button {
        appearance: none;
        margin: 0;
    }

    &__caption {
        display: flex;
        align-items: center;
        min-height: 45px;
    }
}

.footer {
    width: 100%;
    height: fit-content;
    display: flex;
    flex-flow: row nowrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
}

.text-muted {
    text-align: right;
    opacity: 0.6;
    font-size: 12px;
    width: fit-content;
    flex: 1 0 fit-content;
}

.description {
    color: $muted-text-color;
    font-size: 12px;
}
</style>
