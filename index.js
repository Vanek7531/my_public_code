import Vue from 'vue';
import api from '@/api';

import ServerErrorToast from '@/components/GLOBAL/ServerErrorToast';

import online from './modules/online';
import sso from './modules/sso';

const state = {
  info: {},
  isLoading: false,

  list: [],
  listIsLoading: false
};

const getters = {
  userName: state =>
    `${state.info.lastName ? `${state.info.lastName} ` : ''}${
      state.info.firstName ? ` ${state.info.firstName} ` : ''
    }${state.info.middleName || ''}` || state.info.login,
  getFirstWarehouse: state => state.info?.warehouses?.[0],

  userHasGroup: state => groupId => !!state.info.groups.includes(groupId),

  userIsCaller: (_, getters) => getters.userHasGroup('callcenter'),
  userIsCallerSupervisor: (_, getters) => getters.userHasGroup('callcenter_supervisor'),
  userIsOperator: (_, getters) => getters.userHasGroup('operator'),
  userIsSmsOperator: (_, getters) => getters.userHasGroup('operator_sms'),
  userIsEmailOperator: (_, getters) => getters.userHasGroup('operator_email'),

  userIsSupervisor: (_, getters) => getters.userHasGroup('supervisor'),
  userIsManager: (_, getters) => getters.userHasGroup('manager'),
  userIsSupport: (_, getters) => getters.userHasGroup('support'),
  userIsRetail: (_, getters) => getters.userHasGroup('retail'),
  userIsStoreManager: (_, getters) => getters.userHasGroup('store_manager'),

  userIsAdmin: state => state.info.role === 'ADMIN' || state.info.role === 'OWNER',
  userIsGuest: state => state.info.role === 'GUEST',

  isUserDashboard: state => dashboardId => state.info.dashboards.includes(dashboardId),

  getUserFromList: state => userId => state.list.find(user => user.userId === userId)
};

const actions = {
  async getInfo({ commit }) {
    commit('setLoading', true);

    try {
      const resp = await api.get('/v1/user/info');

      const { data: userInfo } = resp;

      commit('setInfo', userInfo);

      return resp;
    } catch (error) {
      if (error.response?.status !== 401) {
        const traceId = error?.response?.headers['trace-id'];

        Vue.$toast.error({
          component: ServerErrorToast,
          props: {
            showTraceId: true,
            traceId: traceId
          }
        });
      }

      return Promise.reject(error);
    } finally {
      commit('setLoading', false);
    }
  },

  async getList({ commit }) {
    commit('setListIsLoading', true);

    try {
      const resp = await api.get('/v1/user/find');

      const { data: users } = resp;

      commit('setList', users);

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
    } finally {
      commit('setListIsLoading', false);
    }
  },

  async findUser(_context, params) {
    try {
      return await api.get('/v1/user/find', null, { params });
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

  async update(_context, payload) {
    try {
      const resp = await api.post('/v1/user/update', payload);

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

  async getUserQrCode(_context, userId) {
    try {
      const response = await api.get(`/v1/auth/qr/`, null, {
        params: {
          userId
        },
        responseType: 'blob'
      });

      return response;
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
  }
};

const mutations = {
  setInfo: (state, userInfo) => {
    Vue.set(state, 'info', userInfo);
  },
  setLoading: (state, isLoading) => {
    Vue.set(state, 'isLoading', isLoading);
  },

  setList: (state, users) => {
    Vue.set(state, 'list', users);
  },
  setListIsLoading: (state, listIsLoading) => {
    Vue.set(state, 'listIsLoading', listIsLoading);
  }
};

const modules = {
  online,
  sso
};

export default {
  namespaced: true,

  state,
  getters,
  actions,
  mutations,
  modules
};
