import { ApolloClient, InMemoryCache, createHttpLink } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";

const httpLink = createHttpLink({
  uri: "/api/graphql", // Same origin — no CORS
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