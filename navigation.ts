import { useScrollLock } from '~/composables/useScrollLock';

import { useNavigationNewBuildingStore } from '~/store';

import type { Maybe, NonresidentialCountByProject, RealEstateParameter, TotalFlats, NavigationSpecialOffer, NavigationProjectMapItem, ProjectBanner, OurProjectTagResponse, Media } from '#gql/default';

type ModalType = 'search' | 'projects' | 'new-buildings' | 'list-simple' | 'list-buttons' | null

export interface IProjectBannerCard {
    projectCode: string;
    tagList: OurProjectTagResponse[]
    images: Media[];
}

export const useNavigationStore = defineStore('navigation', () => {
    const { lock, unlock } = useScrollLock();

    const navigationNewBuildingStore = useNavigationNewBuildingStore();

    const activeModal = ref<ModalType>(null);
    const activeItemId = ref<string | number | null>(null);

    const selectedMapId = ref<string | null>(null);

    const filteredProjects = ref<Maybe<TotalFlats>[] | Maybe<NonresidentialCountByProject>[]>([]);
    const realEstateTypes = ref<Maybe<RealEstateParameter>[]>([]);
    const realEstateTypesProject = ref<Maybe<RealEstateParameter>[]>([]);

    const specialOffers = ref<Maybe<NavigationSpecialOffer>[]>([]);
    const projectBanner = ref<Maybe<ProjectBanner | null>>(null);
    const projectBannerCards = ref<IProjectBannerCard[]>([]);

    const project = ref<NavigationProjectMapItem | undefined>(undefined);

    const feedbackForm = reactive({
        isError: false,
        isSuccess: false,
    });

    const isProjectBannerLoading = ref<boolean>(false);

    const isSearchOpen = computed(() => activeModal.value === 'search');
    const isProjectsOpen = computed(() => activeModal.value === 'projects');
    const isNewBuildingsOpen = computed(() => activeModal.value === 'new-buildings');

    const isListSimpleOpen = (itemId?: string | number) => {
        if (itemId !== undefined) {
            return activeModal.value === 'list-simple' && activeItemId.value === itemId;
        }
        return activeModal.value === 'list-simple';
    };

    const isListButtonsOpen = (itemId?: string | number) => {
        if (itemId !== undefined) {
            return activeModal.value === 'list-buttons' && activeItemId.value === itemId;
        }
        return activeModal.value === 'list-buttons';
    };

    const resetNavigation = () => {
        project.value = undefined;
        projectBanner.value = null;
        selectedMapId.value = null;
        navigationNewBuildingStore.hideTabs = false;

        navigationNewBuildingStore.resetTabs();
    };

    const resetSelection = () => {
        const hasSelectedMapId = !!selectedMapId.value;
        if (!hasSelectedMapId) {
            return;
        }

        selectedMapId.value = null;
        project.value = undefined;
        projectBanner.value = null;
        navigationNewBuildingStore.hideTabs = false;

        navigationNewBuildingStore.resetTabs();
    };

    const openModal = (modal: ModalType, itemId?: string | number) => {
        activeModal.value = modal;
        activeItemId.value = itemId !== undefined ? itemId : null;
        lock();
    };

    const closeModal = () => {
        activeModal.value = null;
        activeItemId.value = null;
        unlock();
        resetNavigation();
    };

    const toggleModal = (modal: ModalType, itemId?: string | number) => {
        const isSameItem = activeModal.value === modal && (itemId === undefined || activeItemId.value === itemId);

        if (isSameItem) {
            activeModal.value = null;
            activeItemId.value = null;
            unlock();
        }
        else {
            activeModal.value = modal;
            activeItemId.value = itemId !== undefined ? itemId : null;
            lock();
        }

        project.value = undefined;
        resetNavigation();
    };

    const fetchProjectBanner = async (projectId: number) => {
        try {
            isProjectBannerLoading.value = true;

            const response = await GqlGetProjectBannerSite({ projectId });
            const data = response?.getProjectBannerSite;

            if (data?.id) {
                projectBanner.value = data;
            }
        }
        catch (error) {
            console.error(error);
        }
        finally {
            isProjectBannerLoading.value = false;
        }
    };

    const fetchSpecialOffers = async (regionId: number) => {
        try {
            const response = await GqlGetNavigationSpecialOffersSite({
                projectIds: [],
                regionIds: [ regionId ],
            });

            const data = response.getNavigationSpecialOffersSite || [];

            specialOffers.value = data;
        }
        catch (error) {
            console.error(error);
        }

    };

    return {
        activeModal,
        activeItemId,
        filteredProjects,
        realEstateTypes,
        specialOffers,
        projectBanner,
        projectBannerCards,
        project,
        isProjectBannerLoading,
        isSearchOpen,
        isProjectsOpen,
        isNewBuildingsOpen,
        realEstateTypesProject,
        selectedMapId,
        feedbackForm,
        isListSimpleOpen,
        isListButtonsOpen,
        openModal,
        closeModal,
        toggleModal,
        resetSelection,

        fetchProjectBanner,
        fetchSpecialOffers,
    };
});
