import { useAuthStore } from '@admin/store';

import { useAdminForm } from '@admin/composables/useAdminForm';

import type { Messages } from '~/types';
import type { IGqlErrors } from '~/types/gql-error';

import type { Pinia } from 'pinia';

/**
 * Опции для GraphQL запроса
 */
export interface GqlRequestOptions extends Partial<Messages> {
    /**
     * Показывать ли ошибки в консоли (по умолчанию true)
     */
    logError?: boolean;

    /**
     * Выбрасывать ли ошибку при неудаче (по умолчанию true)
     */
    throwOnError?: boolean;

    /**
     * Попытаться обновить токен при ошибке авторизации (по умолчанию true)
     */
    retryOnAuthError?: boolean;

    /**
     * Вызов происходит из Админки
     */
    isAdmin?: boolean;

    /**
     * Отображать ли уведомление об успешном вызове
     */
    showSuccessMessage?: boolean;

    /**
     * Заголовки запроса
     */
    requestHeaders?: Record<string, any>;

    /**
     * Запрос без параметров
     */
    withoutParams?: boolean;

    /**
     * Колбэк по завершению вызова
     */
    finallyCallback?: (isSuccess: boolean) => void | Promise<void>;
}

/**
 * Единая точка входа для всех GraphQL запросов
 * Обеспечивает централизованную обработку ошибок, логирование и обновление токенов
 * 
 * @example
 * ```ts
 * const { execute } = useGqlRequest();
 * 
 * // Query
 * const data = await execute(GqlGetInstallmentConditionsByProjectId, { projectId: 1 });
 * 
 * // Mutation
 * await execute(GqlUpdateInstallmentCondition, { form: {...} });
 * ```
 */
export const useGqlRequest = () => {
    /**
     * Выполняет GraphQL запрос с централизованной обработкой ошибок
     */
    const execute = async <T extends (...args: any[]) => Promise<any>>(
        gqlFunction: T,
        params: Parameters<T>[0],
        options: GqlRequestOptions = {},
    ): Promise<ReturnType<T> | undefined> => {
        const {
            logError = true,
            throwOnError = true,
            retryOnAuthError = true,
            isAdmin = false,
            showSuccessMessage = false,
            withoutParams = false,
            requestHeaders,
            finallyCallback = () => { },
        } = options;

        const sendSuccessMessage = () => {
            if (showSuccessMessage && isAdmin) {
                const adminForm = useAdminForm();
                adminForm.sendMessage('success', options.messageSuccess);
            }
        };

        const sendErrorMessage = async (errorLogMessage: string, error: unknown, notLogError?: boolean) => {
            if (isAdmin) {
                const adminForm = useAdminForm();
                adminForm.sendMessage('error', options.messageError);
            }

            if (logError && !notLogError) {
                console.error(errorLogMessage, error);
            }

            finallyCallback(false);

            if (throwOnError) {
                throw new Error(errorLogMessage + error);
            }
        };

        try {
            const result = !withoutParams
                ? await (gqlFunction as any)(params, requestHeaders) // TypeScript не может корректно вывести тип для GqlSdkFuncs[T], поэтому используем any
                : await (gqlFunction as any)(requestHeaders);
            sendSuccessMessage();
            finallyCallback(true);
            return result;
        }
        catch (error: unknown) {
            // Обработка GraphQL ошибок
            if (error && typeof error === 'object' && 'gqlErrors' in error) {
                const gqlError = error as IGqlErrors;

                // Логирование ошибок
                if (logError) {
                    console.error('[GraphQL Error]', {
                        operation: gqlError.operationName,
                        errors: gqlError.gqlErrors,
                        statusCode: gqlError.statusCode,
                    });
                }

                const isAnonymousRoleError = gqlError.gqlErrors.some(e =>
                    e.message?.includes('No enum constant ru.kortros.api.data.user.User.Role.ROLE_ANONYMOUS'),
                );

                if (isAnonymousRoleError) {
                    return undefined;
                }

                const landingUrlNotUniqueError = gqlError.gqlErrors.find(e =>
                    e.extensions?.code === 'error.landing.page.url.not.unique.validation',
                );

                if (landingUrlNotUniqueError) {
                    finallyCallback(false);
                    if (throwOnError) {
                        throw error;
                    }
                    return undefined;
                }

                // Проверка на ошибки авторизации
                const hasAuthError = gqlError.gqlErrors.some(e =>
                    e.message?.includes('Access denied') ||
                    e.message?.includes('Unauthorized') ||
                    e.message?.includes('Token expired'),
                );

                if (hasAuthError && retryOnAuthError) {
                    const { $pinia } = useNuxtApp();
                    const authStore = useAuthStore($pinia as (Pinia | undefined));

                    // Попытка обновить токен (если мы в админке)
                    const route = useRoute();
                    if (route.path.startsWith('/admin/')) {
                        try {
                            await authStore.refreshToken();
                            // Повторная попытка запроса после обновления токена
                            try {
                                const retryResult = await (gqlFunction as any)(params, requestHeaders);
                                sendSuccessMessage();
                                finallyCallback(true);
                                return retryResult;
                            }
                            catch (retryError) {
                                // Если повторная попытка тоже не удалась, продолжаем обработку ошибки
                                await sendErrorMessage('[GraphQL Retry Error]', retryError);
                            }
                        }
                        catch (refreshError) {
                            await sendErrorMessage('[Token Refresh Error]', refreshError);
                            // Если обновление токена не удалось, перенаправляем на логин
                            await authStore.logout();
                        }
                    }
                }
                // Обработка прочих GraphQL-ошибок
                else {
                    await sendErrorMessage('[GraphQL Error]', {
                        operation: gqlError.operationName,
                        errors: gqlError.gqlErrors,
                        statusCode: gqlError.statusCode,
                    }, false);
                }
            }
            // Обработка обычных ошибок
            else {
                await sendErrorMessage('[Unknown Error]', error);
            }

            // Если throwOnError = false, возвращаем undefined
            return undefined;
        }
    };

    /**
     * Выполняет GraphQL запрос с централизованной обработкой ошибок и выводом уведомлений в Админке
     */
    const executeAdmin = <T extends (...args: any[]) => Promise<any>>(
        gqlFunction: T,
        params: Parameters<T>[0] = undefined,
        options: GqlRequestOptions = {},
    ): Promise<ReturnType<T> | undefined> => {
        return execute(gqlFunction, params ?? {}, {
            ...options,
            isAdmin: true,
            withoutParams: params === undefined,
            throwOnError: options?.throwOnError ?? false,
        });
    };

    return {
        execute,
        executeAdmin,
    };
};
