import { computed, ComputedRef, Ref, ref, watch } from 'vue'
import { COURSE_QUERY } from '~/graphql/queries/course.query'
import { GET_TOPICS_QUERY } from '~/graphql/queries/topic.query'
import {
    checkObj,
    dateLessDate,
    declOfNum,
    formatDate,
    inArray,
} from '~/helpers'
import {
    CourseInt,
    LectionInt,
    TopicInt,
} from '~/interfaces/useCourseInterfaces'
import { UserStatusCourseInt } from '~/interfaces/useUserInterfaces'
import { useQueryApollo, useRouteParams } from './helper'
import { goToStudyUrl, isRussian, isVistavka, search } from './useApp'
import { currentUser } from './useMain'
import { openDialog } from './useExam'
import {
    countedProgressCourse,
    countedProgressTopic,
    percentCountedProgressCourse,
    percentCountedProgressTopic,
    progress,
    progressByCourseId,
    progressTopicById,
} from './useProgress'

import { loadProgressCourse } from './useProgressRest'
import { isCoursesQuestions } from './useTest'

import {
    goToExam,
    loadUserCourseStatus,
    loadUserInfo,
    userError,
} from './useUser'
import { topicsWithPresenattionIds } from './useStudy'

export const useCourseLoad = async () => {
    const courseId = useRouteParams('courseId')
    if (courseId === 0) return []
    return await useQueryApollo(COURSE_QUERY, { courseId }, 'getCourse')
}

export const course = ref<CourseInt | null>(null)
export const studentId = computed(() => {
    return userStatus.value ? userStatus.value.studentId : 0
})

const additionalLoaded = ref(false)

const urlToStudy = computed(() => {
    if (course.value === null) return ''
    const pCourse = progressByCourseId(course.value.id)
    if (pCourse === null) return ''
    return getContinueLinkToStudy(course.value)
})

const userStatus: Ref<UserStatusCourseInt | null> = ref(null)

/** процент прогресса пользователя по курсу в карточке курса вверху */
export const percentProgressCourse = computed(() => {
    if (course.value === null) return -1
    if (progress.value === null) return -1
    return percentCountedProgressCourse(course.value)
})

const fullLoad = computed(() => {
    if (
        checkObj(course.value) &&
        checkObj(userStatus.value) &&
        progress.value !== null
    )
        return true
    return false
})

const loadComplete = computed(() => {
    return !(course.value === null)
})

/** загрузка тем курса */
export const loadTopicsToCourse = async (): Promise<void> => {
    if (course.value === null || course.value.topics === undefined) return
    let topics = [...course.value.topics]
    let lectionIds: number[] = []

    const res = await useQueryApollo(
        GET_TOPICS_QUERY,
        {
            courseId: course.value.id,
        },
        'getTopics'
    )

    res.forEach(
        (topic: {
            id: number
            lectionIdsFromBase: number[]
            chapterIdsFromBase: number[]
            questionIdsFromBase: number[]
        }) => {
            const ind = topics.findIndex((t) => t.id === topic.id)
            if (ind === -1) return
            let temp: TopicInt = { ...topics[ind] }
            temp.lectionIds = topic.lectionIdsFromBase
            temp.questionIds = topic.questionIdsFromBase
            temp.chapterIds = topic.chapterIdsFromBase
            lectionIds = [...lectionIds, ...temp.lectionIds]
            topics[ind] = temp
        }
    )

    let newCourse = { ...course.value }
    // newCourse.questionCount = [...new Set(questionIds.flat())].length
    newCourse.topics = topics
    course.value = newCourse
}

// грузим весь курс
export const allLoadCourse = async (): Promise<void> => {
    course.value = await useCourseLoad()
    if (course.value === null || course.value.topics === undefined) {
        userError.value = isRussian.value
            ? 'У вас нет прав на просмотр курса'
            : 'You dont have avalable course'
        return
    }
    // await loadTopicsToCourse()
    // грузим прогресс пользователя
    const courseId = course.value !== null ? course.value.id : 0
    userStatus.value = await loadUserCourseStatus(courseId)
    currentUser.value = await loadUserInfo()
}

const courseName = computed(() => {
    if (!loadComplete.value) return ''
    if (course.value === null) return ''
    if (Object.prototype.hasOwnProperty.call(course.value, 'name'))
        return course.value.name
})

const isSearch = (value: string): boolean => {
    const searchText = search.value.toLowerCase()
    return value.toString().toLowerCase().indexOf(searchText) !== -1
}

export const topics = computed(() => {
    if (
        loadComplete.value &&
        course.value &&
        additionalLoaded.value &&
        course.value.topics
    ) {
        let t = course.value.topics
        if (
            search.value &&
            search.value.length > 0 &&
            course.value.topics !== null
        ) {
            return t.filter((el) => isSearch(el.name))
        }
        t = t.map((el) => el).sort((a, b) => a.order - b.order)

        return t
    }
    return []
})

export const courseTopicsCount = computed(() =>
    topics.value ? topics.value.length : 0
)

export const useCourseInfoAttestation = () => {
    const load = computed(() => {
        return checkObj(course.value)
    })
    // данные в блок экзамена
    interface dateExamInt {
        type: string
        date: string | null
        disableExamBtn: boolean
    }

    const dataExam: ComputedRef<null | dateExamInt> = computed(() => {
        if (userStatus.value === null) return null

        let type = 'none'

        const result = () => {
            if (userStatus.value === null) return null
            let text: { [key: string]: string } = {}
            return {
                disableExamBtn:
                    userStatus.value.dateExam === null
                        ? true
                        : type === 'failed' &&
                          !dateLessDate(userStatus.value.dateExam[1])
                        ? false
                        : type === 'success'
                        ? false
                        : true,
                type,
                date:
                    type === 'none' ||
                    userStatus.value === null ||
                    userStatus.value.dateExam === null
                        ? null
                        : userStatus.value?.dateExam[0] ===
                          userStatus.value?.dateExam[1]
                        ? `${formatDate(userStatus.value.dateExam[1])}`
                        : `${formatDate(
                              userStatus.value.dateExam[0]
                          )} - ${formatDate(userStatus.value.dateExam[1])}`,
            }
        }
        // дата аттестации назначена
        if (userStatus.value.dateExam) {
            // дата аттестации меньше чем сегодня
            // просрочено
            type = dateLessDate(userStatus.value.dateExam[1])
                ? 'deadline'
                : 'success'
        }

        if (userStatus.value.dateExam) {
            type = dateLessDate(userStatus.value.dateExam[0])
                ? 'success'
                : new Date().toISOString().split('T')[0] ===
                  userStatus.value.dateExam[0]
                ? 'success'
                : 'await'
        }

        if (userStatus.value.status && userStatus.value.dateExam) {
            type =
                userStatus.value.status === 'failed'
                    ? 'failed'
                    : userStatus.value.status === 'passed'
                    ? 'passed'
                    : userStatus.value.status === 'overdue'
                    ? 'deadline'
                    : (type = dateLessDate(userStatus.value.dateExam[0])
                          ? 'success'
                          : new Date().toISOString().split('T')[0] ===
                            userStatus.value.dateExam[0]
                          ? 'success'
                          : 'await')
        }

        return result()
    })

    const availableExam: ComputedRef<boolean> = computed(() => {
        return true
    })

    // допуск(consent) к обучению
    const consentToStudy = computed(() => {
        if (percentProgressCourse.value === 0) return false
        return true
    })

    const goToStudy = () => {
        goToStudyUrl(urlToStudy.value)
    }

    const goToExamCourse = () => {
        if (course.value !== null) {
            if (
                openDialog.value === true ||
                isCoursesQuestions.value === true
            ) {
                openDialog.value = false
                isCoursesQuestions.value = false
                goToExam(course.value.id)
            } else {
                goToExam(course.value.id)
            }
        }
    }

    //вопросы только из темы если больше 80% то тру
    const checkQuestionProgress = computed(() => {
        if (course.value === null || course.value === undefined) return false

        // if (process.env.NODE_ENV === 'development') return false
        const privSaasId = Number(import.meta.env.VITE_SAAS_ID_PRIVIL)
        if (
            privSaasId &&
            currentUser.value &&
            currentUser.value.saasCompany &&
            currentUser.value.saasCompany.id === privSaasId
        )
            return true
        if (isVistavka.value)
            // для выставки
            return true
        // кол-во вопросов в курсе
        let courseQ = course.value.questionIds.length
        // кол-во пройденных вопросов
        let progressQ = progressByCourseId(course.value.id)

        if (courseQ === undefined || progressQ === null) return false

        if (courseQ <= 5) {
            return progressQ.questionIds.length === courseQ ? true : false
        } else {
            {
                return Math.trunc(courseQ * 0.8) <= progressQ.questionIds.length
                    ? true
                    : false
            }
        }
    })

    const urlExamResult = () => {
        if (course.value) return `/courses/${course.value.id}/examResult`
    }

    return {
        load,
        dataExam,
        goToStudy,
        course,
        checkQuestionProgress,
        goToExamCourse,
        urlExamResult,
    }
}

const contedPC = computed(() => countedProgressCourse(course.value))

export const progressBy = (
    key:
        | 'questionProgress'
        | 'bookProgress'
        | 'topicProgress'
        | 'lectionProgress',
    max: number
): number => {
    if (!checkObj(contedPC.value)) return 0
    let count = contedPC.value[key]
    if (count < 0) count = 0
    return max < count ? max : count
}
export const useCourseProgressCards = () => {
    const metrics = computed(() => countedCourseMetrics(course.value))

    const itemsOrd = computed(() => {
        let temp = {
            booksOrd: declOfNum(
                metrics.value.booksCount,
                isRussian.value === true ? 'документ' : 'document',
                isRussian.value === true ? 'документа' : 'documents',
                isRussian.value === true ? 'документов' : 'documents'
            ),
            questionsOrd: declOfNum(
                metrics.value.booksCount,
                isRussian.value === true ? 'вопрос' : 'document',
                isRussian.value === true ? 'вопроса' : 'documents',
                isRussian.value === true ? 'вопросов' : 'documents'
            ),
            topicsOrd: declOfNum(
                metrics.value.booksCount,
                isRussian.value === true ? 'тема' : 'topic',
                isRussian.value === true ? 'темы' : 'topics',
                isRussian.value === true ? 'тем' : 'topics'
            ),
            lectionsOrd: declOfNum(
                metrics.value.booksCount,
                isRussian.value === true ? 'лекция' : 'lection',
                isRussian.value === true ? 'лекции' : 'lections',
                isRussian.value === true ? 'лекций' : 'lections'
            ),
        }
        return temp
    })

    const load = computed(() => {
        return false
    })

    return {
        itemsOrd,
        course,
        fullLoad,
        progressBy,
        load,
        metrics,
    }
}

export const useCourseProgress = () => {
    const load = computed(() => {
        return userStatus.value !== null && progress.value !== -1
    })

    const post = computed(() => {
        if (userStatus.value === null) return ''
        if (load) return userStatus.value.positionExam
    })

    const initialAttestationStatus = ref(true)

    return {
        progressCourse: percentProgressCourse,
        post,
        load,
        initialAttestationStatus,
    }
}

export const useCourseCard = (topic: TopicInt) => {
    const progressAll = computed(() => {
        if (fullLoad.value && progressTopicById(topic))
            return percentCountedProgressTopic(topic)
        else return null
    })

    const progressTopic = computed(() => {
        if (course.value && progress.value) return countedProgressTopic(topic)
        else return null
    })

    const metrics = computed(() => {
        return countedTopicMetrics(topic)
    })

    const routInTopic = computed((): string => {
        if (topic.lectionIds && topic.lectionIds.length > 0) {
            return `/courses/${topic.courseId}/study/topics/${topic.id}`
        }
        if (topic.questionIds && topic.questionIds.length > 0) {
            return `/courses/${topic.courseId}/study/topics/${topic.id}/questions`
        }
        if (topicsWithPresenattionIds(topic.id)) return `/courses/${topic.courseId}/study/topics/${topic.id}/presentation`
        return ''
    })

    const getUnactiveClass = (): string => {
        return metrics.value.chaptersCount === 0 &&
            metrics.value.lectionsCount === 0 &&
            metrics.value.questionsCount === 0 &&
            !topicsWithPresenattionIds(topic.id)
            ? 'unactive'
            : ''
    }

    return {
        fullLoad,
        progressAll,
        progressTopic,
        metrics,
        routInTopic,
        getUnactiveClass,
    }
}

export const useCourseObserver = () => {
    const hasObserver = computed((): boolean => {
        if (userStatus.value === null) return false
        return (
            typeof userStatus.value === 'object' &&
            userStatus.value.hasOwnProperty('observer')
        )
    })

    const observer = computed(() => {
        if (hasObserver.value && userStatus.value !== null)
            return userStatus.value.observer
    })

    return {
        observer,
    }
}

export const useCourse = () => {
    const load = ref(false)
    additionalLoaded.value = false

    allLoadCourse().then(() => {
        additionalLoaded.value = true
    })

    watch(additionalLoaded, async (neVal) => {
        if (neVal) {
            if (course.value) {
                loadProgressCourse(course.value.id).then(() => {
                    load.value = true
                })
            }
        }
    })

    const initialExam: ComputedRef<boolean> = computed(() => {
        return !userStatus.value
            ? false
            : userStatus.value.inputExam && ['upcoming', 'today', 'soon'].includes(userStatus.value.status)
            ? true
            : false
    })

    const newBlockOpen = ref(true)

    const heightBlockAtCourseName = computed(() => {
        if (courseName.value) return courseName.value?.length > 350 ? 72 : 82
        return 72
    })

    return {
        initialExam,
        allLoadCourse,
        course,
        courseName,
        loadComplete,
        topics,
        load,
        newBlockOpen,
        currentUser,
        userError,
        heightBlockAtCourseName,
    }
}

function getContinueLinkToStudy(course: CourseInt) {
    if (course.topicIds.length <= 0) return ''
    let url = `/courses/${course.id}/study/`
    let lastTopicId: number | null = null
    let lastLectionId: number | null | undefined = null
    const topics = course.topics

    if (progress.value !== null && topics) {
        topics.forEach((t) => {
            if (lastTopicId !== null) return
            const pTopic = progressTopicById(t)
            // если не нашли что данная тема изучена
            if (pTopic === undefined) {
                lastTopicId = t.id
            } else {
                // ищем последнюю лекции
                if (t.lections !== undefined && t.lections.length > 0) {
                    const findLection = t.lections.find(
                        (lection: LectionInt) =>
                            pTopic &&
                            pTopic.lectionIds &&
                            !inArray(pTopic.lectionIds, lection.id)
                    )

                    if (findLection) lastLectionId = findLection.id
                    if (lastLectionId) {
                        lastTopicId = t.id
                    }
                } else {
                    if (t.lectionIds.length <= 0 && t.questionIds.length <= 0)
                        return
                    lastTopicId = t.id
                }
            }
        })
    } else {
        return url
    }

    url = `${url}topics/${lastTopicId || topics[0].id}/`

    if (lastLectionId) url = `${url}lections/${lastLectionId}/`
    return url
}

interface metricsCourse {
    topicsCount: number
    lectionsCount: number
    booksCount: number
    questionsCount: number
}

export const countedCourseMetrics = (
    course: CourseInt | null
): metricsCourse => {
    let result = {
        topicsCount: -1,
        lectionsCount: -1,
        booksCount: -1,
        questionsCount: -1,
    }

    if (course === null) return result

    const lectionCount = () => {
        if (course.lectionIds) return course.lectionIds.length
        if (course.topics === undefined) return 0
        return [
            ...new Set(
                course.topics.map((topic: TopicInt) => topic.lectionIds).flat()
            ),
        ].length
    }

    const bookCount = () => {
        if (course === null) return 0
        if (course.bookIds) return course.bookIds.length
        return 0
    }

    const questionCount = () => {
        if (course.questionIds) return course.questionIds.length
        return 0
    }

    const topicCount = () => {
        if (course.topicIds) return course.topicIds.length
        if (course.topics) return course.topics.length
        return 0
    }

    result.booksCount = bookCount()
    result.lectionsCount = lectionCount()
    result.questionsCount = questionCount()
    result.topicsCount = topicCount()
    return result
}

interface metricsTopic {
    lectionsCount: number
    chaptersCount: number
    questionsCount: number
}

export const countedTopicMetrics = (topic: TopicInt | null): metricsTopic => {
    const result = {
        lectionsCount: -1,
        chaptersCount: -1,
        questionsCount: -1,
    }

    if (topic === null) return result

    const lectionsCount = (): number => {
        if (topic.lectionIds) return topic.lectionIds.length
        if (topic.lections) return topic.lections.length
        return 0
    }

    const questionsCount = (): number => {
        if (topic.questionIds) return topic.questionIds.length
        if (topic.questions) return topic.questions.length
        return 0
    }

    const chaptersCount = (): number => {
        if (topic.chapterIds) return topic.chapterIds.length
        if (topic.chapters) return topic.chapters.length
        return 0
    }

    result.lectionsCount = lectionsCount()
    result.questionsCount = questionsCount()
    result.chaptersCount = chaptersCount()

    return result
}
