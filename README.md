## Description

NestJs Graphql (Apollo) server that provides data available from scryfall (https://scryfall.com/docs/api) from your own database.
It supports both sqlite and postgres (and quite possibly some other engines too) and uses the Sequelize ORM under the hood.

The database is updated by using the available bulk data from scryfall. The project supports creating the database
from scratch as well as updating the current data such as latest pricing & rulings information. With sqlite, you can
get started and build the database with barely any setup at all

### Status of the project

The project is now pretty much usable for the current features. There are still a few more things to iron out. Some things are still likely to change and there are most likely some minor bugs.

### List of features

- Create & update the database automatically by using the available bulk data from scryfall
- Paginate and query data like Cards and Rulings
- Make complex queries to search for various entities by using a Sequelize-like JSON 'Where' filter from the client-side
- Open random booster packs of a set, with a chosen number of cards of each rarity
- User accounts with roles, and decks that users build, share publicly and clone
- Sealed decks: open packs of any sets and build a deck from their cards

Currently, the following scryfall mtg data and related functionalities are supported by the API:

- Cards
  - Card Faces
  - Rulings
- Sets
  - Cards
- Rulings
  - Cards
- Catalogs (similar to what scryfall server)
  - Card names
  - Card powers
  - Card touhnesses
  - etc.

The server comes with

- Environment validation using 'ConfigService'
- DTO's and validation with 'class-validator' and 'class-transformer'
- File and console logging with 'Winston'. Loggers can be disabled as necessary. What is logged:
  - HTTP requests
  - Errors
  - Queries and their variables, with the values of passwords and tokens hidden
- Fast 'swc' compiler
- Server 'status' controller for monitoring
- Feature module separation

## Setup

### Installation

```bash
$ npm install
```

### Environment config

The server uses 'dotenv' under the hood. To get started quickly, create a '.env' file at the root of the project and add in the required env variables defined in the 'environment.config.ts' file.

#### Using sqlite

Set the environment variable

```
DB_URI="sqlite://db-data/database.sqlite" # Or wherever your database is
```

When DB_SYNCHRONIZE=true also any changes to the schema are applied automatically when possible.

Then, just run the script which should fetch the bulk data from scryfall and update the database. Also starting the server with no database will automatically create a new one in the provided path

```bash
$ npm run update-db
```

#### Using postgres

For postgres, you first need to install a postgres server or use an existing one. For local setup, you can download it here https://www.postgresql.org/download/. Then you need to create a fresh database.

Set the environment variables

```
DB_URI="postgresql://myUser:myPassword@localhost:5432/myDatabaseName"
```

When DB_SYNCHRONIZE=true also any changes to the schema are applied automatically when possible.

Then, just run the script which should fetch the bulk data from scryfall and update the database. With postgres, you will need to create a database first, but running the app or the update script should create
all the required tables

```bash
$ npm run update-db
```

#### Postgres with Docker

The docker-compose.yaml has a local Postgres server for development and testing. Start it and fill it with Scryfall data:

```bash
$ docker compose up -d postgres
$ docker compose run --rm postgres-seed
```

The seed creates the tables and loads the newest files of each kind in `data/scryfall` (`default-cards-*`, `sets-*`, `rulings-*` and `symbology-*`, as .json or .jsonl, optionally gzipped). Any kind it doesn't find there is downloaded from Scryfall. Then point the app at the database:

```
DB_URI="postgres://mtg:mtg@localhost:5432/mtg"
```

The server only accepts connections from your own machine. To use another port than 5432, set `POSTGRES_PORT` when starting it and use the same port in `DB_URI`. The data is kept in the Docker volume `postgres-data` until you delete it with `docker compose --profile postgres down -v`.

### Running the app

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

### Test

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Schema & GraphiQL

The gql schema of the server can be found at the 'schema.gql' file. This file is updated automatically whenever any changes are made to the Resolvers or Types defined in the project.

GraphiQL is currently enabled by default and you can access it at whatever PORT the server is running. For example, by default at http://localhost:3000/graphql. Set APOLLO_PLAYGROUND=false to disable it.

## Users and authentication

The card data is public. Users log in with a username and password to use what needs an account. A database made before users were added needs their tables: run `npm run init-db`, which only creates the missing tables and columns. Note that `npm run init-db -- --force` also deletes every user and deck.

Logging in returns two tokens:

- An **access token** (a JWT) that is sent with each request as `Authorization: Bearer <access_token>`. It expires after `ACCESS_TOKEN_TTL` seconds, 15 minutes by default. A request with an invalid or expired access token fails with the error code `UNAUTHENTICATED`, also on public queries, so that the client knows to refresh it.
- A **refresh token** that `refresh_tokens` trades for a new pair of tokens. It works once and expires after `REFRESH_TOKEN_TTL` seconds, 30 days by default. `logout` revokes it.

```graphql
mutation {
  register(username: "alice", password: "correct horse") {
    ... on AuthPayload { access_token refresh_token user { id username role } }
    ... on Error { message }
  }
}
```

`login(username, password)` returns the same payload, or an `InvalidCredentialsError`. `me` returns the logged-in user.

The access tokens are signed with `JWT_SECRET`, which must be set to at least 32 random characters in production. Elsewhere a random secret is made when the server starts if it isn't set, so tokens stop working after a restart. For example:

```
JWT_SECRET="..." # e.g. node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

### Roles

New users get the `user` role. Admins can also list users (`users`), change their roles (`set_user_role`) and see a user's `role`, which is hidden from everyone else. Make the first admin from the command line after registering:

```bash
$ npm run set-role -- <username> admin
```

A role change takes effect when the user's access token is next refreshed.

`@Auth()` lets only logged-in users use a field, `@Auth(Role.admin)` only admins. It goes on a query, a mutation, a `@ResolveField`, a `@Field` of an object type, or a whole resolver class. Everything without `@Auth` is public, and `@CurrentUser()` gives the logged-in user in a resolver.

`@Auth` marks the field with the `@auth` directive in `schema.gql`, e.g. `users: UserList! @auth(roles: [admin])`. Before running a request, the server checks every field it uses against these directives and rejects the whole request with `UNAUTHENTICATED` (HTTP 401) or `FORBIDDEN` (HTTP 403) if any field isn't allowed, so nothing in it runs. GraphQL introspection doesn't show where directives are used, so GraphiQL shows only the field descriptions.

## Booster packs

`booster_packs` opens random packs of a set, up to 36 at once. By default a pack is a draft booster: 1 rare, 3 uncommons, 10 commons and a basic land. The arguments `rares`, `uncommons`, `commons` and `land` change that.

```graphql
{
  booster_packs(set_id: "...", count: 6, rares: 2, land: false) {
    ... on BoosterPackList { rows { cards { name rarity } } }
    ... on Error { message }
  }
}
```

The packs are a simple approximation of real boosters. They use the cards that Scryfall marks as found in boosters, every card of a rarity is as likely, and there are no foils or special slots. Each rare has a 1 in 8 chance to be a mythic rare if the set has them, a pack never has two cards with the same name, and the land is left out if the set's boosters have no basic lands.

`booster_sets` lists the sets that have enough booster cards for a default pack.

## Decks

Logged-in users build decks. A deck holds specific printings: `card_id` is the id of one printing, and each card is in one board, `commander`, `main`, `sideboard` or `maybe`. A database made before decks or sealed decks were added needs their tables and columns: run `npm run init-db`.

- A new deck is `private`, so only its owner can see it. Anyone, also without logging in, can get a `public` deck with `deck(id)` and list public decks with `decks`. `my_decks` lists your own decks, public and private.
- A deck has a `format`, such as `commander`, `modern` or `sealed`, and is `casual` unless `create_deck` is given another one. The API doesn't check that the deck's cards are legal in it.
- Only the owner can change a deck, with `update_deck`, `delete_deck` and `set_deck_card`. Someone else's deck gives `EntityNotFoundError`, as does a private deck that isn't yours, so that the API doesn't tell whether it exists.
- `clone_deck` copies a public deck, or one of your own, into a new private deck that you own. `cloned_from_id` is the id of the original deck until that deck is deleted. After that, changes to either deck don't affect the other.

```graphql
mutation {
  create_deck(input: { name: "Burn", visibility: public }) { id }
}

mutation {
  set_deck_card(deck_id: "...", card_id: "...", quantity: 4) {
    ... on Deck { updated_at cards { board quantity card { name set { name } } } }
    ... on Error { message }
  }
}
```

`set_deck_card` sets how many copies of a card a board has: `main` unless `board` is given, and `0` takes the card out. A deck's `cards` are listed by board in the order above, then by card name, and `updated_at` also changes when its cards do. `decks` and `my_decks` take `where` and `order` like the other lists, and `where` can filter by the owner, e.g. `decks(where: { owner: { username: { eq: "alice" } } })`.

### Sealed decks

`create_sealed_deck` opens packs of one or more sets and creates a private deck with their cards in the `sideboard`. Each item of `boosters` takes the same values as `booster_packs`, so packs of different sets can also have different contents. Build the deck by moving cards to `main` with `move_deck_card`. `clone_deck` gives another deck with the same cards to build differently.

```graphql
mutation {
  create_sealed_deck(boosters: [{ set_id: "...", count: 4 }, { set_id: "...", count: 2, land: false }]) {
    ... on Deck { id cards { board quantity card { name } } }
    ... on Error { message }
  }
}

mutation {
  move_deck_card(deck_id: "...", card_id: "...", from: sideboard, to: main) {
    ... on Deck { updated_at }
    ... on Error { message }
  }
}
```

The deck's `format` is `sealed`. It is named after the sets, but otherwise doesn't keep track of where its cards are from; each card has its own `set`. Basic lands are added with `set_deck_card`; find them with `cards`, filtering by `name` and `set_id`. The API doesn't stop other cards from being added to a sealed deck.

Deleting a user deletes their decks. A Scryfall update keeps the decks, since it updates the cards in place.

## Queries and Pagination

The Queries that can contain a large amount of results support pagination by using the arguments 'limit' and 'page'. The page_info object in the response can be used by the client to paginate.

Some Queries return a possibly large list of related objects such as Set-->Cards. In these cases the the resulting list is returned in a simple non-paginated list of 'rows' and includes the field 'total_rows' which indicates the total count of these related objects.

In the case where the set of related objects is small, only the objects are returned.

### Filtering

The Queries that support filtering take a `where` argument whose type is generated from the queried table: `cards`, `random_card` and `random_cards` take a `CardWhereInput`, `rulings` a `RulingWhereInput`, `sets` a `SetWhereInput` and `symbology` a `SymbologyWhereInput`. GraphiQL autocompletes their fields and operators, and the server rejects unknown fields and values of the wrong type.

Each field filters one column with the operators that suit its type. A row matches when every given field matches, and a field matches when every given operator matches.

| Filter                                  | Used for                               | Operators                                                                   |
| --------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------- |
| `StringFilter`                          | text                                   | `eq`, `ne`, `in`, `notIn`, `like`, `notLike`, `iLike`, `notILike`, `isNull` |
| `UUIDFilter`                            | ids                                    | `eq`, `ne`, `in`, `notIn`, `isNull`                                         |
| `IntFilter`, `FloatFilter`              | numbers, prices                        | `eq`, `ne`, `in`, `notIn`, `gt`, `gte`, `lt`, `lte`, `isNull`               |
| `BooleanFilter`                         | true/false                             | `eq`, `isNull`                                                              |
| `DateFilter`                            | dates                                  | `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `isNull`                              |
| enum filters, e.g. `RarityFilter`       | enums like rarity, layout and set_type | `eq`, `ne`, `in`, `notIn`, `isNull`                                         |
| list filters, e.g. `ColorListFilter`    | lists like colors, keywords and games  | `contains`, `overlaps`, `isEmpty`, `isNull`                                 |
| object filters, e.g. `LegalitiesFilter` | objects like legalities and preview    | a filter for each field of the object, e.g. `commander: LegalityFilter`     |

- `like` patterns use `%` for any run of characters and `_` for any one character. `like` ignores case on SQLite but not on Postgres, `iLike` ignores case on both.
- `ne` and `notIn` don't match rows where the column is null. Use `isNull` to filter by null.
- On lists, `contains` matches lists that have every one of the values and `overlaps` lists that have at least one of them, in any order. `isEmpty: true` matches empty lists, e.g. colorless cards.
- Combine filters with `and`, `or` and `not`.
- On cards, `rulings` and `prices` filter by the card's rulings and current prices. A card matches when one of its rulings matches, and it still comes with all of its rulings, not only the matching ones.
- On cards, filters on the fields that cards share with their faces, such as `name`, `oracle_text`, `power` and `colors`, also match the faces. See [Cards with several faces](#cards-with-several-faces).
- Objects are filtered by their fields: `legalities: { commander: { eq: legal } }` matches cards that are legal in Commander. A field that an object doesn't have counts as null.

### Sorting

`cards` and `rulings` take an `order` argument: a list of `{ field, direction }`. `field` is a column from the enum `CardOrderField` or `RulingOrderField`, and `direction` is `ASC` (the default) or `DESC`. Rows are sorted by the first entry, rows that tie by the next one and so on. Without `order`, cards are sorted by name. Cards that tie on every entry are sorted by id, so each card stays on one page.

### Querying cards

Here are some common Queries on Cards:

Name is exactly 'Counterspell'

```
query {
  cards(limit: 100, page: 1, where: { name: { eq: "Counterspell" } }) {
    page_info {
      limit
      page
      total_pages
      total_rows
    }
    rows {
      set_name
      name
    }
  }
}
```

Name contains the word 'Counter'

```
query {
  cards(limit: 100, page: 1, where: { name: { like: "%Counter%" } }) {
    page_info {
      limit
      page
      total_pages
      total_rows
    }
    rows {
      set_name
      name
    }
  }
}
```

Has either toughness "0" OR power "0"

```
query {
  cards(
    limit: 100
    page: 1
    where: { or: [{ toughness: { eq: "0" } }, { power: { eq: "0" } }] }
  ) {
    page_info {
      limit
      page
      total_pages
      total_rows
    }
    rows {
      set_name
      name
      toughness
      power
    }
  }
}
```

More complex, combining AND and OR: is not textless AND has either toughness "1" OR power "1". Fields side by side must all match, so this needs no `and`:

```
query {
  cards(
    limit: 100
    page: 1
    where: {
      or: [{ toughness: { eq: "1" } }, { power: { eq: "1" } }]
      textless: { eq: false }
    }
  ) {
    page_info {
      limit
      page
      total_pages
      total_rows
    }
    rows {
      set_name
      name
      toughness
      power
      textless
    }
  }
}
```

Mythic rares released since 2024, the highest mana value first and then by name

```
query {
  cards(
    limit: 100
    page: 1
    where: {
      rarity: { eq: mythic }
      released_at: { gte: "2024-01-01T00:00:00Z" }
    }
    order: [{ field: cmc, direction: DESC }, { field: name }]
  ) {
    rows {
      name
      cmc
      released_at
    }
  }
}
```

#### Cards with several faces

Cards with several faces, such as transform and adventure cards, keep most of their game text on their faces. So a filter on a field that cards and faces both have matches when the card or one of its faces matches. For example, `name: { eq: "Insectile Aberration" }` finds Delver of Secrets by its back face. These fields are `name`, `printed_name`, `flavor_name`, `mana_cost`, `cmc`, `colors`, `color_indicator`, `type_line`, `printed_type_line`, `oracle_text`, `printed_text`, `flavor_text`, `power`, `toughness`, `loyalty`, `defense`, `artist`, `illustration_id`, `watermark` and `oracle_id`.

- Fields in the same filter object must match on the same part: the card or one face. `{ power: { eq: "2" }, toughness: { eq: "2" } }` finds 2/2s.
- In `and`, each filter is checked on its own, so different faces can match them: `and: [{ type_line: { iLike: "%Instant%" } }, { oracle_text: { iLike: "%flying%" } }]` finds Brazen Borrower, whose creature face has flying and whose adventure is an instant.
- `isNull: true` matches when no part has a value, and `not` when no part matches.
- To find only cards with faces, also filter by `layout`, e.g. `layout: { in: [transform, modal_dfc] }`.

Has a face that is a 2/2 creature with flying:

```
query {
  cards(
    limit: 100
    where: {
      power: { eq: "2" }
      toughness: { eq: "2" }
      oracle_text: { iLike: "%flying%" }
    }
  ) {
    page_info {
      total_rows
    }
    rows {
      name
      card_faces {
        name
        power
        toughness
      }
    }
  }
}
```

A transform card with a face that has either toughness "0" or power "0":

```
query {
  cards(
    limit: 100
    page: 1
    where: {
      layout: { eq: transform }
      or: [{ toughness: { eq: "0" } }, { power: { eq: "0" } }]
    }
  ) {
    page_info {
      limit
      page
      total_pages
      total_rows
    }
    rows {
      set_name
      name
      card_faces {
        name
        power
        toughness
      }
    }
  }
}
```

#### Querying by the rulings and prices of Cards

Has a ruling whose comment contains the word "colorless", in any case (only cards that have rulings can match):

```
query {
  cards(
    limit: 100
    page: 1
    where: { rulings: { comment: { iLike: "%colorless%" } } }
  ) {
    page_info {
      limit
      page
      total_pages
      total_rows
    }
    rows {
      set_name
      name
      rulings {
        comment
      }
    }
  }
}
```

The current 'eur' price is 100 or more

```
query {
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
```

#### Querying by colors and other lists

List columns such as colors, color_identity and keywords are filtered with `contains`, `overlaps` and `isEmpty`. These work the same on SQLite and Postgres.

Is red or white (or both):

```
query {
  cards(limit: 100, page: 1, where: { colors: { overlaps: [R, W] } }) {
    page_info {
      total_rows
    }
    rows {
      name
      colors
    }
  }
}
```

Is mono-red: red, and none of the other colors

```
query {
  cards(
    limit: 100
    page: 1
    where: {
      colors: { contains: [R] }
      not: { colors: { overlaps: [W, U, B, G] } }
    }
  ) {
    page_info {
      total_rows
    }
    rows {
      name
      colors
    }
  }
}
```

Has both flying and haste:

```
query {
  cards(limit: 100, page: 1, where: { keywords: { contains: ["Flying", "Haste"] } }) {
    page_info {
      total_rows
    }
    rows {
      name
      keywords
    }
  }
}
```

#### Querying by legalities

`legalities` has a field per format, filtered with the values legal, not_legal, restricted and banned.

Legal in Commander and in Pauper:

```
query {
  cards(
    limit: 100
    page: 1
    where: { legalities: { commander: { eq: legal }, pauper: { eq: legal } } }
  ) {
    page_info {
      total_rows
    }
    rows {
      name
      legalities {
        commander
        pauper
      }
    }
  }
}
```

Banned or restricted in Vintage or Legacy:

```
query {
  cards(
    limit: 100
    page: 1
    where: {
      or: [
        { legalities: { vintage: { in: [banned, restricted] } } }
        { legalities: { legacy: { in: [banned, restricted] } } }
      ]
    }
  ) {
    page_info {
      total_rows
    }
    rows {
      name
      legalities {
        vintage
        legacy
      }
    }
  }
}
```

## License

[MIT licensed](LICENSE).

## Disclaimer and notes

This project is not endorsed by Wizards of the Coast, Scryfall or any other party.

This is a hobby project with the primary purpose of learning and providing tools to create additional Magic: the Gathering software, performing research and creating community content.

The project is free and open-source. No content shall be locked behind a login except for the purpose of users accessing their own resources like Decks and Admins performing server maintenance tasks.
