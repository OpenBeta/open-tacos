<p align="center" style="padding-top:1rem">
  <a href="https://openbeta.io">
    <img alt="OpenBeta logo" src="public/openbeta-logo-192x192.png" width="60" />
  </a>
</p>
<h1 align="center">
  OpenBeta v0.9
</h1>
<p align="center">
  <strong>
    Open source. Rock climbing.  Catalog.
  </strong>
</p>

<p align="center">
  We're building a <i>free</i> and <i>open source</i> rock climbing catalog.
</p>

<p align="center">
  <h2 align="center">
    <a href="https://openbeta.io">Take me to the site</a> 🚀
  </h2>
</p>

<p align="center">
The project is currently in MVP stage.<br>
<b>We'd love to hear your feedback.</b>  Chat with the dev team on <a href="https://discord.gg/a6vuuTQxS8">Discord</a>.
</p>

<p align="center">
  <a href="https://github.com/OpenBeta/open-tacos/actions/workflows/nodejs.yml?query=branch%3Adevelop"><img src="https://github.com/openbeta/open-tacos/actions/workflows/nodejs.yml/badge.svg?branch=develop" alt="Develop branch"/>
  </a>
  &nbsp;
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/github/license/openbeta/open-tacos?style=flat-square"/></a>
</p>

## Screenshot

### Climb page
<img alt="OpenBeta screenshot" src="./openbeta-v0.7-screenshot.png"/>

### Personal performance history
<img alt="OpenBeta screenshot" src="./climb-history-chart.png"/>

## Tech stack

1. Backend GraphQL API ([openbeta-graphql](https://github.com/OpenBeta/openbeta-graphql)): Apollo GraphQL, MongoDB, Node.js.

2. Frontend (this repo): React.js, Next.js, TailwindCSS.

### High level architecture
![Architecture overview](./ob-arch-v0.9.png)


## Live instances

| Env     | Link                          | Branch  | Content | Build                                                                                                                                                                                                                                     |
|---------|-------------------------------|---------|---------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Prod    | https://openbeta.io     | develop | Complete DB    | <a href="https://github.com/OpenBeta/open-tacos/actions/workflows/nodejs.yml?query=branch%3Adevelop"><img src="https://github.com/openbeta/open-tacos/actions/workflows/nodejs.yml/badge.svg?branch=develop" alt="Develop branch"/> |
| Staging | https://stg.openbeta.io | develop | Partial | |

## How to build

Make sure you have the following tools installed on your computer:

- [Git](https://github.com/git-guides/install-git)
- [Node](https://nodejs.org)
- [npm](https://www.npmjs.com/get-npm)
- [yarn](https://classic.yarnpkg.com/en/docs/install)

Important: For frontend development work you **don't** need to set up the [GraphQL API server](https://github.com/OpenBeta/openbeta-graphql) server project (unless you intend to work on both).


1.  Download the repo to your local machine

```
git clone git@github.com:OpenBeta/open-tacos.git
```

2.  Build the code

```
cd open-tacos
git checkout develop
yarn install
```

3.  Run the app

```
yarn dev
```

The application is now available at http://localhost:3000

## Optional analytics

PostHog is disabled unless the site operator sets `NEXT_PUBLIC_POSTHOG_KEY`.
`NEXT_PUBLIC_POSTHOG_HOST` defaults to `https://eu.i.posthog.com` and must match
the chosen PostHog project. Set these before building the app.

Setting a project key enables analytics automatically, subject to Do Not Track;
this is operator configuration, not explicit visitor opt-in. Maintainers must
agree on adopting PostHog, the project/host, and the privacy notice and visitor
consent or opt-out requirements before enabling it in production.

The integration uses memory-only persistence, disables autocapture and session
recording, and records pathname changes and search-box opens. Query strings and
hashes are removed from event URLs, referrer and campaign collection are disabled,
and auth, login, account, API and user-profile routes are excluded from events.
Query-only navigation does not record an additional pageview.

## Tips

### API key errors

Some parts of the code such as user profiles, page edit and photo upload require additional API keys.  Without them you'll see a bunch of errors in the log.  If you want to work on those tasks, email viet at openbeta.io for API keys.  See https://github.com/OpenBeta/open-tacos/issues/389 for more info.

### Full stack development

By default, your local dev environment connects to our staging GraphQL API server (`https://stg-api.openbeta.io`). If you want to develop full-stack features or run both the frontend and backend locally:

1. **Clone the backend repository and install dependencies**
   Clone [openbeta-graphql](https://github.com/OpenBeta/openbeta-graphql) alongside this repository. The backend requires **Node 22** (see its `.nvmrc`), while the frontend requires **Node 24**.
   ```bash
   git clone git@github.com:OpenBeta/openbeta-graphql.git
   cd openbeta-graphql
   nvm use # Node 22
   yarn install
   ```

2. **Start MongoDB**
   The backend expects MongoDB with a replica set and the dev settings from its `docker-compose.yml`. From the `openbeta-graphql` directory, add `127.0.0.1 mongodb` to your `/etc/hosts` file (or the Windows hosts file) and start the compose stack:
   ```bash
   docker compose up -d
   ```
   This also starts a web-based Mongo admin console at `http://localhost:8081`.

3. **Seed the local database**
   Download the staging database snapshot (requires `mongorestore` from MongoDB Database Tools and `wget`):
   ```bash
   yarn seed-db
   ```
   This may take a few minutes because the snapshot is large.

4. **Start the local GraphQL server**
   ```bash
   yarn serve-dev
   ```
   `serve-dev` starts the Apollo server at `http://localhost:4000/graphql` with local auth bypass enabled so you can test edits without setting up Auth0. Use `yarn serve` instead if you want real bearer-token auth.

5. **Connect Open-Tacos to your local backend**
   In this repository (`open-tacos`):
   ```bash
   yarn dev-local
   ```
   This points `NEXT_PUBLIC_API_SERVER` to `http://localhost:4000` and starts the Next.js dev server at `http://localhost:3000`.

For backend troubleshooting and more details, see the [openbeta-graphql README](https://github.com/OpenBeta/openbeta-graphql#development).

### Typescript version warning
You might get build errors or be prompted to downgrade your version of TypeScript. This is due to the linter ```ts-standard``` using an older version of TypeScript.  You can ignore the warning message.

### Commit your work-in-progress
To commit without passing pre-build tests because you're doing a simple/unrelated change or simply wish to save your work-in-progress, run commit with the `--no-verify` flag.  Example:

```
git commit --no-verify -am "saving my work before going climbing"
```

### Linting errors
You might get linting errors when running ```yarn lint```. To fix this, if you use VS Code, please make sure you have the ```StandardJS``` extension installed and enabled.

## How to contribute

See our general [How to contribute guide](https://docs.openbeta.io/how-to-contribute/overview) for more details.

For local setup, running tests, writing tests and coverage expectations, see [`TESTING.md`](./TESTING.md). Contributors and coding agents should read it before changing tests.

## Support Us

- Give this repo a star
- Please consider [making a donation today](https://opencollective.com/openbeta) to help us pay for our infrastructure expenses ($150/month).

## Contributors

Thanks goes to these wonderful people:

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="http://openbeta.io"><img src="https://avatars.githubusercontent.com/u/3805254?v=4?s=100" width="100px;" alt="Viet Nguyen"/><br /><sub><b>Viet Nguyen</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=vnugent" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/gibboj"><img src="https://avatars.githubusercontent.com/u/2992272?v=4?s=100" width="100px;" alt="Kendra Gibbons"/><br /><sub><b>Kendra Gibbons</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=gibboj" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://clintonlunn.com"><img src="https://avatars.githubusercontent.com/u/24685932?v=4?s=100" width="100px;" alt="Clinton Lunn"/><br /><sub><b>Clinton Lunn</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=clintonlunn" title="Code">💻</a> <a href="#ideas-clintonlunn" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/nthh"><img src="https://avatars.githubusercontent.com/u/22553869?v=4?s=100" width="100px;" alt="Nate Hearnsberger"/><br /><sub><b>Nate Hearnsberger</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=nthh" title="Code">💻</a> <a href="#ideas-nthh" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/CocoisBuggy"><img src="https://avatars.githubusercontent.com/u/64557383?v=4?s=100" width="100px;" alt="Colin Gale"/><br /><sub><b>Colin Gale</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=CocoisBuggy" title="Code">💻</a> <a href="#ideas-CocoisBuggy" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://jacobstruzik.com"><img src="https://avatars.githubusercontent.com/u/3697804?v=4?s=100" width="100px;" alt="Jacob Struzik"/><br /><sub><b>Jacob Struzik</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=jstruzik" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/xavier-kong"><img src="https://avatars.githubusercontent.com/u/86543341?v=4?s=100" width="100px;" alt="xavier-kong"/><br /><sub><b>xavier-kong</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=xavier-kong" title="Code">💻</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Downster"><img src="https://avatars.githubusercontent.com/u/24400646?v=4?s=100" width="100px;" alt="Brendan Downing"/><br /><sub><b>Brendan Downing</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=Downster" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/siman4457"><img src="https://avatars.githubusercontent.com/u/28658492?v=4?s=100" width="100px;" alt="Siman Shrestha"/><br /><sub><b>Siman Shrestha</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=siman4457" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://kaomorphism.com"><img src="https://avatars.githubusercontent.com/u/3641356?v=4?s=100" width="100px;" alt="zkao"/><br /><sub><b>zkao</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=zichongkao" title="Code">💻</a> <a href="#ideas-zichongkao" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://nathan.musoke.ca"><img src="https://avatars.githubusercontent.com/u/16665084?v=4?s=100" width="100px;" alt="Nathan Musoke"/><br /><sub><b>Nathan Musoke</b></sub></a><br /><a href="#ideas-musoke" title="Ideas, Planning, & Feedback">🤔</a> <a href="https://github.com/OpenBeta/open-tacos/commits?author=musoke" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/actuallyyun"><img src="https://avatars.githubusercontent.com/u/87448230?v=4?s=100" width="100px;" alt="Yun Ji"/><br /><sub><b>Yun Ji</b></sub></a><br /><a href="#ideas-actuallyyun" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Ali7040"><img src="https://avatars.githubusercontent.com/u/81979505?v=4?s=100" width="100px;" alt="Ali Haider"/><br /><sub><b>Ali Haider</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=Ali7040" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/enapupe"><img src="https://avatars.githubusercontent.com/u/291082?v=4?s=100" width="100px;" alt="Iacami Gevaerd"/><br /><sub><b>Iacami Gevaerd</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/issues?q=author%3Aenapupe" title="Bug reports">🐛</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/btmccord"><img src="https://avatars.githubusercontent.com/u/24865286?v=4?s=100" width="100px;" alt="Blake McCord"/><br /><sub><b>Blake McCord</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=btmccord" title="Code">💻</a> <a href="#ideas-btmccord" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/mikeschen"><img src="https://avatars.githubusercontent.com/u/9831452?v=4?s=100" width="100px;" alt="Michael Schennum"/><br /><sub><b>Michael Schennum</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=mikeschen" title="Code">💻</a> <a href="#ideas-mikeschen" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/glassbead0"><img src="https://avatars.githubusercontent.com/u/6528806?v=4?s=100" width="100px;" alt="Aaron Glasenapp"/><br /><sub><b>Aaron Glasenapp</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=glassbead0" title="Code">💻</a> <a href="#ideas-glassbead0" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/greghart"><img src="https://avatars.githubusercontent.com/u/3514280?v=4?s=100" width="100px;" alt="Greg Hart"/><br /><sub><b>Greg Hart</b></sub></a><br /><a href="https://github.com/OpenBeta/open-tacos/commits?author=greghart" title="Code">💻</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome.

## License

AGPL
