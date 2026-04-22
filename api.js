import axios from 'axios';
import createAuthRefreshInterceptor from 'axios-auth-refresh';

import Vue from 'vue';

import router from '@/router/';
import store from '@/store/';

import i18n from '@/plugins/i18n';

import localStorageService from '@/utils/services/localStorage.service';

import merge from 'lodash/merge';

import serializeRequestPayload from '@/utils/helpers/serializeRequestPayload';

import userErrorsService from '@/utils/services/user/errors.service';

import qs from 'qs';
import { format } from 'date-fns';

const backendAddress = process.env.VUE_APP_BACKEND_ADDRESS;
const mockBackendAddress =
  'https://virtserver.swaggerhub.com/starfish-api/StarfishAPI/1.0.1';

const methods = ['get', 'post', 'patch', 'delete', 'put'];

class Client {
  static instance;

  constructor() {
    if (Client.instance) return Client.instance;

    this.api = axios.create({
      withCredentials: process.env.NODE_ENV === 'production',
      transformRequest: [
        data =>
          typeof data === 'object' ? JSON.stringify(serializeRequestPayload(data)) : data
      ],
      paramsSerializer(params) {
        return qs.stringify(params, {
          skipNulls: true,
          arrayFormat: 'comma',
          serializeDate: d => format(d, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx") // ISO 8601 in local timezone
        });
      }
    });

    createAuthRefreshInterceptor(this.api, async () => {
      localStorageService.clearIsLoggedIn();

      localStorageService.clearAccessToken();

      try {
        console.info('[AUTH]: Access-token is invalid or expired.');
        console.info('[AUTH]: Refreshing Access-token via Refresh-token.');

        const authType = localStorageService.getAuthType();

        if (
          process.env.NODE_ENV !== 'production' ||
          process.env.VUE_APP_AUTH_METHOD === 'localStorage' ||
          authType === 'saml'
        ) {
          const refreshToken = localStorageService.getRefreshToken();

          await store.dispatch('auth/refreshToken', refreshToken);
        } else await store.dispatch('auth/refreshToken');

        return Promise.resolve();
      } catch (error) {
        store.dispatch(
          'api/cancelPendingRequests',
          '[AUTH]: Refresh-token is invalid or expired.'
        );

        Vue.$toast.error(i18n.t('GLOBAL.TOASTS.ERROR.AUTH_REQUIRED'));

        store.dispatch('auth/logout').then(() => {
          console.error('[AUTH]: Refresh-token is invalid or expired.');

          const authType = localStorageService.getAuthType();

          localStorageService.clearAuthType();

          if (authType === 'saml') {
            const { VUE_APP_SAML_LOGOUT_URL: samlLogoutUrl } = process.env;

            if (samlLogoutUrl) {
              window.open(samlLogoutUrl, '_self');

              return;
            }
          }

          if (authType === 'jwt') {
            const { VUE_APP_JWT_REFRESH_URL: jwtRefreshUrl } = process.env;

            if (jwtRefreshUrl) {
              window.open(jwtRefreshUrl, '_self');

              return;
            }
          }

          console.info('[AUTH]: Redirecting to app login page.');

          router.replace({
            name: 'auth.login',
            query: { redirect: router.currentRoute.fullPath }
          });

          return Promise.reject(error);
        });
      }
    });

    this.pathConfig = {
      backendAddress,
      mockBackendAddress
    };

    this.defaultConfig = {
      timeout: 20000,
      baseURL: this.pathConfig.backendAddress,
      headers: {
        Accept: 'application/json;charset=UTF-8',
        'Accept-Language': 'ru-RU',
        'Content-Type': 'application/json'
      }
    };

    methods.forEach(method => {
      this[method] = (path, data, config) => {
        const resultConfig = merge({}, this.defaultConfig, config);

        const resultApi =
          method === 'get' ||
          method === 'head' ||
          method === 'options' ||
          method === 'delete'
            ? this.api[method](path, { ...resultConfig, data: {} })
            : this.api[method](path, data, resultConfig);

        return resultApi;
      };
    });

    this.api.interceptors.request.use(
      config => {
        const authType = localStorageService.getAuthType();

        if (
          process.env.NODE_ENV !== 'production' ||
          process.env.VUE_APP_AUTH_METHOD === 'localStorage' ||
          authType === 'saml'
        )
          if (!config.withoutAccessToken) {
            const accessToken = localStorageService.getAccessToken();

            if (accessToken) config.headers.Authorization = accessToken;
          }

        const source = axios.CancelToken.source();
        config.cancelToken = source.token;
        store.commit('api/addCancelTokens', source);

        return config;
      },
      error => Promise.reject(error)
    );

    this.api.interceptors.response.use(null, error => {
      if (userErrorsService.checkUserDeactivatedError(error)) {
        userErrorsService.handleUserDeactivatedError(error);
      }

      return Promise.reject(error);
    });

    Client.instance = this;
  }
}

export default new Client();
