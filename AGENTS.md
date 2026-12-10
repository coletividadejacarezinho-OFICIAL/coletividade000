<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Each Google account owns a revision-checked Cloud document scoped by auth.uid(); only confirmed Cloud reads/writes enter its device snapshot. Snapshot/verified-identity keys are scoped per account and removed on explicit sign-out; they never authorize Cloud operations. Legacy data remains untouched, with one device-wide handled marker after a successful import or decline.
- Network failures retain the mounted account and recorder; cached startup is read-only until Cloud access is confirmed, and document refresh pauses during recording to preserve the stage.
- A failed logo retains its private storage reference for later retries/saves and renders as an initial; image failures must not reject the whole document.
- Backup restore validates every row and settings before showing a summary and awaiting explicit confirmation; only a confirmed Cloud save reports success.
- `AccountGate` checks session and database access before mounting the existing app shell; database functions and storage policies independently authorize every operation, since UI gating is not security.
- Winners are committed before wheel animation; a disconnect during animation cannot lose a selected winner.
- Countdown cancellation happens before winner selection; background/unmount settles animation promises and releases the spin lock. Confirmed pending removals are recovered by the account store on refresh/reconnect, independent of participant count, so failures and restarts cannot strand them.
- Pure draw logic (name parsing, fair random pick, wheel landing math, backup validation) lives in `src/lib/roleta.ts` with tests in `src/lib/roleta.test.ts` — keeps the fairness rules testable without the UI.
- The wheel is drawn on a canvas (`src/components/roleta/Wheel.tsx`) and reads its colors from CSS tokens — canvas scales to 200 slices where DOM/SVG would not.
- Sounds are synthesized with Web Audio in `src/lib/sound.ts`; never add third-party audio files.
- Each bottom tab is its own route; the shared header/tab bar is `AppShell`, rendered in `__root.tsx`.
- Video recording redraws the stage into a portrait canvas (`stageCompositor.ts`) from elements marked `data-rec`; only marked elements enter the video.
- Videos use private per-account Storage plus immutable metadata, an IndexedDB upload queue and resumable browser uploads; expiry blocks access immediately, hourly authenticated cleanup removes files through Storage API before metadata. Never delete draws during video cleanup.
- Recording audio taps the shared Web Audio master into a MediaStream destination; the microphone connects only to that destination, never to the speakers (no echo). Logic lives in `src/lib/recorder.ts`; pure format/name/message helpers in `src/lib/video.ts` with tests.
- The "Voz e câmera" camera is owned by the Roleta screen (`src/lib/camera.ts` + `CameraBubble`), not the recorder: the bubble is a `data-rec="camera"` video the compositor copies, so the camera can fail or flip without touching the recording.
- Recorder sessions expose one completion promise and accept an abort signal; stop/error/background paths release capture resources immediately, preserve available chunks, and abort late permission results. The screen owns camera teardown and persists completed clips through the existing video queue.
- Installable/offline app: static `public/manifest.webmanifest` + icons in `public/icons/`; offline via `vite-plugin-pwa` (generateSW, `outDir: dist/client` because Lovable publishes browser files from there). Pages are NetworkFirst with the precached "/" as fallback. Register the worker only through `src/lib/pwa.ts`, which refuses dev, iframes and Lovable preview hosts.
- The installed app asks for real full screen in the manifest (`display: fullscreen`, `display_override` falls back to standalone); `src/lib/fullscreen.ts` is the tap-to-fullscreen fallback for an installed window only (never a browser tab). Screen-edge spacing uses the `pt-safe`/`pb-safe`/`px-safe` utilities and the drawer base, so new screens should reuse them.
- Partner logos are resized on device and stored under the account UUID in a private Cloud bucket; legacy root-level logos are readable only by the original account. Data URLs preserve canvas renderers and portable backups; draws reference shops by `merchantId`.
- Delete replaced/removed logo objects only after a confirmed document save; Storage checks that no saved document references them, and failed cleanup retries on later saves. Legacy ownership exists only for old logo access, not invitations.
- Volume changes preview locally and persist on gesture commit, rolling audio back on failure; offline backup downloads use mounted confirmed data without Cloud calls.
- "Mandar lista no grupo" draws portrait 1080x1920 PNGs on a canvas (`src/components/app/listImage.ts`); split/text/file-name rules live in `src/lib/lista.ts` with tests. Images are made when the preview opens so the share tap keeps the browser's user-gesture.
- Listão da Alegria is computed from saved draws on every render (`src/lib/listao.ts`, tests in `listao.test.ts`), never stored — so it updates itself when draws or shops change.
- Portrait "share to the group" previews use the shared `ShareImagesSheet` (image/text/save buttons); each feature only supplies its canvas renderer, file name and text.
- App updates use the generated Workbox waiting worker with prompt activation through `pwa.ts` and `app-update.ts`; check only on launch/resume/manual action, block activation during spins, recordings or saves, and never clear user storage or sessions. Prompt mode is required because autoUpdate forces skipWaiting during active recordings. Version dates are build timestamps in São Paulo time, not a separately verified deployment time.

## Controle de correções — Coletividade000

- Antes de qualquer trabalho, ler [Fonte da Verdade](docs/controle/FONTE-DA-VERDADE.md), [Plano de correção](docs/controle/PLANO-DE-CORRECAO.md) e [Registro de execução](docs/controle/REGISTRO-DE-EXECUCAO.md). São o controle corrente, sem substituir o bloco gerenciado pelo Lovable nem as regras técnicas acima.
- Não acessar ou modificar o Vanzeiro nem a outra roleta. Confirmar identidade e ambiente antes de executar. Nunca aprovar item sem evidência, nem publicar correção funcional sem autorização expressa.
- Gate independente Astra: ler [protocolo de auditoria](docs/controle/AUDITORIA-ASTRA.md). É proibido integrar correções funcionais à main ou publicar antes de relatório independente aprovado do SHA final, gates e autorização expressa do proprietário.
- D-10: respeitar exclusivamente as quatro etapas do [plano oficial de encerramento](docs/controle/PLANO-ENCERRAMENTO-4-ETAPAS.md). Não criar quinta etapa, ampliar escopo, renumerar marcos ou confundir registro R-xxxx com etapa. Manter gates e declarar bloqueios, sem publicação implícita.
