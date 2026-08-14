import { ApolloClient, InMemoryCache, createHttpLink } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";

const WP_BASE_URL =
  process.env.NEXT_PUBLIC_WP_URL?.replace(/\/$/, "") || "https://simplyvictoria1.com";
const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_WP_GRAPHQL_URL || `${WP_BASE_URL}/graphql`;

const httpLink = createHttpLink({
  uri: GRAPHQL_URL,
});

const authLink = setContext((_, { headers }) => {
  const sessionToken = typeof window !== "undefined" ? localStorage.getItem("woo-session") : null;
  return {
    headers: {
      ...headers,
      "woocommerce-session": sessionToken ? `Session ${sessionToken}` : "",
    },
  };
});

export const apolloClient = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: { fetchPolicy: "cache-and-network" },
  },
});