import { computed } from 'vue'
import { CourseInt, TopicInt } from '../interfaces/useCourseInterfaces'
import {
    userLocalProgressCourse,
    userLocalProgressTopic,
    userLocalProgressQuestion,
} from '~/interfaces/appoloInterfaces'
import { inArray, percent, sumArray, UnionArrays } from '~/helpers'
import { currentPage, currentTopic, lection } from './useLearning'
import { statusAnswerType, statusQuestionType } from './types'
import {
    addLocalStateUserProgressLection,
    addLocalStateUserProgressPage,
    getLocalStateUserProgress,
} from './useProgressRest'
import { course } from './useCourse'
import { isCoursesQuestions } from './useTest'
import { isRussian } from './useApp'

/** весь прогресс */
export const progress = computed(() => {
    const temp = getLocalStateUserProgress()
    if (Object.keys(temp).length === 0) return null
    return temp
})

/** прогресс курса */
export const progressByCourseId = (
    courseId: number | null
): userLocalProgressCourse | null => {
    if (courseId === null || !progress.value) return null
    return Object.prototype.hasOwnProperty.call(progress.value, courseId)
        ? progress.value[courseId]
        : null
}

/** посчитанный прогресс пользователя по курсу цифры  */
export const countedProgressCourse = (
    course: CourseInt | null
): {
    topicProgress: number
    questionProgress: number
    bookProgress: number
    chapterProgress: number
    lectionProgress: number
} => {
    // значит не загружен еще прогресс пользователя
    let result = {
        topicProgress: -1,
        questionProgress: -1,
        bookProgress: -1,
        chapterProgress: -1,
        lectionProgress: -1,
    }
    if (course === null) return result
    // теперь берем информацию из прогресса
    const pCourse: userLocalProgressCourse | null = progressByCourseId(
        course.id
    )

    if (pCourse === null) return result

    type keys = 'topicIds' | 'bookIds' | 'questionIds'

    const inTemp = (key: keys): number[] | undefined => {
        if (course[key] === undefined) return []
        if (Object.prototype.hasOwnProperty.call(course, key)) {
            return course[key]
        }
    }

    const progressBy = (key: keys): number => {
        if (pCourse === null) return 0
        if (pCourse[key] === undefined || pCourse[key] === null) return 0
        if (pCourse[key].length === 0) return 0
        if (pCourse[key].length > 0) {
            const temp = inTemp(key) || []
            // для начала уникальные данные
            return pCourse[key].filter((id: number) => temp.includes(id)).length
        }
        return 0
    }

    const pCh = () => {
        if (course.topics !== undefined) {
            const allChapterIdsCourse = course.topics
                .map((topic: TopicInt) => {
                    topic.chapterIds
                })
                .flat()
            const pChapterIds = Object.values(pCourse.topics)
                .map((topic: userLocalProgressTopic) => {
                    topic.chapterIds
                })
                .flat()
            if (pChapterIds.length === 0 || allChapterIdsCourse.length === 0)
                return 0
            return pChapterIds.filter((id) => allChapterIdsCourse.includes(id))
                .length
        } else return -1
    }

    const pL = (): number => {
        if (
            course.topics !== undefined &&
            Object.values(course.topics).length > 0
        ) {
            const allIdsCourse = course.topics
                .map((topic) => topic.lectionIds)
                .flat()

            const pLIds: number[] = Object.values(pCourse.topics)
                .map((topic: userLocalProgressTopic) => topic.lectionIds)
                .flat()

            if (pLIds.length === 0 || allIdsCourse.length === 0) return 0

            return pLIds.filter((id: number) => allIdsCourse.includes(id))
                .length
        } else return -1
    }

    const pQ = (): number => {
        if (
            course.topics !== undefined &&
            Object.values(course.topics).length > 0
        ) {
            const allIdsCourse = course.topics
                .map((topic) => topic.questionIds)
                .flat()

            const qLIds: any = Object.values(pCourse.topics)
                .map((topic: userLocalProgressTopic) => topic.questions)
                .flat()

            let qLIdsSum = 0
            for (let i = 0; i < qLIds.length; i++) {
                qLIdsSum += Object.keys(qLIds[i]).length
            }
            if (qLIds.length === 0 || allIdsCourse.length === 0) return 0
            return qLIdsSum
        } else return -1
    }

    result.topicProgress = progressBy('topicIds')
    result.bookProgress = progressBy('bookIds')
    result.questionProgress = progressBy('questionIds')
    if (
        pCourse.topics === undefined ||
        Object.values(pCourse.topics).length === 0
    )
        return result
    // result.questionProgress = pQ()
    result.chapterProgress = pCh()
    result.lectionProgress = pL()
    return result
}

interface countedProgressTopicInt {
    questionsCount: number
    chaptersCount: number
    lectionsCount: number
}

/** прогресс темы определенной */
export const progressTopicById = (
    topic: TopicInt
): userLocalProgressTopic | null => {
    const pCourse: userLocalProgressCourse | null = progressByCourseId(
        topic.courseId
    )
    if (pCourse === null) return null

    return Object.prototype.hasOwnProperty.call(pCourse.topics, topic.id)
        ? pCourse.topics[topic.id]
        : null
}
/** прогесс текущей темы */
export const progressTopic = computed((): userLocalProgressTopic | null => {
    const topic = currentTopic.value
    if (topic === null) return null
    return progressTopicById(topic)
})

/** прогресс пользователя по теме */
export const countedProgressTopic = (
    topic: TopicInt
): countedProgressTopicInt => {
    const result = {
        questionsCount: -1,
        chaptersCount: -1,
        lectionsCount: -1,
    }

    const pTopic: userLocalProgressTopic | null = progressTopicById(topic)

    if (pTopic === null) return result

    const pQ = () => {
        const pCourse = progressByCourseId(pTopic.courseId)
        if (
            topic.questionIds === undefined ||
            topic.questionIds.length === 0 ||
            pCourse === null
        )
            return 0
        if (
            Object.keys(pTopic.questions).length === 0 &&
            pCourse.questionIds.length === 0
        )
            return 0

        return topic.questionIds.filter((el) =>
            pCourse.questionIds.includes(el)
        ).length

        // return (
        //     (pTopic.questions[itemId] &&
        //         pTopic.questions[itemId].status === 'correct') ||
        //     (pCourse !== null && pCourse.questionIds.includes(itemId))
        // )
    }
    const pL = () => {
        if (pTopic.lectionIds.length === 0) return 0
        if (topic.lectionIds === undefined || topic.lectionIds.length === 0)
            return 0
        return UnionArrays(pTopic.lectionIds, topic.lectionIds).length
    }

    const pCh = () => {
        if (pTopic.chapterIds.length === 0) return 0
        if (topic.chapterIds === undefined || topic.chapterIds.length === 0)
            return 0
        return UnionArrays(pTopic.chapterIds, topic.chapterIds).length
    }

    // console.log(' pQ()	', pQ())
    return {
        questionsCount: pQ(),
        chaptersCount: pCh(),
        lectionsCount: pL(),
    }
}

export const textForUser = (progress: number): string => {
    if (progress > 50)
        return isRussian.value == true ? 'так держать' : 'well done'
    return isRussian.value == true ? 'продолжайте изучение' : 'keep studying'
}
/** процент изучения курса */
export const percentCountedProgressCourse = (course: CourseInt) => {
    if (course === null) return -1

    // (course.topicIds ? course.topicIds.length : 0) +
    // (course.bookIds ? course.bookIds.length : 0) +
    const sto =
        (course.questionIds ? course.questionIds.length : 0) +
        (course.topics
            ? course.topics.flatMap((el) => el.lectionIds).length
            : 0)

    const temp = countedProgressCourse(course)

    const val = temp.questionProgress + temp.lectionProgress
    if (val > sto) return 100

    return percent(val, sto)
}

/** процент изучения темы */
export const percentCountedProgressTopicWithoutBook = (topic: TopicInt) => {
    if (!topic.lectionIds || !topic.questionIds) return 0

    const sto = topic.lectionIds.length + topic.questionIds.length

    const temp = countedProgressTopic(topic)

    const val: number = sumArray([temp.lectionsCount, temp.questionsCount])
    if (val < 0) return 0

    return percent(val, sto)
}

/** процент изучения темы */
export const percentCountedProgressTopic = (topic: TopicInt) => {
    if (!topic.lectionIds || !topic.chapterIds || !topic.questionIds) return 0

    const sto =
        topic.lectionIds.length +
        topic.chapterIds.length +
        topic.questionIds.length

    const val: number = sumArray(Object.values(countedProgressTopic(topic)))
    if (val < 0) return 0

    return percent(val, sto)
}

/** считаем количество отвеченных вопросов или страниц */
export const countedProgressSteps = (items: any) => {
    const pTopic = progressTopic.value
    if (pTopic === null) return 0

    // отвечен ли вопрос или пройдена страница
    const userProgressItem = (item: any): boolean => {
        const itemId = item.id
        // выбираем по теме
        const pCourse = progressByCourseId(pTopic.courseId)
        if (item.__typename === 'Question')
            if (isCoursesQuestions.value) {
                if (pCourse) {
                    return pCourse.questionIds.includes(itemId)
                }
            } else
                return (
                    (pTopic.questions[itemId] &&
                        pTopic.questions[itemId].status === 'correct') ||
                    (pCourse !== null && pCourse.questionIds.includes(itemId))
                )
        else if (item.id === 0) {
            if (lection.value) {
                return pTopic.lectionIds.includes(lection.value.id)
            }
            return false
        }
        return pTopic.pageIds === undefined
            ? false
            : inArray(pTopic.pageIds, itemId)
    }

    return items.filter((el: any) => userProgressItem(el) === true).length
}

export const progressQuestionInCourse = (
    questionId: number,
    courseId: number
): statusQuestionType => {
    const pCourse = progressByCourseId(courseId)
    if (pCourse !== null) {
        if (pCourse.questionIds.includes(questionId)) {
            return 'correct'
        } else {
            if (
                pCourse.questions &&
                pCourse.questions &&
                pCourse.questions[questionId]
            ) {
                return pCourse.questions[questionId].status
            }
        }
    }
    return 'none'
}

//  Статус вопроса из прогресса
export const progressQuestion = (questionId: number): statusQuestionType => {
    const pTopic = progressTopic.value

    let status: statusQuestionType = 'none'

    if (pTopic !== null && pTopic.questions) {
        const elem = pTopic.questions[questionId]

        if (elem !== undefined) {
            if (['correct', 'error', 'none'].includes(elem.status))
                return elem.status
        }
    }
    if (status === 'none' && isCoursesQuestions.value && course.value) {
        status = progressQuestionInCourse(questionId, course.value.id)
    }

    return status
}

export const progressAnswer = (id: number, answerId: any): statusAnswerType => {
    const pTopic = progressTopic.value

    if (pTopic === null || pTopic.answers === undefined) {
        return 'none'
    }
    // if (
    //     pTopic.answers[answerId] === undefined ||
    //     pTopic.answers[answerId] === 'none'
    // )
    // return 'unActive'

    if (pTopic.answers[id] === 'correct' || pTopic.answers[id] === 'error') {
        if (answerId) {
            if (typeof answerId === 'object') {
                return Object.values(answerId).includes(id)
                    ? 'select-error'
                    : 'error'
            } else {
                return answerId === id ? 'select-error' : 'error'
            }
        }
        return pTopic.answers[id]
    }
    return 'unActive'
}

// добавляем прогресс пользователя по странице
export const addProgressLearning = () => {
    if (currentTopic.value == null) return
    // проверяем есть ли страница
    if (currentPage.value && currentPage.value.pageId > 0 && lection.value) {
        addLocalStateUserProgressPage(
            currentPage.value.pageId,
            lection.value.id
        )
    } else {
        // нет никакой страницы добавляем лекцию
        if (lection.value && lection.value.id > 0) {
            addLocalStateUserProgressLection(lection.value.id)
        }
    }
}
