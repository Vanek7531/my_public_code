<template lang="pug">
sweet-modal(
  ref="confirmationModal"

  :width="width"
  :title="titleReady"
  :icon="iconReady"

  blocking
  hide-close-button

  @open="onOpen"
  @close="onClose"
)
  span.headline
    slot {{ confirmationTextReady }}

  template(
    v-if="!withoutActions"
    slot="button"
  )
    slot(
      name="actions"

      :reject="reject"
      :confirm="confirm"
    )
      slot(name="button")
        v-btn(
          text
          @click="reject"
        ).accent2.darken-3.text--white-ever {{ $t('SETTINGS.ACTIONS.NO') }}
        v-btn(
          text
          @click="confirm"
        ).accent.dark--text {{ $t('SETTINGS.ACTIONS.YES') }}
</template>

<script>
export default {
  data() {
    return {
      titleReady: null,
      iconReady: null,
      confirmationTextReady: '',

      promiseResolve: null,
      promiseReject: null
    };
  },

  props: {
    width: {
      type: [Number, String],
      default: 720
    },

    title: {
      type: String,
      default() {
        return this.$t('PAGES.UI.GENERAL.WARNING');
      }
    },

    icon: {
      type: String,
      default: 'warning'
    },

    confirmationText: {
      type: String,
      default() {
        return this.$t('PAGES.UI.GENERAL.ARE_YOU_SURE');
      }
    },

    withoutActions: {
      type: Boolean,
      default: false
    },

    withoutConfirmationOnEnter: {
      type: Boolean,
      required: false,
      default: false
    }
  },

  methods: {
    open(confirmationText, alertParams) {
      if (confirmationText) this.confirmationTextReady = confirmationText;

      if (alertParams) {
        if (alertParams?.title) this.titleReady = alertParams.title;
        if (alertParams?.icon) this.iconReady = alertParams.icon;
      }

      this.setPromise();

      this.$refs.confirmationModal.open();

      this.$emit('open');

      return this.promise;
    },
    setPromise() {
      this.promise = new Promise((resolve, reject) => {
        this.promiseResolve = resolve;
        this.promiseReject = reject;
      });
    },
    clearPromise() {
      this.promise = null;

      this.promiseResolve = null;
      this.promiseReject = null;
    },

    confirm() {
      this.promiseResolve();

      this.$refs.confirmationModal.close();
    },
    reject() {
      this.promiseReject();

      this.$refs.confirmationModal.close();
    },

    onOpen() {
      this.addDocumentEventListener();
    },
    onClose() {
      this.removeDocumentEventListener();

      this.$emit('close');

      this.clearPromise();
    },

    addDocumentEventListener() {
      document.addEventListener('keydown', this.documentEventListener);
    },
    removeDocumentEventListener() {
      document.removeEventListener('keydown', this.documentEventListener);
    },
    documentEventListener(e) {
      const { code } = e;

      if (code === 'Enter' && !this.withoutConfirmationOnEnter) {
        this.confirm();
      } else if (code === 'Escape') this.reject();
    }
  },

  watch: {
    title: {
      handler(title) {
        if (!title) return;

        this.titleReady = title;
      },
      immediate: true
    },

    icon: {
      handler(icon) {
        if (!icon) return;

        this.iconReady = icon;
      },
      immediate: true
    },

    confirmationText: {
      handler(confirmationText) {
        if (!confirmationText) return;

        this.confirmationTextReady = confirmationText;
      },
      immediate: true
    }
  }
};
</script>
