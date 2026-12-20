# Examples

This file contains a set of example queries that you can just copypaste into GraphiQL

The queries that can fail in an expected way, `card`, `random_card`, `random_cards`, `set` and `ruling`, return a union of the result and the errors they can return, such as `union CardResult = Card | EntityNotFoundError`. Select the result's fields with `... on Card`, and the error with `... on Error`, which every error type implements. Unexpected errors are in the response's `errors` as usual.

## Cards

```graphql
query cards {
  cards(limit: 100, page: 1, where: { prices: { eur: { gte: 100 } } }) {
    page_info {
      limit
      page
      total_pages
      total_rows
    }
    rows {
      id
      set_name
      name
      prices {
        eur
      }
    }
  }
}

query card {
  card(id: "84f2c8f5-8e11-4639-b7de-00e4a2cbabee") {
    ... on Card {
      name
      card_faces {
        id
        name
      }
      rulings {
        id
        comment
      }
    }
    ... on Error {
      message
    }
  }
}

query random_card_R {
  random_card(where: { colors: { contains: [R] } }) {
    ... on Card {
      name
      set_code
      colors
      card_faces {
        id
        name
      }
      rulings {
        id
        comment
      }
    }
    ... on Error {
      message
    }
  }
}

query random_card_from_set {
  random_card(where: { set_code: { eq: "unh" } }) {
    ... on Card {
      name
      set_code
      colors
      card_faces {
        id
        name
      }
      rulings {
        id
        comment
      }
    }
    ... on Error {
      message
    }
  }
}

query random_commander_legal_card {
  random_card(where: { legalities: { commander: { eq: legal } } }) {
    ... on Card {
      name
      legalities {
        commander
      }
    }
    ... on Error {
      message
    }
  }
}
```

## Sets

```graphql
query set {
  set(id: "597c6d4a-8212-4903-a6af-12c4ae9e13f0") {
    ... on Set {
      name
      id
      name
      block
      block_code
      card_count
      cards {
        total_rows
        rows {
          id
          name
          set_name
        }
      }
    }
    ... on Error {
      message
    }
  }
}

query sets {
  sets {
    total_rows
    rows {
      id
      name
      block
      block_code
    }
  }
}
```

## Rulings

```graphql
query rulings {
  rulings(limit: 100) {
    page_info {
      limit
      page
      total_rows
      total_pages
      has_more
    }
    rows {
      id
      oracle_id
      source
      comment
      published_at
    }
  }
}

query ruling {
  ruling(id: "e0724c92-0c35-4854-98ee-f220ca3de965") {
    ... on Ruling {
      comment

      cards {
        name
        oracle_text
      }
    }
    ... on Error {
      message
    }
  }
}
```

## Card Catalogs

```graphql
query card_names {
  card_names {
    total_rows
    rows
  }
}

query card_watermarks {
  card_watermarks {
    total_rows
    rows
  }
}

query card_artist_names {
  card_artist_names {
    total_rows
    rows
  }
}

query card_full_types {
  card_full_types {
    total_rows
    rows
  }
}

query card_full_basic_types {
  card_full_basic_types {
    total_rows
    rows
  }
}

query card_powers {
  card_powers {
    total_rows
    rows
  }
}

query card_toughnesses {
  card_toughnesses {
    total_rows
    rows
  }
}

query card_loyalties {
  card_loyalties {
    total_rows
    rows
  }
}
```

## Symbology

```graphql
query symbology {
  symbology {
    total_rows
    rows {
      id
      symbol
      hybrid
      english
      svg_uri
      colors
      object
      appears_in_mana_costs
      transposable
      gatherer_alternates
      phyrexian
    }
  }
}

query symbologyWhite {
  symbology(where: { colors: { contains: [W] } }) {
    total_rows
    rows {
      id
      symbol
      hybrid
      english
      svg_uri
      colors
      object
      appears_in_mana_costs
      transposable
      gatherer_alternates
      phyrexian
    }
  }
}

query symbologyBySymbol {
  symbology(where: { symbol: { eq: "{R}" } }) {
    total_rows
    rows {
      id
      symbol
      hybrid
      english
      svg_uri
      colors
      object
      appears_in_mana_costs
      transposable
      gatherer_alternates
      phyrexian
    }
  }
}
```
