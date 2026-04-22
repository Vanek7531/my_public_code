import Vue from 'vue';
import router from '@/router/';
import api from '@/api';
import i18n from '@/plugins/i18n';
import vuetify from '@/plugins/vuetify';

import ServerErrorToast from '@/components/GLOBAL/ServerErrorToast';

import store from '@/store/';

import localStorageService from '@/utils/services/localStorage.service';

import { encode } from 'js-base64';

const state = {
  isLoggedIn: !!localStorageService.getIsLoggedIn()
};

const actions = {
  async login({ commit, dispatch }, { data: { login, password, remember } }) {
    try {
      if (
        process.env.NODE_ENV !== 'production' ||
        process.env.VUE_APP_AUTH_METHOD === 'localStorage'
      ) {
        const resp = await api.post(
          '/v1/auth',
          { remember },
          {
            headers: {
              Credentials: encode(`${login}:${password}`)
            }
          }
        );

        const {
          headers: { authorization: accessToken, ['refresh-token']: refreshToken }
        } = resp;

        commit('login', { accessToken, refreshToken });

        await dispatch('loginProcess');

        return resp;
      } else {
        const resp = await api.post(
          '/v1/auth/cookie',
          { remember },
          {
            headers: {
              Credentials: encode(`${login}:${password}`)
            }
          }
        );

        commit('login');

        await dispatch('loginProcess');

        return resp;
      }
    } catch (error) {
      return Promise.reject(error);
    }
  },

  async loginQrcode({ commit, dispatch }, { token }) {
    try {
      if (
        process.env.NODE_ENV !== 'production' ||
        process.env.VUE_APP_AUTH_METHOD === 'localStorage'
      ) {
        const resp = await api.post('/v1/auth', null, {
          headers: {
            'X-Login-QR-Code': token
          }
        });

        const {
          headers: { authorization: accessToken, ['refresh-token']: refreshToken }
        } = resp;

        commit('login', { accessToken, refreshToken });

        await dispatch('loginProcess');

        return resp;
      } else {
        const resp = await api.post('/v1/auth/cookie', null, {
          headers: {
            'X-Login-QR-Code': token
          }
        });

        commit('login');

        await dispatch('loginProcess');

        return resp;
      }
    } catch (error) {
      return Promise.reject(error);
    }
  },
  async loginProcess({ dispatch, rootState, rootGetters }) {
    try {
      await dispatch('user/getInfo', null, { root: true });

      const { tenantId } = rootState.user.info;

      // [CRUTCH]: remake for user.languageId
      if (tenantId === 'demo_eng') {
        vuetify.framework.lang.current = 'en';
        i18n.locale = 'en';
      } else {
        vuetify.framework.lang.current = 'ru';
        i18n.locale = 'ru';
      }

      await dispatch('dashboards/getList', null, { root: true });

      const { 'dashboards/userMainPage': userMainPage } = rootGetters;

      router.addRoutes([
        {
          path: '/',
          redirect: userMainPage
        }
      ]);

      dispatch('socket/connect', null, { root: true });
      dispatch('voximplant/connect', null, { root: true });

      dispatch('dashboards/getCounters', null, { root: true });

      dispatch('user/online/setInterval', null, { root: true });
    } catch (error) {
      return Promise.reject(error);
    }
  },

  async logout({ commit, dispatch }) {
    try {
      const authType = localStorageService.getAuthType();

      if (
        process.env.NODE_ENV === 'production' &&
        process.env.VUE_APP_AUTH_METHOD !== 'localStorage' &&
        authType !== 'saml'
      )
        await api.delete('/v1/auth/cookie');

      commit('logout');

      if (store?.cache?.clear) store.cache.clear();

      dispatch('socket/disconnect', null, { root: true });
      dispatch('voximplant/disconnect', null, { root: true });

      dispatch('user/online/clearInterval', null, { root: true });
    } catch (error) {
      const traceId = error?.response?.headers['trace-id'];

      Vue.$toast.error({
        component: ServerErrorToast,
        props: {
          showTraceId: true,
          traceId: traceId
        }
      });

      return Promise.reject(error);
    }
  },

  async refreshToken({ commit }, refreshToken) {
    try {
      const authType = localStorageService.getAuthType();

      if (
        process.env.NODE_ENV !== 'production' ||
        process.env.VUE_APP_AUTH_METHOD === 'localStorage' ||
        authType === 'saml'
      ) {
        const resp = await api.post('/v1/auth', null, {
          headers: {
            'Refresh-Token': refreshToken
          }
        });

        const {
          headers: { authorization: accessToken, ['refresh-token']: newRefreshToken }
        } = resp;

        commit('login', { accessToken, refreshToken: newRefreshToken });

        return resp;
      } else {
        const resp = await api.post('/v1/auth/cookie');

        commit('login');

        return resp;
      }
    } catch (error) {
      return Promise.reject(error);
    }
  },

  async confirmResetPassword(_context, { activeHex, payload }) {
    try {
      const resp = await api.put(`/v1/user/${activeHex}/password`, payload);

      return resp;
    } catch (error) {
      const traceId = error?.response?.headers['trace-id'];

      Vue.$toast.error({
        component: ServerErrorToast,
        props: {
          showTraceId: true,
          traceId: traceId
        }
      });

      return Promise.reject(error);
    }
  },

  async resetPassword(_context, payload) {
    try {
      const resp = await api.post('/v1/users/password/reset', payload);

      return resp;
    } catch (error) {
      return Promise.reject(error);
    }
  }
};

const mutations = {
  login(state, tokens) {
    localStorageService.setIsLoggedIn();

    if (tokens) {
      const { accessToken, refreshToken } = tokens;

      localStorageService.setTokens({ accessToken, refreshToken });
    }

    Vue.set(state, 'isLoggedIn', true);
  },

  logout(state) {
    localStorageService.clearIsLoggedIn();

    localStorageService.clearTokens();

    Vue.set(state, 'isLoggedIn', false);
  }
};

export default {
  namespaced: true,

  state,
  actions,
  mutations
};
