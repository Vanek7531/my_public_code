import type { ProjectPageBlockSettings } from '#gql/default';

export enum PageBlock {
    actions = 'actions',
    aboutCompany = 'aboutCompany',
    windowView = 'windowView',
    benefits = 'benefits',
    location = 'location',
    flats = 'flats',
    conditions = 'conditions',
    mortgageCalculator = 'mortgageCalculator',
    gallery = 'gallery',
    features = 'features',
    news = 'news',
    finishing = 'finishing',
    progress = 'progress',
    participants = 'participants',
    community = 'community',
    documents = 'documents',
    feedback = 'feedback',
    infrastructure = 'infrastructure',
    complexTypes = 'complexTypes',
    mortgageOffers = 'mortgageOffers',
    convenientTransparent = 'convenientTransparent',
    benefitsCommerce = 'benefitsCommerce',
    processCommerce = 'processCommerce',
    greatLocation = 'greatLocation',
    statistics = 'statistics',
    flatsBestInvestment = 'flatsBestInvestment',
    // Дополнительные блоки для landing page
    otherSelections = 'otherSelections',
    companyHistory = 'companyHistory',
    purchaseMethods = 'purchaseMethods',
    infrastructureMap = 'infrastructureMap',
    seoBlock = 'seoBlock',
    // Блоки облегчённой страницы ЖК (LIGHT)
    aboutProject = 'aboutProject',
    heroBlock = 'heroBlock',
}

export const TargetNames = {
    CONDITIONS: 'Условия покупки',
    CONSTRUCTION_PROGRESS: 'Ход строительства',
    MORTGAGE_CALCULATOR: 'Ипотечный калькулятор',
    FINISHING: 'Отделка',
    FEATURES: 'Особенности',
    INFRASTRUCTURE: 'Инфраструктура',
    MORTGAGE_OFFERS: 'Лучшие предложения по ипотеке',
};

export const targetNames = [
    TargetNames.CONDITIONS,
    TargetNames.CONSTRUCTION_PROGRESS,
    TargetNames.MORTGAGE_CALCULATOR,
    TargetNames.FINISHING,
    TargetNames.FEATURES,
    TargetNames.INFRASTRUCTURE,
    TargetNames.MORTGAGE_OFFERS,
];

export const pageBlockLabels = {
    [PageBlock.actions]: 'Акции',
    [PageBlock.aboutCompany]: 'О компании',
    [PageBlock.windowView]: 'Виды из окон',
    [PageBlock.benefits]: 'Преимущества',
    [PageBlock.location]: 'Расположение',
    [PageBlock.flats]: 'Квартиры',
    [PageBlock.conditions]: 'Условия покупки',
    [PageBlock.mortgageCalculator]: 'Ипотечный калькулятор',
    [PageBlock.gallery]: 'Галерея',
    [PageBlock.features]: 'Особенности',
    [PageBlock.news]: 'Новости',
    [PageBlock.finishing]: 'Отделка',
    [PageBlock.progress]: 'Ход строительства',
    [PageBlock.participants]: 'Участники проекта',
    [PageBlock.community]: 'Комьюнити',
    [PageBlock.documents]: 'Документы',
    [PageBlock.feedback]: 'ФОС',
    [PageBlock.infrastructure]: 'Инфраструктура',
    [PageBlock.statistics]: 'Статистика',
    [PageBlock.complexTypes]: 'Типовые планировки',
    [PageBlock.mortgageOffers]: 'Лучшие предложения по ипотеке',
    [PageBlock.convenientTransparent]: 'Кортрос - удобно и прозрачно',
    [PageBlock.benefitsCommerce]: 'В любом варианте выгодно',
    [PageBlock.processCommerce]: 'Сделка. Как происходит.',
    [PageBlock.greatLocation]: 'Отличное расположение, как и всегда',
    [PageBlock.flatsBestInvestment]: 'Квартиры – лучшие инвестиции',
    // Дополнительные блоки для landing page
    [PageBlock.otherSelections]: 'Другие подборки квартир',
    [PageBlock.companyHistory]: 'История компании',
    [PageBlock.purchaseMethods]: 'Способы покупки',
    [PageBlock.infrastructureMap]: 'Карта инфраструктуры',
    [PageBlock.seoBlock]: 'SEO Блок',
    // Блоки облегчённой страницы ЖК (LIGHT)
    [PageBlock.aboutProject]: 'О проекте',
    [PageBlock.heroBlock]: 'Хиро-блок',
};

// type PageBlockPositions = Record<PageBlock, number>;

export function usePageBlockPositions<TPageBlock extends string = PageBlock>(
    pageBlockPositionSettings: Ref<ProjectPageBlockSettings[] | undefined>,
    pageBlockLabelsList: Record<string, string> = pageBlockLabels,
) {
    const positionSettingsMap = computed(() => {
        if (!pageBlockPositionSettings.value) return [];

        return pageBlockPositionSettings.value
            .filter(block => block.viewOrder !== -1)
            .map((block) => {
                const pageBlock = (Object.entries(pageBlockLabelsList) as [TPageBlock, string][])
                    .find(([, label]) => label === block.name)?.[0];

                return {
                    ...block,
                    pageBlock,
                };
            })
            .filter((block): block is typeof block & {
                pageBlock: TPageBlock
            } => !!block.pageBlock);
    });

    const customBlocksPositionSettingsMap = computed<ProjectPageBlockSettings[]>(() => {
        if (!pageBlockPositionSettings.value) return [];

        return pageBlockPositionSettings.value
            .filter(block => block.viewOrder !== -1 && !block.isSystem);
    });

    const isPageBlockVisible = (block: TPageBlock) => {
        return positionSettingsMap.value.some(
            item => item.pageBlock === block,
        );
    };

    const getPageBlockPosition = (block: TPageBlock) => {
        const foundBlock = positionSettingsMap.value.find(
            item => item.pageBlock === block,
        );
        return foundBlock ? foundBlock.viewOrder : 0;
    };

    const pageBlocks = computed(() =>
        positionSettingsMap.value.map(item => item.pageBlock),
    );

    const visiblePageBlocks = computed(() => pageBlocks.value.filter(isPageBlockVisible));

    function getPageBlockLabel(pageBlock: TPageBlock) {
        return pageBlockLabelsList[pageBlock];
    }

    return {
        pageBlocks,
        visiblePageBlocks,
        getPageBlockLabel,
        customBlocksPositionSettingsMap,

        isPageBlockVisible,
        getPageBlockPosition,
    };
}
