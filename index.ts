import {
    ApolloClient,
    InMemoryCache,
    ApolloLink,
    HttpLink,
    createHttpLink
} from '@apollo/client/core'
import { typeDefs } from './typeDefs'
import { LOCAL_STATE_QUERY } from '../graphql/queries/local.query'
import { changeLocalState, initLocalState } from '~/use/helper'
import { userLocalStateInt } from '~/use/interfaces'

const GRAPHQL_API_URL =
    process.env.NODE_ENV === 'development'
        ? 'http://localhost:2323/graphql/'
        : '/graphql/'

const GRAPHQL_API_FEEDBACK_URL =
    process.env.NODE_ENV === 'development'
        ? 'http://localhost:2323/graphql/'
        : '/graphql/'

const authMiddleware = () =>
    new ApolloLink((operation, forward) => {
        // add the authorization to the headers
        const authToken = localStorage.getItem('accessToken')
        // const domain = config.domain
        operation.setContext({
            headers: {
                Authorization: `Bearer ${authToken}`,
                // 'hypi-domain': `${domain}`
            },
        })
        return forward(operation)
    })

const filter = (operationName: string): string => {
    if (
        !operationName ||
        operationName.length <= 2 ||
        !operationName.startsWith('feedBack')
    )
        return GRAPHQL_API_URL
    return GRAPHQL_API_FEEDBACK_URL
}

const httpLink = new HttpLink({
    uri: (operation) => filter(operation.operationName),
})

// Cache implementation
export const cache: InMemoryCache = new InMemoryCache()

const resolvers = {
    Mutation: {
        updateLocalState(_: any, variables: any, cacheVar: any): void {
            const { val } = variables
            const { cache } = cacheVar
            let data, newData: userLocalStateInt
            data = cache.readQuery({ query: LOCAL_STATE_QUERY })
            newData = changeLocalState(data, val)
            cache.writeQuery({ query: LOCAL_STATE_QUERY, data: newData })
        },
    },
}

// Create the apollo client
export const apolloClient = new ApolloClient({
    link: authMiddleware().concat(httpLink),
    cache,
    typeDefs,
    connectToDevTools: true,
    credentials: 'include',
    resolvers,
})

const defaultLocalState = () => {
    const defData = initLocalState
    const data = cache.readQuery({ query: LOCAL_STATE_QUERY })
    if (data === null)
        cache.writeQuery({ query: LOCAL_STATE_QUERY, data: defData })
}

defaultLocalState()
