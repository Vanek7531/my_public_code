<template lang="pug">
.server-error-toast.Vue-Toastification__toast-body
  .server-error-toast__title {{ errorMessage }}
  .server-error-toast__body
    .server-error-toast__fields
      div(
        v-if="showTraceId && traceId"

        @click.stop="copyTraceIdToClipboard"
      ).server-error-toast__field.server-error-toast__field--copyable
        .server-error-toast__field-value {{ traceId | truncate(20) }}
        .server-error-toast__field-action
          i(aria-hidden="true").server-error-toast__field-action-icon.v-icon.notranslate.mdi.mdi-content-copy
</template>

<script>
import i18n from '@/plugins/i18n';

import copyToClipboard from '@/utils/helpers/copyToClipboard';

import { TYPE } from 'vue-toastification';

export default {
  props: {
    toastId: {
      type: Number,
      required: true
    },

    errorMessage: {
      type: String,
      default: i18n.t('GLOBAL.TOASTS.ERROR.SERVER_ERROR.CONTENT')
    },

    showTraceId: {
      type: Boolean,
      default: false
    },
    traceId: {
      type: String,
      default: null
    }
  },

  methods: {
    copyTraceIdToClipboard() {
      copyToClipboard(this.traceId);

      this.showCompletedCopyTraceIdToast();
    },

    showCompletedCopyTraceIdToast() {
      this.$toast.update(this.toastId, {
        content: i18n.t(
          'GLOBAL.TOASTS.ERROR.SERVER_ERROR.TOASTS.TRACE_ID_COPY_COMPLETED'
        ),
        options: {
          type: TYPE.SUCCESS,
          timeout: 1000
        }
      });
    }
  }
};
</script>

<style lang="scss" scoped>
.server-error-toast {
  $self: &;

  &__field {
    $field: &;

    display: flex;
    align-items: center;

    &--copyable {
      #{$field} {
        &-value {
          color: #e6e6e6;
          cursor: copy;
          transition: color 0.2s cubic-bezier(0.4, 0, 0.2, 1);

          &:hover {
            color: #f2f2f2;
          }
        }
      }
    }

    &-value {
      font-size: 14px;
      line-height: 14px;
    }

    &-action {
      margin-left: 4px;
      color: #e6e6e6;
      cursor: pointer;
      transition: color 0.2s cubic-bezier(0.4, 0, 0.2, 1);

      &:hover {
        color: #f2f2f2;
      }

      &-icon {
        font-size: 18px;
      }
    }
  }
}
</style>
