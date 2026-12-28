# PauseHole App

The React frontend uses [Bun](https://bun.sh/) and the committed `bun.lock` lockfile. Install Bun and ensure it is on your PATH.

In the 'app/public' directory, you'll find a 'config.sample.json' file. You'll need to update this file with your own PauseHole backend address like so:

```json
{
	"PauseHoleBackendAddress": "192.168.1.46:8080"
}
```

To start the app by itself, run the following commands in the CLI:

```bash
cd app
bun install --frozen-lockfile
bun run start
```

Run `bun run build` to generate the production frontend in `app/build`.