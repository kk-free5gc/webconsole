# WNC: Deploy checklist — DNN-with-dots/underscores fix (webconsole + UDR)

Fixes DNNs like `fast.t-mobile.com` collapsing to `fast` in the Web UI, and makes
DNN storage support dots AND underscores (`v2x_ip`) end-to-end via a reversible
Mongo key encoding shared by the webconsole and UDR.

Also adds a per-DNN **PDU Session Type** selector (IPv4 / IPv6 / IPv4v6, default IPv4v6)
to the Web UI. This writes the subscriber's `pduSessionTypes` (default + allowed set),
which the SMF checks first (sm_context.go IsAllowedPDUSessionType) — so a UE can now be
provisioned for IPv6/IPv4v6 via the Web UI. This is purely a webconsole-frontend change
(no backend/UDR change beyond what's already listed).

CN tree root (adjust if different): `/home/wnc/Downloads/free5gc_use_open5gs_ipv6/free5gc`

## 1. Copy these 17 files to the CN (same relative paths)

Backend (Go):
- NFs/udr/internal/util/convert.go
- NFs/udr/internal/util/convert_test.go
- webconsole/backend/WebUI/api_webui.go
- webconsole/backend/WebUI/dnn_escape_test.go

Frontend (TypeScript):
- webconsole/frontend/src/lib/dtos/subscription.ts
- webconsole/frontend/src/lib/dtos/subscription.test.ts
- webconsole/frontend/src/lib/dtos/profile.ts
- webconsole/frontend/src/lib/dtos/profile.test.ts
- webconsole/frontend/src/pages/SubscriberCreate/SubscriberFormSessions.tsx
- webconsole/frontend/src/pages/SubscriberCreate/FormFlowRule.tsx
- webconsole/frontend/src/pages/SubscriberCreate/FormCharingConfig.tsx
- webconsole/frontend/src/pages/SubscriberCreate/FormUpSecurity.tsx
- webconsole/frontend/src/pages/ProfileCreate/ProfileFormSessions.tsx
- webconsole/frontend/src/pages/ProfileCreate/FormFlowRule.tsx
- webconsole/frontend/src/pages/ProfileCreate/FormCharingConfig.tsx
- webconsole/frontend/src/pages/ProfileCreate/FormUpSecurity.tsx

Migration:
- webconsole/scripts/wnc-migrate-dnn-keys.js

IMPORTANT: udr `convert.go` and webconsole `api_webui.go` EscapeDnn/UnescapeDnn must be
identical. Copy both; do not update one without the other.

## 2. Back up the Mongo DB (before anything)
    mongodump --db free5gc --out ~/free5gc-db-backup

## 3. Build (on the CN)
    cd <free5gc-root>
    make udr                       # -> bin/udr
    cd webconsole && make webconsole   # builds bin/webconsole AND frontend -> public/
    # (make webconsole runs `yarn install && yarn build`; needs node + yarn on the CN)

Optional sanity tests before restarting:
    (cd NFs/udr && go test ./internal/util/)
    (cd webconsole && go test ./backend/WebUI/)
    (cd webconsole/frontend && yarn test --run)

## 4. Migrate existing Mongo keys (dry-run first)
    cd webconsole
    mongosh free5gc scripts/wnc-migrate-dnn-keys.js                       # dry-run: prints planned changes
    mongosh free5gc --eval 'var APPLY=true' scripts/wnc-migrate-dnn-keys.js   # apply
    # NOTE: current DB only has DNN "internet" -> this is a no-op today, but run it anyway.

## 5. Restart (order matters)
Stop the running UDR and webconsole, then start the freshly built binaries the way you
normally do (e.g. run.sh, or directly). UDR was running as:
    ./bin/udr -c ./config/udrcfg.yaml -l ./log/<ts>/free5gc.log
Restart UDR first, then the webconsole.

## 6. Verify end-to-end
1. Web UI -> add a slice, add DNNs `fast.t-mobile.com` and `v2x_ip`, set AMBR/flow, choose
   PDU Session Type = IPv4v6, Save.
2. Reopen the subscriber: both DNNs show intact (NO phantom `fast`/`v2x`), PDU type = IPv4v6.
3. On the CN, confirm encoded keys + that UDR restores them:
       mongosh free5gc --quiet --eval '
         db.getCollection("subscriptionData.provisionedData.smData")
           .find({}).forEach(d=>print(Object.keys(d.dnnConfigurations||{}).join(" | ")))'
   Expect keys like `fast_2Et-mobile_2Ecom`, `v2x_5Fip` in Mongo.
4. Attach a UE on `fast.t-mobile.com` (SST=1/SD=0007D0) and confirm SMF establishes the
   PDU session (DnnConfigurations[dnn] lookup hits).

## Rollback
Restore the DB backup (step 2) and redeploy the previous bin/udr + bin/webconsole + public/.
