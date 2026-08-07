import { gql } from "@apollo/client";

// Fetch all products
export const GET_PRODUCTS = gql`
  query GetProducts {
    products(first: 100) {
      nodes {
        databaseId
        name
        slug
        description
        shortDescription
        price
        regularPrice
        salePrice
        onSale
        image {
          sourceUrl
          altText
        }
        galleryImages {
          nodes {
            sourceUrl
            altText
          }
        }
        productCategories {
          nodes {
            name
            slug
          }
        }
        attributes {
          nodes {
            name
            options
          }
        }
      }
    }
  }
`;

// Fetch single product by slug
export const GET_PRODUCT_BY_SLUG = gql`
  query GetProduct($slug: ID!) {
    product(id: $slug, idType: SLUG) {
      databaseId
      name
      slug
      description
      shortDescription
      price
      regularPrice
      salePrice
      onSale
      image {
        sourceUrl
        altText
      }
      galleryImages {
        nodes {
          sourceUrl
          altText
        }
      }
      productCategories {
        nodes {
          name
          slug
        }
      }
      attributes {
        nodes {
          name
          options
        }
      }
      related(first: 4) {
        nodes {
          databaseId
          name
          slug
          price
          image {
            sourceUrl
          }
        }
      }
    }
  }
`;

// Fetch categories
export const GET_CATEGORIES = gql`
  query GetCategories {
    productCategories(first: 100) {
      nodes {
        databaseId
        name
        slug
        count
        image {
          sourceUrl
        }
      }
    }
  }
`;