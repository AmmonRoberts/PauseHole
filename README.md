# PauseHole

This is an app I made so that I (or other people in my home) can use to easily pause PiHole ad blocking without me needing to do it every time. The backend gets the list of PiHole devices from configuration and attempts to pause/unpause ad blocking and check the status for all devices.

There's currently not very much useful error handling.


## Backend

For the backend, I use a very simple C# 8 minimal API to interact with each PiHole so API keys and other secret values aren't contained in the frontend. We also use it to deal with any issues with CORS (it's a huge pain and you have to do it on each PiHole if you want to talk to the API from a browser).


## Frontend

I use a ReactJS frontend for this project. It has a very simple (and probably a little ugly) interface that shows the status of each PiHole and allows you to pause/unpause the PiHoles in a single click.


## .NET Aspire

This project uses .NET Aspire, which makes running the app very simple. Install [.NET 10](https://dotnet.microsoft.com/download/dotnet/10.0) and [Bun](https://bun.sh/) (the container builds use Bun 1.3.2), and ensure Bun is on your PATH. Before running the project, you'll need to set up your configuration for both the frontend and backend.

For frontend setup, see the [app README](./app/README.md).

For backend setup, see the [API README](./API/README.md).

A solution build installs frontend dependencies from `app/bun.lock` with Bun and builds the frontend. Aspire also runs a frozen Bun install before starting the frontend; neither path uses npm.

Once you have the back- and frontend set up, to build and run them together using .NET Aspire, select PauseHole.AppHost as your startup project in Visual Studio, or execute the following commands in the CLI:


```bash
cd PauseHole.AppHost
dotnet build
dotnet run
```

## Tests

Run the API unit tests with `dotnet test API.Tests` from the repository root. For the frontend tests, install Node.js 20.19.x or 22.12+ and ensure `node` is on your PATH; Vitest uses Node to run its workers. From the `app` directory, run `bun install --frozen-lockfile` and `bun run test`. Bun remains the package manager; npm installation is not needed. The tests mock external HTTP calls and do not require a running Pi-hole or Aspire.

## GitHub Actions

The commit/PR test workflow runs both suites on pushes to branches other than `main` and on pull requests, including PRs targeting `main`. The separate backend and frontend publish workflows each run both test suites before building and publishing an image. On pushes to `main`, backend changes under `API/` trigger the backend workflow, and frontend changes under `app/` trigger the frontend workflow. Changes to the shared root `Dockerfile` or `.dockerignore` trigger both publishes; changes to a publish workflow trigger that workflow. Test-only changes outside those directories do not trigger a publish. Either publish workflow can also be run manually by selecting `main`; other branches are not published.

Configure the repository secrets `REGISTRY_USERNAME` and `REGISTRY_PASSWORD` for `registry.ammonroberts.com`. The images are `pausehole-backend` and `pausehole`, each tagged `latest` and `sha-<commit SHA>`.

<!--
### Backend

```bash
docker build --target backend-runtime -t pausehole-backend .
docker run -p 8080:8080 pausehole-backend
```


### Frontend

```bash
docker build --target app-runtime -t pausehole .
docker run -p 80:80 pausehole
```
-->

## Credit

Thanks to [@ericpattison](https://github.com/ericpattison) for helping me come up with the most perfect name possible.